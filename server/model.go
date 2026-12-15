package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"
	_ "time/tzdata" // time zones even in an image without /usr/share/zoneinfo
	"unicode/utf8"
)

const dateLayout = "2006-01-02"

var (
	idPattern   = regexp.MustCompile(`^[A-Za-z0-9_\-]{1,64}$`)
	timePattern = regexp.MustCompile(`^([01]\d|2[0-3]):[0-5]\d$`)
	rrulePart   = regexp.MustCompile(`^[A-Z]+=[A-Z0-9,+\-:;TZ]+$`)
)

// Reminder is either {"kind":"before","minutes":15} for timed items, or
// {"kind":"day","days_before":3,"at":"09:00"} for all-day items and countdowns.
type Reminder struct {
	Kind       string  `json:"kind"`
	Minutes    *int    `json:"minutes,omitempty"`
	DaysBefore *int    `json:"days_before,omitempty"`
	At         *string `json:"at,omitempty"`
}

// Item is a task or an event. All-day items use dates, timed ones datetimes with an offset.
type Item struct {
	ID        string     `json:"id"`
	Title     string     `json:"title"`
	Notes     string     `json:"notes"`
	Start     *string    `json:"start"`
	End       *string    `json:"end"`
	AllDay    bool       `json:"all_day"`
	TZ        string     `json:"tz"`
	RRule     *string    `json:"rrule"`
	Reminders []Reminder `json:"reminders"`
	DoneAt    *time.Time `json:"done_at"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
	DeletedAt *time.Time `json:"deleted_at"`
	Rev       int64      `json:"rev"`
}

// Countdown is a yearly date to count down to, such as a birthday.
type Countdown struct {
	ID        string     `json:"id"`
	Name      string     `json:"name"`
	Date      string     `json:"date"`
	YearKnown bool       `json:"year_known"`
	Kind      string     `json:"kind"`
	Reminders []Reminder `json:"reminders"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
	DeletedAt *time.Time `json:"deleted_at"`
	Rev       int64      `json:"rev"`
}

type syncPull struct {
	Rev        int64       `json:"rev"`
	DataID     string      `json:"data_id"` // changes after a restore: clients then download everything again
	Items      []Item      `json:"items"`
	Countdowns []Countdown `json:"countdowns"`
	Calendars  []Calendar  `json:"calendars"`
}

type syncPush struct {
	Items      []Item      `json:"items"`
	Countdowns []Countdown `json:"countdowns"`
}

type syncPushResult struct {
	Rev     int64    `json:"rev"`
	Applied []string `json:"applied"`
	Stale   []string `json:"stale"`
}

// -- validation -----------------------------------------------------------

func checkText(field, value string, min, max int) error {
	n := utf8.RuneCountInString(value)
	if n < min || n > max {
		return fmt.Errorf("%s must have %d to %d characters", field, min, max)
	}
	return nil
}

func checkSynced(id string, created, updated time.Time) error {
	if !idPattern.MatchString(id) {
		return errors.New("id must be 1-64 letters, digits, '-' or '_'")
	}
	if created.IsZero() || updated.IsZero() {
		return errors.New("created_at and updated_at are required")
	}
	return nil
}

// serverNow is the server's clock, which has the last word on time: a device whose clock
// runs ahead can't stamp its changes later than now (they would win every conflict for good).
var serverNow = func() time.Time { return time.Now().UTC().Truncate(time.Second) }

// notAhead brings the stamps of an incoming change back to the server's now.
func notAhead(created, updated *time.Time) {
	now := serverNow()
	if updated.After(now) {
		*updated = now
	}
	if created.After(*updated) {
		*created = *updated
	}
}

func utcPtr(t *time.Time) *time.Time {
	if t == nil {
		return nil
	}
	u := t.UTC()
	return &u
}

