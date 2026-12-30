package main

// Background calendars ("podklady"): read-only iCalendar calendars shown
// beside the user's own items, either subscribed from an address (refreshed
// every hour) or uploaded as a file (kept until a newer one is uploaded).
//
// The server expands repeats into single occurrences one year back and one
// year ahead. GET /api/v1/sync returns each calendar's metadata by rev like
// any other record; when its events_rev changes, a client downloads all of
// its events with GET /api/v1/calendars/{id}/events.

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"path"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

// The fixed colour set, in this order. Blue stays with the user's own items.
var calendarColors = []string{"#2FA39A", "#E08A3C", "#C26ACF", "#5BB8E8", "#6DAE4F", "#D9605A", "#C9A43A", "#8F889B",
	"#5C7FD6", "#9A7BE0", "#A5B93B", "#A9795A", "#B04A6E", "#E89A86", "#6CCBA0", "#B5A2E6"}

var colorNames = map[string]string{
	"teal": "#2FA39A", "turquoise": "#2FA39A", "tyrkysova": "#2FA39A", "tyrkysová": "#2FA39A",
	"orange": "#E08A3C", "oranzova": "#E08A3C", "oranžová": "#E08A3C",
	"pink": "#C26ACF", "ruzova": "#C26ACF", "růžová": "#C26ACF",
	"lightblue": "#5BB8E8", "light-blue": "#5BB8E8", "svetlemodra": "#5BB8E8", "světlemodrá": "#5BB8E8", "světle-modrá": "#5BB8E8",
	"green": "#6DAE4F", "zelena": "#6DAE4F", "zelená": "#6DAE4F",
	"red": "#D9605A", "cervena": "#D9605A", "červená": "#D9605A",
	"yellow": "#C9A43A", "zluta": "#C9A43A", "žlutá": "#C9A43A",
	"grey": "#8F889B", "gray": "#8F889B", "seda": "#8F889B", "šedá": "#8F889B",
	"blue": "#5C7FD6", "modra": "#5C7FD6", "modrá": "#5C7FD6",
	"violet": "#9A7BE0", "fialova": "#9A7BE0", "fialová": "#9A7BE0",
	"lime": "#A5B93B", "limetkova": "#A5B93B", "limetková": "#A5B93B",
	"brown": "#A9795A", "hneda": "#A9795A", "hnědá": "#A9795A",
	"burgundy": "#B04A6E", "vinova": "#B04A6E", "vínová": "#B04A6E",
	"salmon": "#E89A86", "lososova": "#E89A86", "lososová": "#E89A86",
	"mint": "#6CCBA0", "matova": "#6CCBA0", "mátová": "#6CCBA0",
	"lavender": "#B5A2E6", "levandulova": "#B5A2E6", "levandulová": "#B5A2E6",
}

const (
	refreshEvery    = time.Hour
	checkEvery      = 5 * time.Minute
	fetchTimeout    = 30 * time.Second
	maxCalendarSize = 5 << 20
)