func (r Reminder) validate(allowBefore bool) error {
	switch r.Kind {
	case "before":
		if !allowBefore {
			return errors.New(`countdown reminders must be of kind "day"`)
		}
		if r.Minutes == nil || *r.Minutes < 0 || *r.Minutes > 60*24*60 || r.DaysBefore != nil || r.At != nil {
			return errors.New(`a "before" reminder takes only minutes (0-86400)`)
		}
	case "day":
		if r.DaysBefore == nil || *r.DaysBefore < 0 || *r.DaysBefore > 366 || r.At == nil ||
			!timePattern.MatchString(*r.At) || r.Minutes != nil {
			return errors.New(`a "day" reminder takes days_before (0-366) and at ("HH:MM")`)
		}
	default:
		return errors.New(`reminder kind must be "before" or "day"`)
	}
	return nil
}

func checkReminders(list []Reminder, allowBefore bool) ([]Reminder, error) {
	if len(list) > 20 {
		return nil, errors.New("at most 20 reminders")
	}
	for _, r := range list {
		if err := r.validate(allowBefore); err != nil {
			return nil, err
		}
	}
	if list == nil {
		list = []Reminder{}
	}
	return list, nil
}

// normalize checks an incoming item and brings it into the stored form.
func (it *Item) normalize() error {
	if err := checkSynced(it.ID, it.CreatedAt, it.UpdatedAt); err != nil {
		return err
	}
	notAhead(&it.CreatedAt, &it.UpdatedAt)
	if err := checkText("title", it.Title, 1, 500); err != nil {
		return err
	}
	if err := checkText("notes", it.Notes, 0, 10_000); err != nil {
		return err
	}
	if it.TZ == "" {
		it.TZ = localZone().String()
	}
	if _, err := time.LoadLocation(it.TZ); err != nil {
		return fmt.Errorf("unknown time zone %q", it.TZ)
	}
	reminders, err := checkReminders(it.Reminders, true)
	if err != nil {
		return err
	}
	it.Reminders = reminders
	if it.RRule != nil {
		rule := strings.TrimPrefix(*it.RRule, "RRULE:")
		parts := strings.Split(rule, ";")
		valid := len(rule) <= 500 && strings.HasPrefix(parts[0], "FREQ=")
		for _, p := range parts {
			valid = valid && rrulePart.MatchString(p)
		}
		if !valid {
			return errors.New("rrule must look like FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=8")
		}
		it.RRule = &rule
	}
	if err := it.normalizeRange(); err != nil {
		return err
	}
	it.CreatedAt, it.UpdatedAt = it.CreatedAt.UTC(), it.UpdatedAt.UTC()
	it.DoneAt, it.DeletedAt = utcPtr(it.DoneAt), utcPtr(it.DeletedAt)
	return nil
}

func (it *Item) normalizeRange() error {
	if it.End != nil && it.Start == nil {
		return errors.New("end needs a start")
	}
	if it.RRule != nil && it.Start == nil {
		return errors.New("a repeating item needs a start")
	}
	if it.Start == nil {
		return nil
	}
	parse := func(value string) (time.Time, string, error) {
		if it.AllDay {
			t, err := time.Parse(dateLayout, value)
			if err != nil {
				return t, "", fmt.Errorf("all-day items take dates like 2026-11-28, got %q", value)
			}
			return t, t.Format(dateLayout), nil
		}
		t, err := time.Parse(time.RFC3339, value)
		if err != nil {
			return t, "", fmt.Errorf("timed items take datetimes like 2026-11-28T08:00:00+01:00, got %q", value)
		}
		return t, t.Format(time.RFC3339), nil
	}
	start, startText, err := parse(*it.Start)
	if err != nil {
		return err
	}
	it.Start = &startText
	if it.End != nil {
		end, endText, err := parse(*it.End)
		if err != nil {
			return err
		}
		if end.Before(start) {
			return errors.New("end is before start")
		}
		it.End = &endText
	}
	return nil
}

func (cd *Countdown) normalize() error {
	if err := checkSynced(cd.ID, cd.CreatedAt, cd.UpdatedAt); err != nil {
		return err
	}
	notAhead(&cd.CreatedAt, &cd.UpdatedAt)
	if err := checkText("name", cd.Name, 1, 200); err != nil {
		return err
	}
	if _, err := time.Parse(dateLayout, cd.Date); err != nil {
		return fmt.Errorf("date must look like 2027-01-01, got %q", cd.Date)
	}
	if cd.Kind == "" {
		cd.Kind = "birthday"
	}
	if cd.Kind != "birthday" && cd.Kind != "other" {
		return errors.New(`kind must be "birthday" or "other"`)
	}
	reminders, err := checkReminders(cd.Reminders, false)
	if err != nil {
		return err
	}
	cd.Reminders = reminders
	cd.CreatedAt, cd.UpdatedAt = cd.CreatedAt.UTC(), cd.UpdatedAt.UTC()
	cd.DeletedAt = utcPtr(cd.DeletedAt)
	return nil
}

// -- database rows --------------------------------------------------------

func timeText(t time.Time) string { return t.UTC().Format(time.RFC3339Nano) }

func nullTime(t *time.Time) sql.NullString {
	if t == nil {
		return sql.NullString{}
	}
	return sql.NullString{String: timeText(*t), Valid: true}
}

func nullString(s *string) sql.NullString {
	if s == nil {
		return sql.NullString{}
	}
	return sql.NullString{String: *s, Valid: true}
}

func parseTime(s string) (time.Time, error) { return time.Parse(time.RFC3339Nano, s) }

func parseNullTime(s sql.NullString) (*time.Time, error) {
	if !s.Valid {
		return nil, nil
	}
	t, err := parseTime(s.String)
	return &t, err
}

func ptrString(s sql.NullString) *string {
	if !s.Valid {
		return nil
	}
	return &s.String
}

func remindersJSON(list []Reminder) string {
	data, _ := json.Marshal(list)
	return string(data)
}

func scanItems(rows *sql.Rows) ([]Item, error) {
	defer rows.Close()
	items := []Item{}
	for rows.Next() {
		var it Item
		var start, end, rrule, doneAt, deletedAt sql.NullString
		var reminders, createdAt, updatedAt string
		if err := rows.Scan(&it.ID, &it.Title, &it.Notes, &start, &end, &it.AllDay, &it.TZ, &rrule,
			&reminders, &doneAt, &createdAt, &updatedAt, &deletedAt, &it.Rev); err != nil {
			return nil, err
		}
		it.Start, it.End, it.RRule = ptrString(start), ptrString(end), ptrString(rrule)
		if err := json.Unmarshal([]byte(reminders), &it.Reminders); err != nil {
			return nil, err
		}
		var err error
		if it.CreatedAt, err = parseTime(createdAt); err != nil {
			return nil, err
		}
		if it.UpdatedAt, err = parseTime(updatedAt); err != nil {
			return nil, err
		}
		if it.DoneAt, err = parseNullTime(doneAt); err != nil {
			return nil, err
		}
		if it.DeletedAt, err = parseNullTime(deletedAt); err != nil {
			return nil, err
		}
		items = append(items, it)
	}
	return items, rows.Err()
}

func scanCountdowns(rows *sql.Rows) ([]Countdown, error) {
	defer rows.Close()
	out := []Countdown{}
	for rows.Next() {
		var cd Countdown
		var deletedAt sql.NullString
		var reminders, createdAt, updatedAt string
		if err := rows.Scan(&cd.ID, &cd.Name, &cd.Date, &cd.YearKnown, &cd.Kind, &reminders,
			&createdAt, &updatedAt, &deletedAt, &cd.Rev); err != nil {
			return nil, err
		}
		if err := json.Unmarshal([]byte(reminders), &cd.Reminders); err != nil {
			return nil, err
		}
		var err error
		if cd.CreatedAt, err = parseTime(createdAt); err != nil {
			return nil, err
		}
		if cd.UpdatedAt, err = parseTime(updatedAt); err != nil {
			return nil, err
		}
		if cd.DeletedAt, err = parseNullTime(deletedAt); err != nil {
			return nil, err
		}
		out = append(out, cd)
	}
	return out, rows.Err()
}

func queryItems(q querier, where string, args ...any) ([]Item, error) {
	rows, err := q.Query("SELECT "+itemColumns+" FROM items "+where, args...)
	if err != nil {
		return nil, err
	}
	return scanItems(rows)
}

func queryCountdowns(q querier, where string, args ...any) ([]Countdown, error) {
	rows, err := q.Query("SELECT "+countdownColumns+" FROM countdowns "+where, args...)
	if err != nil {
		return nil, err
	}
	return scanCountdowns(rows)
}