// Calendar is what clients see of a background calendar.
type Calendar struct {
	ID          string     `json:"id"`
	Name        string     `json:"name"`
	Color       string     `json:"color"`   // what every client shows, whether fixed or from a wallpaper
	Palette     *int       `json:"palette"` // place 1-16 of a colour from the phone's wallpaper, null for a fixed one
	Position    int        `json:"position"`
	Source      string     `json:"source"` // "url" or "file"
	URL         *string    `json:"url"`
	Hidden      bool       `json:"hidden"`
	LastFetchAt *time.Time `json:"last_fetch_at"` // last successful download, or the upload
	LastError   *string    `json:"last_error"`    // English detail of the last failure, null when fine
	ErrorCode   *string    `json:"error_code"`    // unreachable, http_status, not_ical, too_large, too_many_events
	EventCount  int        `json:"event_count"`
	EventsRev   int64      `json:"events_rev"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
	DeletedAt   *time.Time `json:"deleted_at"`
	Rev         int64      `json:"rev"`
}

const calendarColumns = `id, name, color, source, url, hidden, last_fetch_at, last_error, error_code,
	event_count, events_rev, created_at, updated_at, deleted_at, rev, palette, position`

// calendarOrder is the user's order of the calendars.
const calendarOrder = " ORDER BY position, created_at, id"

func queryCalendars(q querier, where string, args ...any) ([]Calendar, error) {
	rows, err := q.Query("SELECT "+calendarColumns+" FROM calendars "+where, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Calendar{}
	for rows.Next() {
		var c Calendar
		var u, fetched, lastErr, code, deleted sql.NullString
		var created, updated string
		if err := rows.Scan(&c.ID, &c.Name, &c.Color, &c.Source, &u, &c.Hidden, &fetched, &lastErr, &code,
			&c.EventCount, &c.EventsRev, &created, &updated, &deleted, &c.Rev, &c.Palette, &c.Position); err != nil {
			return nil, err
		}
		c.URL, c.LastError, c.ErrorCode = ptrString(u), ptrString(lastErr), ptrString(code)
		if c.LastFetchAt, err = parseNullTime(fetched); err != nil {
			return nil, err
		}
		if c.DeletedAt, err = parseNullTime(deleted); err != nil {
			return nil, err
		}
		if c.CreatedAt, err = parseTime(created); err != nil {
			return nil, err
		}
		if c.UpdatedAt, err = parseTime(updated); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

func calendarByID(q querier, id string) (*Calendar, error) {
	list, err := queryCalendars(q, "WHERE id = ? AND deleted_at IS NULL", id)
	if err != nil || len(list) == 0 {
		return nil, err
	}
	return &list[0], nil
}

// findCalendar looks a calendar up by name (ignoring case) or id, for the CLI.
func findCalendar(q querier, nameOrID string) (*Calendar, error) {
	list, err := queryCalendars(q, "WHERE deleted_at IS NULL AND (lower(name) = lower(?) OR id = ?) ORDER BY id = ? DESC",
		nameOrID, nameOrID, nameOrID)
	if err != nil || len(list) == 0 {
		return nil, err
	}
	return &list[0], nil
}

func queryCalendarEvents(q querier, id string) ([]CalendarEvent, error) {
	rows, err := q.Query(`SELECT uid, occurrence, title, notes, location, start, "end", all_day, tz, rrule
		FROM calendar_events WHERE calendar_id = ? ORDER BY rowid`, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []CalendarEvent{}
	for rows.Next() {
		var e CalendarEvent
		var end, rrule sql.NullString
		if err := rows.Scan(&e.UID, &e.Occurrence, &e.Title, &e.Notes, &e.Location, &e.Start, &end,
			&e.AllDay, &e.TZ, &rrule); err != nil {
			return nil, err
		}
		e.End, e.RRule = ptrString(end), ptrString(rrule)
		out = append(out, e)
	}
	return out, rows.Err()
}

// calError is a problem the user can fix; the API answers with Status and Code.
type calError struct {
	Status int
	Code   string
	Detail string
}

func (e *calError) Error() string { return e.Detail }

func badInput(code, detail string) *calError {
	return &calError{Status: http.StatusUnprocessableEntity, Code: code, Detail: detail}
}

var errCalendarNotFound = &calError{Status: http.StatusNotFound, Code: "not_found", Detail: "no such calendar"}

// normalizeCalendarURL accepts http(s) and webcal addresses (webcal:// becomes https://).
func normalizeCalendarURL(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	lower := strings.ToLower(raw)
	for _, prefix := range []string{"webcals://", "webcal://"} {
		if strings.HasPrefix(lower, prefix) {
			raw = "https://" + raw[len(prefix):]
		}
	}
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || len(raw) > 2000 {
		return "", badInput("invalid_url", "the address must start with https://, http:// or webcal://")
	}
	return u.String(), nil
}

func normalizeColor(s string) (string, bool) {
	s = strings.TrimSpace(s)
	if hex, ok := colorNames[strings.ToLower(s)]; ok {
		return hex, true
	}
	for _, c := range calendarColors {
		if strings.EqualFold(c, s) || strings.EqualFold(c[1:], s) {
			return c, true
		}
	}
	return "", false
}

const paletteSize = 16

var hexColor = regexp.MustCompile(`^#[0-9A-Fa-f]{6}$`)

// checkColor gives the colour to store. One from the phone's wallpaper (with its place in the palette)
// can be any #RRGGBB; without a place it must be one of the fixed set.
func checkColor(color string, palette *int) (string, error) {
	if palette == nil {
		if fixed, ok := normalizeColor(color); ok {
			return fixed, nil
		}
		return "", badInput("invalid_color", "unknown colour; use one of "+strings.Join(calendarColors, " "))
	}
	color = strings.TrimSpace(color)
	if *palette < 1 || *palette > paletteSize || !hexColor.MatchString(color) {
		return "", badInput("invalid_color", fmt.Sprintf("a palette colour needs palette 1 to %d and color #RRGGBB", paletteSize))
	}
	return strings.ToUpper(color), nil
}

func checkCalendarName(name string) error {
	if n := utf8.RuneCountInString(name); n < 1 || n > 100 {
		return badInput("invalid_name", "the name must have 1 to 100 characters")
	}
	return nil
}

func newCalendarID() string {
	b := make([]byte, 8)
	rand.Read(b)
	return "cal_" + hex.EncodeToString(b)
}

type calendarService struct {
	db      *sql.DB
	client  *http.Client
	maxSize int64
	now     func() time.Time
	notify  func() // data changed: copy it to the mirrors

	mu   sync.Mutex // one change of calendar data at a time
	stop chan struct{}
	done chan struct{}
}

func newCalendarService(db *sql.DB, notify func()) *calendarService {
	if notify == nil {
		notify = func() {}
	}
	return &calendarService{db: db, client: &http.Client{Timeout: fetchTimeout}, maxSize: maxCalendarSize,
		now: time.Now, notify: notify}
}

// window: from one year before today's midnight to one year after tomorrow's.
func (c *calendarService) window() (from, to time.Time, today string) {
	now := c.now().In(localZone())
	midnight := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	return midnight.AddDate(-1, 0, 0), midnight.AddDate(1, 0, 1), midnight.Format(dateLayout)
}

type fetched struct {
	data         []byte
	etag         string
	lastModified string
	notModified  bool
}

func (c *calendarService) fetch(address, etag, lastModified string) (*fetched, *calError) {
	ctx, cancel := context.WithTimeout(context.Background(), fetchTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, address, nil)
	if err != nil {
		return nil, badInput("invalid_url", err.Error())
	}
	req.Header.Set("User-Agent", "CheckThat/"+version)
	req.Header.Set("Accept", "text/calendar, */*;q=0.5")
	if etag != "" {
		req.Header.Set("If-None-Match", etag)
	}
	if lastModified != "" {
		req.Header.Set("If-Modified-Since", lastModified)
	}
	resp, err := c.client.Do(req)
	if err != nil {
		return nil, badInput("unreachable", "the address does not answer: "+err.Error())
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNotModified:
		return &fetched{notModified: true, etag: etag, lastModified: lastModified}, nil
	case http.StatusOK:
	default:
		return nil, badInput("http_status", "the address answered "+resp.Status)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, c.maxSize+1))
	if err != nil {
		return nil, badInput("unreachable", "download failed: "+err.Error())
	}
	if int64(len(data)) > c.maxSize {
		return nil, badInput("too_large", fmt.Sprintf("the calendar is larger than %d MB", c.maxSize>>20))
	}
	return &fetched{data: data, etag: resp.Header.Get("ETag"), lastModified: resp.Header.Get("Last-Modified")}, nil
}

// prepare reads a calendar and expands it into the current window.
func (c *calendarService) prepare(data []byte) (*icsCalendar, []CalendarEvent, *calError) {
	if int64(len(data)) > c.maxSize {
		return nil, nil, badInput("too_large", fmt.Sprintf("the calendar is larger than %d MB", c.maxSize>>20))
	}
	cal, err := parseICS(data, localZone())
	if err != nil {
		return nil, nil, badInput("not_ical", "this is not an iCalendar (.ics) calendar")
	}
	from, to, _ := c.window()
	events, err := expandCalendar(cal, from, to)
	if err != nil {
		return nil, nil, badInput("too_many_events", err.Error())
	}
	return cal, events, nil
}

func hashBytes(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

func hashEvents(events []CalendarEvent) string {
	data, _ := json.Marshal(events)
	return hashBytes(data)
}

func writeEvents(tx *sql.Tx, id string, events []CalendarEvent) error {
	if _, err := tx.Exec("DELETE FROM calendar_events WHERE calendar_id = ?", id); err != nil {
		return err
	}
	stmt, err := tx.Prepare(`INSERT OR REPLACE INTO calendar_events
		(calendar_id, uid, occurrence, title, notes, location, start, "end", all_day, tz, rrule)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
	if err != nil {
		return err
	}
	defer stmt.Close()
	for _, e := range events {
		if _, err := stmt.Exec(id, e.UID, e.Occurrence, e.Title, e.Notes, e.Location, e.Start,
			nullString(e.End), e.AllDay, e.TZ, nullString(e.RRule)); err != nil {
			return err
		}
	}
	return nil
}

// nameFor picks a name when the user gave none: the calendar's own, else the file or address.
func nameFor(cal *icsCalendar, address, fileName string) string {
	if cal != nil && cal.Name != "" {
		return truncateRunes(cal.Name, 100)
	}
	base := fileName
	if address != "" {
		if u, err := url.Parse(address); err == nil {
			base = path.Base(u.Path)
			if base == "/" || base == "." || strings.EqualFold(strings.TrimSuffix(base, path.Ext(base)), "basic") {
				base = u.Host
			}
		}
	}
	base = strings.TrimSuffix(path.Base(strings.ReplaceAll(base, `\`, "/")), ".ics")
	if strings.TrimSpace(base) == "" || base == "." || base == "-" {
		base = "Calendar"
	}
	return truncateRunes(base, 100)
}

func nameTaken(q querier, name, exceptID string) (bool, error) {
	var n int
	err := q.QueryRow("SELECT COUNT(*) FROM calendars WHERE deleted_at IS NULL AND lower(name) = lower(?) AND id != ?",
		name, exceptID).Scan(&n)
	return n > 0, err
}

func firstFreeColor(q querier) (string, error) {
	used, err := columnStrings(q, "SELECT color FROM calendars WHERE deleted_at IS NULL")
	if err != nil {
		return "", err
	}
	taken := map[string]bool{}
	for _, c := range used {
		taken[c] = true
	}
	for _, c := range calendarColors {
		if !taken[c] {
			return c, nil
		}
	}
	return calendarColors[len(used)%len(calendarColors)], nil
}

// NewCalendar is a calendar to add: either URL or Data (a file).
type NewCalendar struct {
	Name     string
	Color    string
	Palette  *int // see Calendar.Palette; needs Color
	URL      string
	Data     []byte
	FileName string
}

// Add downloads or reads the calendar first, so a bad address or file is
// refused and nothing is stored.
func (c *calendarService) Add(in NewCalendar) (*Calendar, error) {
	name := strings.TrimSpace(in.Name)
	if name != "" {
		if err := checkCalendarName(name); err != nil {
			return nil, err
		}
	}
	color := ""
	if strings.TrimSpace(in.Color) != "" || in.Palette != nil {
		var err error
		if color, err = checkColor(in.Color, in.Palette); err != nil {
			return nil, err
		}
	}
	source, data := "file", in.Data
	var address, etag, lastModified *string
	if strings.TrimSpace(in.URL) != "" {
		u, err := normalizeCalendarURL(in.URL)
		if err != nil {
			return nil, err
		}
		f, cerr := c.fetch(u, "", "")
		if cerr != nil {
			return nil, cerr
		}
		source, data, address = "url", f.data, &u
		etag, lastModified = &f.etag, &f.lastModified
	} else if len(data) == 0 {
		return nil, badInput("not_ical", "give an address or a file")
	}
	cal, events, cerr := c.prepare(data)
	if cerr != nil {
		return nil, cerr
	}

	c.mu.Lock()
	defer c.mu.Unlock()
	tx, err := c.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	if name == "" {
		base := nameFor(cal, ptrValue(address), in.FileName)
		name = base
		for i := 2; ; i++ {
			taken, err := nameTaken(tx, name, "")
			if err != nil {
				return nil, err
			}
			if !taken {
				break
			}
			name = fmt.Sprintf("%s %d", truncateRunes(base, 95), i)
		}
	} else if taken, err := nameTaken(tx, name, ""); err != nil || taken {
		if err != nil {
			return nil, err
		}
		return nil, &calError{Status: http.StatusConflict, Code: "name_taken", Detail: "a calendar named '" + name + "' already exists"}
	}
	if color == "" {
		if color, err = firstFreeColor(tx); err != nil {
			return nil, err
		}
	}
	rev, err := nextRev(tx)
	if err != nil {
		return nil, err
	}
	id, now := newCalendarID(), utcNow()
	_, today := c.windowDay()
	_, err = tx.Exec(`INSERT INTO calendars (id, name, color, source, url, hidden, data, data_hash, etag, last_modified,
		last_attempt_at, last_fetch_at, expanded_on, events_hash, event_count, events_rev, created_at, updated_at, rev, palette, position)
		VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
			(SELECT COALESCE(MAX(position), 0) + 1 FROM calendars WHERE deleted_at IS NULL))`,
		id, name, color, source, nullString(address), string(data), hashBytes(data), nullString(etag), nullString(lastModified),
		now, now, today, hashEvents(events), len(events), rev, now, now, rev, in.Palette)
	if err != nil {
		return nil, err
	}
	if err := writeEvents(tx, id, events); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	c.notify()
	return calendarByID(c.db, id)
}

func ptrValue(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func (c *calendarService) windowDay() (time.Time, string) {
	from, _, today := c.window()
	return from, today
}

// update describes one change of a calendar's data.
type update struct {
	data      []byte // new .ics; nil keeps the stored one
	events    []CalendarEvent
	expanded  bool // events already hold data's expansion
	etag      *string
	lastMod   *string
	succeeded bool      // a download or upload worked: last_fetch_at = now
	failure   *calError // the download failed: keep the data, record the error
	source    string    // switch to "url" (with address) or "file"
	address   *string
}

// store applies an update. The calendar's rev goes up only when clients
// would see a difference; events_rev only when the events changed.
func (c *calendarService) store(id string, u update) error {
	c.mu.Lock()
	defer c.mu.Unlock()
	tx, err := c.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var data, dataHash, expandedOn, eventsHash, lastErr, code sql.NullString
	var eventsRev int64
	var deleted sql.NullString
	err = tx.QueryRow(`SELECT data, data_hash, expanded_on, events_hash, last_error, error_code, events_rev, deleted_at
		FROM calendars WHERE id = ?`, id).Scan(&data, &dataHash, &expandedOn, &eventsHash, &lastErr, &code, &eventsRev, &deleted)
	if errors.Is(err, sql.ErrNoRows) || deleted.Valid {
		return errCalendarNotFound
	}
	if err != nil {
		return err
	}
	now := utcNow()
	_, today := c.windowDay()

	if u.failure != nil {
		// Clients show the code (unreachable, http_status…): a detail that changes with each try
		// (a timeout's address and port) needn't send the calendar to every device again
		visible := !lastErr.Valid || !code.Valid || code.String != u.failure.Code
		if !visible {
			// (the detail kept current for `checkthat status`, without sending it to every device)
			_, err = tx.Exec("UPDATE calendars SET last_attempt_at = ?, last_error = ? WHERE id = ?", now, u.failure.Detail, id)
		} else {
			var rev int64
			if rev, err = nextRev(tx); err == nil {
				_, err = tx.Exec(`UPDATE calendars SET last_attempt_at = ?, last_error = ?, error_code = ?, updated_at = ?, rev = ?
					WHERE id = ?`, now, u.failure.Detail, u.failure.Code, now, rev, id)
			}
		}
		if err != nil {
			return err
		}
		if err := tx.Commit(); err != nil {
			return err
		}
		if visible {
			c.notify()
		}
		return nil
	}

	newData := []byte(data.String)
	if u.data != nil {
		newData = u.data
	}
	newHash := hashBytes(newData)
	events, expandedHash, count := u.events, eventsHash.String, -1
	expanded := u.expanded
	if !expanded && (newHash != dataHash.String || expandedOn.String != today || !eventsHash.Valid) {
		_, evs, cerr := c.prepare(newData)
		if cerr != nil {
			return cerr
		}
		events, expanded = evs, true
	}
	eventsChanged := false
	if expanded {
		expandedHash, count = hashEvents(events), len(events)
		eventsChanged = expandedHash != eventsHash.String
	}
	visible := eventsChanged || u.succeeded || lastErr.Valid || u.source != ""

	if eventsChanged {
		if err := writeEvents(tx, id, events); err != nil {
			return err
		}
	}
	sets := []string{"data = ?", "data_hash = ?", "last_attempt_at = ?", "expanded_on = ?", "events_hash = ?"}
	args := []any{string(newData), newHash, now, today, expandedHash}
	if count >= 0 {
		sets, args = append(sets, "event_count = ?"), append(args, count)
	}
	if u.etag != nil || u.source == "file" {
		sets, args = append(sets, "etag = ?", "last_modified = ?"), append(args, nullString(u.etag), nullString(u.lastMod))
	}
	if u.source != "" {
		sets, args = append(sets, "source = ?", "url = ?"), append(args, u.source, nullString(u.address))
	}
	if visible {
		rev, err := nextRev(tx)
		if err != nil {
			return err
		}
		sets = append(sets, "last_error = NULL", "error_code = NULL", "updated_at = ?", "rev = ?")
		args = append(args, now, rev)
		if u.succeeded {
			sets, args = append(sets, "last_fetch_at = ?"), append(args, now)
		}
		if eventsChanged {
			sets, args = append(sets, "events_rev = ?"), append(args, rev)
		}
	}
	args = append(args, id)
	if _, err := tx.Exec("UPDATE calendars SET "+strings.Join(sets, ", ")+" WHERE id = ?", args...); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	if visible {
		c.notify()
	}
	return nil
}

// Refresh downloads a subscribed calendar again (or re-expands an uploaded
// one). A failed download is recorded on the calendar, not returned.
func (c *calendarService) Refresh(id string) (*Calendar, error) { return c.refresh(id, true) }

func (c *calendarService) refresh(id string, download bool) (*Calendar, error) {
	var source string
	var address, etag, lastModified sql.NullString
	err := c.db.QueryRow("SELECT source, url, etag, last_modified FROM calendars WHERE id = ? AND deleted_at IS NULL", id).
		Scan(&source, &address, &etag, &lastModified)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, errCalendarNotFound
	}
	if err != nil {
		return nil, err
	}
	u := update{}
	if source == "url" && download {
		f, cerr := c.fetch(address.String, etag.String, lastModified.String)
		switch {
		case cerr != nil:
			u.failure = cerr
		case f.notModified:
			u.succeeded = true
		default:
			u.data, u.etag, u.lastMod, u.succeeded = f.data, &f.etag, &f.lastModified, true
		}
	}
	if err := c.store(id, u); err != nil {
		var cerr *calError
		if !errors.As(err, &cerr) || cerr.Code == "not_found" {
			return nil, err
		}
		if err := c.store(id, update{failure: cerr}); err != nil { // the new data does not parse
			return nil, err
		}
	}
	return calendarByID(c.db, id)
}

// Upload replaces a calendar's data with a newer file; a subscription becomes a file.
func (c *calendarService) Upload(id string, data []byte) (*Calendar, error) {
	if len(data) == 0 {
		return nil, badInput("not_ical", "the file is empty")
	}
	_, events, cerr := c.prepare(data)
	if cerr != nil {
		return nil, cerr
	}
	if err := c.store(id, update{data: data, events: events, expanded: true, succeeded: true, source: "file"}); err != nil {
		return nil, err
	}
	return calendarByID(c.db, id)
}

// CalendarPatch changes what is set; a new URL is downloaded first and refused if it fails.
type CalendarPatch struct {
	Name *string `json:"name"`
	// A colour alone is a fixed one; with its place in the palette it comes from a wallpaper
	Color   *string `json:"color"`
	Palette *int    `json:"palette"`
	Hidden  *bool   `json:"hidden"`
	URL     *string `json:"url"`
}

func (c *calendarService) Update(id string, p CalendarPatch) (*Calendar, error) {
	current, err := calendarByID(c.db, id)
	if err != nil {
		return nil, err
	}
	if current == nil {
		return nil, errCalendarNotFound
	}
	name, color, palette, hidden := current.Name, current.Color, current.Palette, current.Hidden
	if p.Name != nil {
		name = strings.TrimSpace(*p.Name)
		if err := checkCalendarName(name); err != nil {
			return nil, err
		}
		if taken, err := nameTaken(c.db, name, id); err != nil || taken {
			if err != nil {
				return nil, err
			}
			return nil, &calError{Status: http.StatusConflict, Code: "name_taken", Detail: "a calendar named '" + name + "' already exists"}
		}
	}
	if p.Color != nil || p.Palette != nil {
		if color, err = checkColor(ptrValue(p.Color), p.Palette); err != nil {
			return nil, err
		}
		palette = p.Palette
	}
	if p.Hidden != nil {
		hidden = *p.Hidden
	}
	var newData *update
	if p.URL != nil {
		u, err := normalizeCalendarURL(*p.URL)
		if err != nil {
			return nil, err
		}
		if current.Source != "url" || current.URL == nil || *current.URL != u {
			f, cerr := c.fetch(u, "", "")
			if cerr != nil {
				return nil, cerr
			}
			_, events, cerr := c.prepare(f.data)
			if cerr != nil {
				return nil, cerr
			}
			newData = &update{data: f.data, events: events, expanded: true, etag: &f.etag, lastMod: &f.lastModified,
				succeeded: true, source: "url", address: &u}
		}
	}
	if name != current.Name || color != current.Color || !samePlace(palette, current.Palette) || hidden != current.Hidden {
		err := func() error {
			c.mu.Lock()
			defer c.mu.Unlock()
			tx, err := c.db.Begin()
			if err != nil {
				return err
			}
			defer tx.Rollback()
			// Read again inside the lock: only the fields this patch names change, and the name
			// is checked against what is stored now (two edits at once can't undo each other)
			fresh, err := calendarByID(tx, id)
			if err != nil {
				return err
			}
			if fresh == nil {
				return errCalendarNotFound
			}
			n, col, pal, hid := fresh.Name, fresh.Color, fresh.Palette, fresh.Hidden
			if p.Name != nil {
				n = name
				if taken, err := nameTaken(tx, n, id); err != nil || taken {
					if err != nil {
						return err
					}
					return &calError{Status: http.StatusConflict, Code: "name_taken", Detail: "a calendar named '" + n + "' already exists"}
				}
			}
			if p.Color != nil {
				col, pal = color, palette
			}
			if p.Hidden != nil {
				hid = hidden
			}
			rev, err := nextRev(tx)
			if err != nil {
				return err
			}
			if _, err := tx.Exec("UPDATE calendars SET name = ?, color = ?, palette = ?, hidden = ?, updated_at = ?, rev = ? WHERE id = ?",
				n, col, pal, hid, utcNow(), rev, id); err != nil {
				return err
			}
			return tx.Commit()
		}()
		if err != nil {
			return nil, err
		}
		c.notify()
	}
	if newData != nil {
		if err := c.store(id, *newData); err != nil {
			return nil, err
		}
	}
	return calendarByID(c.db, id)
}

func samePlace(a, b *int) bool {
	return a == b || (a != nil && b != nil && *a == *b)
}

// Reorder puts the calendars in the order of ids. Unknown ids are skipped and calendars not
// named stay behind the others, in the order they had. Only those that moved get a new rev.
func (c *calendarService) Reorder(ids []string) ([]Calendar, error) {
	c.mu.Lock()
	list, moved, err := func() (list []Calendar, moved bool, err error) {
		tx, err := c.db.Begin()
		if err != nil {
			return nil, false, err
		}
		defer tx.Rollback()
		if list, err = queryCalendars(tx, "WHERE deleted_at IS NULL"+calendarOrder); err != nil {
			return nil, false, err
		}
		place := map[string]int{}
		for _, id := range ids {
			if _, ok := place[id]; !ok {
				place[id] = len(place)
			}
		}
		before := slices.Clone(list)
		slices.SortStableFunc(list, func(a, b Calendar) int {
			pa, oka := place[a.ID]
			pb, okb := place[b.ID]
			switch {
			case oka && okb:
				return pa - pb
			case oka:
				return -1
			case okb:
				return 1
			}
			return 0
		})
		if slices.EqualFunc(before, list, func(a, b Calendar) bool { return a.ID == b.ID }) {
			return list, false, nil
		}
		now := utcNow()
		for i := range list {
			if list[i].Position == i+1 {
				continue
			}
			rev, err := nextRev(tx)
			if err != nil {
				return nil, false, err
			}
			if _, err := tx.Exec("UPDATE calendars SET position = ?, updated_at = ?, rev = ? WHERE id = ?", i+1, now, rev, list[i].ID); err != nil {
				return nil, false, err
			}
		}
		if list, err = queryCalendars(tx, "WHERE deleted_at IS NULL"+calendarOrder); err != nil {
			return nil, false, err
		}
		return list, true, tx.Commit()
	}()
	c.mu.Unlock()
	if err != nil {
		return nil, err
	}
	if moved {
		c.notify()
	}
	return list, nil
}

// Remove deletes a calendar; clients learn of it as a record with deleted_at.
func (c *calendarService) Remove(id string) (*Calendar, error) {
	c.mu.Lock()
	err := func() error {
		tx, err := c.db.Begin()
		if err != nil {
			return err
		}
		defer tx.Rollback()
		if cal, err := calendarByID(tx, id); err != nil || cal == nil {
			if err == nil {
				err = errCalendarNotFound
			}
			return err
		}
		rev, err := nextRev(tx)
		if err != nil {
			return err
		}
		now := utcNow()
		if _, err := tx.Exec(`UPDATE calendars SET deleted_at = ?, updated_at = ?, rev = ?, events_rev = ?, data = NULL,
			data_hash = NULL, events_hash = NULL, event_count = 0 WHERE id = ?`, now, now, rev, rev, id); err != nil {
			return err
		}
		if _, err := tx.Exec("DELETE FROM calendar_events WHERE calendar_id = ?", id); err != nil {
			return err
		}
		return tx.Commit()
	}()
	c.mu.Unlock()
	if err != nil {
		return nil, err
	}
	c.notify()
	list, err := queryCalendars(c.db, "WHERE id = ?", id)
	if err != nil || len(list) == 0 {
		return nil, err
	}
	return &list[0], nil
}

// RefreshDue downloads subscriptions not tried for an hour and re-expands
// calendars on a new day (the window moves).
func (c *calendarService) RefreshDue() {
	rows, err := c.db.Query("SELECT id, source, last_attempt_at, expanded_on FROM calendars WHERE deleted_at IS NULL")
	if err != nil {
		log.Printf("calendars: %v", err)
		return
	}
	type due struct {
		id, source       string
		attempt, expDate sql.NullString
	}
	var list []due
	for rows.Next() {
		var d due
		if rows.Scan(&d.id, &d.source, &d.attempt, &d.expDate) == nil {
			list = append(list, d)
		}
	}
	rows.Close()
	_, today := c.windowDay()
	for _, d := range list {
		stale := true
		if t, err := parseTime(d.attempt.String); err == nil {
			stale = c.now().Sub(t) >= refreshEvery-checkEvery/2
		}
		var err error
		switch {
		case d.source == "url" && stale:
			_, err = c.Refresh(d.id)
		case d.expDate.String != today:
			_, err = c.refresh(d.id, false) // an uploaded file, or a subscription checked recently: only expand again
		}
		if err != nil {
			log.Printf("calendar %s: %v", d.id, err)
		}
	}
}

// Start refreshes calendars now and then every few minutes, whatever is due.
func (c *calendarService) Start() {
	c.stop, c.done = make(chan struct{}), make(chan struct{})
	go func() {
		defer close(c.done)
		ticker := time.NewTicker(checkEvery)
		defer ticker.Stop()
		for {
			c.RefreshDue()
			select {
			case <-c.stop:
				return
			case <-ticker.C:
			}
		}
	}()
}

func (c *calendarService) Stop() {
	if c.stop != nil {
		close(c.stop)
		<-c.done
	}
}