// storedUpdatedAt returns when the stored version of a record was last changed, if there is one.
func storedUpdatedAt(tx *sql.Tx, table, id string) (time.Time, bool, error) {
	var text string
	err := tx.QueryRow("SELECT updated_at FROM "+table+" WHERE id = ?", id).Scan(&text)
	if errors.Is(err, sql.ErrNoRows) {
		return time.Time{}, false, nil
	}
	if err != nil {
		return time.Time{}, false, err
	}
	t, err := parseTime(text)
	// A stamp ahead of the server (stored before it kept them back) counts as now: it can't
	// win against every later change
	if now := serverNow(); t.After(now) {
		t = now
	}
	return t, true, err
}

// sameRecord: the stored version is exactly this one, e.g. a send repeated after its answer
// was lost. Taken as applied without a new rev, so no device downloads it again.
func sameRecord[T any](stored []T, incoming T, clearRev func(*T)) bool {
	if len(stored) != 1 {
		return false
	}
	a, b := stored[0], incoming
	clearRev(&a)
	clearRev(&b)
	ja, errA := json.Marshal(a)
	jb, errB := json.Marshal(b)
	return errA == nil && errB == nil && bytes.Equal(ja, jb)
}

// upsertItem stores it unless the server already holds a newer version (last write wins).
// Clients give every new version a later updated_at than the one before (stampAfter), so
// the same updated_at with the same content is a repeat; with other content (clients
// before that rule) the later write still wins.
func upsertItem(tx *sql.Tx, it Item) (bool, error) {
	stored, found, err := storedUpdatedAt(tx, "items", it.ID)
	if err != nil || (found && stored.After(it.UpdatedAt)) {
		return false, err
	}
	if found && stored.Equal(it.UpdatedAt) {
		old, err := queryItems(tx, "WHERE id = ?", it.ID)
		if err != nil {
			return false, err
		}
		if sameRecord(old, it, func(i *Item) { i.Rev = 0 }) {
			return true, nil
		}
	}
	rev, err := nextRev(tx)
	if err != nil {
		return false, err
	}
	_, err = tx.Exec(`INSERT INTO items (`+itemColumns+`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT (id) DO UPDATE SET title = excluded.title, notes = excluded.notes, start = excluded.start,
		"end" = excluded."end", all_day = excluded.all_day, tz = excluded.tz, rrule = excluded.rrule,
		reminders = excluded.reminders, done_at = excluded.done_at, created_at = excluded.created_at,
		updated_at = excluded.updated_at, deleted_at = excluded.deleted_at, rev = excluded.rev`,
		it.ID, it.Title, it.Notes, nullString(it.Start), nullString(it.End), it.AllDay, it.TZ, nullString(it.RRule),
		remindersJSON(it.Reminders), nullTime(it.DoneAt), timeText(it.CreatedAt), timeText(it.UpdatedAt),
		nullTime(it.DeletedAt), rev)
	return err == nil, err
}

func upsertCountdown(tx *sql.Tx, cd Countdown) (bool, error) {
	stored, found, err := storedUpdatedAt(tx, "countdowns", cd.ID)
	if err != nil || (found && stored.After(cd.UpdatedAt)) {
		return false, err
	}
	if found && stored.Equal(cd.UpdatedAt) {
		old, err := queryCountdowns(tx, "WHERE id = ?", cd.ID)
		if err != nil {
			return false, err
		}
		if sameRecord(old, cd, func(c *Countdown) { c.Rev = 0 }) {
			return true, nil
		}
	}
	rev, err := nextRev(tx)
	if err != nil {
		return false, err
	}
	_, err = tx.Exec(`INSERT INTO countdowns (`+countdownColumns+`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT (id) DO UPDATE SET name = excluded.name, date = excluded.date, year_known = excluded.year_known,
		kind = excluded.kind, reminders = excluded.reminders, created_at = excluded.created_at,
		updated_at = excluded.updated_at, deleted_at = excluded.deleted_at, rev = excluded.rev`,
		cd.ID, cd.Name, cd.Date, cd.YearKnown, cd.Kind, remindersJSON(cd.Reminders),
		timeText(cd.CreatedAt), timeText(cd.UpdatedAt), nullTime(cd.DeletedAt), rev)
	return err == nil, err
}
