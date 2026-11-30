package main

// A small iCalendar (.ics, RFC 5545) reader: just enough of VEVENT for
// background calendars. Pure Go, no C. Time zones are looked up by their TZID
// name (the VTIMEZONE blocks themselves are not interpreted).

import (
	"errors"
	"strconv"
	"strings"
	"time"
)

var errNotICal = errors.New("not an iCalendar file")

type icsProp struct {
	Name   string
	Params map[string]string
	Value  string
}

// icsEvent is one VEVENT. All-day events hold civil dates (midnight UTC) and
// an exclusive End; timed events hold instants and the zone of their DTSTART.
type icsEvent struct {
	UID, Summary, Description, Location string
	Start, End                          time.Time
	AllDay                              bool
	Loc                                 *time.Location
	RRule                               string
	RDates                              []time.Time
	ExDates                             []time.Time
	ExDays                              []string // EXDATE;VALUE=DATE on a timed event: the whole day
	RecurrenceID                        *time.Time
	Cancelled                           bool
}

type icsCalendar struct {
	Name   string // X-WR-CALNAME
	Zone   *time.Location
	Events []icsEvent
}

// parseICS reads a calendar; times without a zone use X-WR-TIMEZONE or fallback.
// Broken events are skipped rather than failing the whole calendar.
func parseICS(data []byte, fallback *time.Location) (*icsCalendar, error) {
	text := strings.TrimPrefix(string(data), "\ufeff")
	text = strings.ReplaceAll(text, "\r\n", "\n")
	text = strings.ReplaceAll(text, "\r", "\n")
	var lines []string
	for _, raw := range strings.Split(text, "\n") {
		if raw != "" && (raw[0] == ' ' || raw[0] == '\t') && len(lines) > 0 {
			lines[len(lines)-1] += raw[1:] // folded line
			continue
		}
		if strings.TrimSpace(raw) != "" {
			lines = append(lines, raw)
		}
	}
	if len(lines) == 0 || !strings.EqualFold(strings.TrimSpace(lines[0]), "BEGIN:VCALENDAR") {
		return nil, errNotICal
	}

	cal := &icsCalendar{Zone: fallback}
	var stack []string
	var current []icsProp
	var raw [][]icsProp
	for _, line := range lines {
		p, ok := parseContentLine(line)
		if !ok {
			continue
		}
		switch p.Name {
		case "BEGIN":
			stack = append(stack, strings.ToUpper(strings.TrimSpace(p.Value)))
			if len(stack) == 2 && stack[1] == "VEVENT" {
				current = nil
			}
			continue
		case "END":
			if len(stack) > 0 {
				if len(stack) == 2 && stack[1] == "VEVENT" {
					raw = append(raw, current)
				}
				stack = stack[:len(stack)-1]
			}
			continue
		}
		switch {
		case len(stack) == 1:
			switch p.Name {
			case "X-WR-CALNAME":
				cal.Name = strings.TrimSpace(unescapeText(p.Value))
			case "X-WR-TIMEZONE":
				if loc := loadZone(p.Value); loc != nil {
					cal.Zone = loc
				}
			}
		case len(stack) == 2 && stack[1] == "VEVENT":
			current = append(current, p)
		}
	}
	for _, props := range raw {
		if ev, err := buildEvent(props, cal.Zone); err == nil {
			cal.Events = append(cal.Events, ev)
		}
	}
	return cal, nil
}

func parseContentLine(line string) (icsProp, bool) {
	colon, inQuote := -1, false
	for i := 0; i < len(line) && colon < 0; i++ {
		switch line[i] {
		case '"':
			inQuote = !inQuote
		case ':':
			if !inQuote {
				colon = i
			}
		}
	}
	if colon < 0 {
		return icsProp{}, false
	}
	parts := splitOutside(line[:colon], ';')
	name := strings.ToUpper(strings.TrimSpace(parts[0]))
	if dot := strings.LastIndexByte(name, '.'); dot >= 0 {
		name = name[dot+1:] // group prefix such as "item1."
	}
	p := icsProp{Name: name, Params: map[string]string{}, Value: line[colon+1:]}
	for _, part := range parts[1:] {
		if k, v, ok := strings.Cut(part, "="); ok {
			p.Params[strings.ToUpper(strings.TrimSpace(k))] = strings.Trim(v, `"`)
		}
	}
	return p, name != ""
}

func splitOutside(s string, sep byte) []string {
	var out []string
	start, inQuote := 0, false
	for i := 0; i < len(s); i++ {
		switch {
		case s[i] == '"':
			inQuote = !inQuote
		case s[i] == sep && !inQuote:
			out = append(out, s[start:i])
			start = i + 1
		}
	}
	return append(out, s[start:])
}

func unescapeText(s string) string {
	if !strings.Contains(s, `\`) {
		return s
	}
	var b strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == '\\' && i+1 < len(s) {
			i++
			switch s[i] {
			case 'n', 'N':
				b.WriteByte('\n')
			default: // \, \; \\ and anything unexpected
				b.WriteByte(s[i])
			}
			continue
		}
		b.WriteByte(s[i])
	}
	return b.String()
}

// Windows zone names that Outlook and Exchange feeds use.
var windowsZones = map[string]string{
	"central europe standard time":   "Europe/Prague",
	"central european standard time": "Europe/Warsaw",
	"w. europe standard time":        "Europe/Berlin",
	"romance standard time":          "Europe/Paris",
	"gmt standard time":              "Europe/London",
	"greenwich standard time":        "Atlantic/Reykjavik",
	"e. europe standard time":        "Europe/Chisinau",
	"fle standard time":              "Europe/Kiev",
	"gtb standard time":              "Europe/Bucharest",
	"russian standard time":          "Europe/Moscow",
	"eastern standard time":          "America/New_York",
	"central standard time":          "America/Chicago",
	"mountain standard time":         "America/Denver",
	"pacific standard time":          "America/Los_Angeles",
	"utc":                            "UTC",
	"coordinated universal time":     "UTC",
}

// loadZone finds a time zone by TZID, or returns nil.
func loadZone(name string) *time.Location {
	name = strings.TrimSpace(name)
	candidates := []string{name, strings.TrimPrefix(name, "/")}
	if parts := strings.Split(strings.Trim(name, "/"), "/"); len(parts) >= 2 {
		candidates = append(candidates, strings.Join(parts[len(parts)-2:], "/")) // /mozilla.org/…/Europe/Prague
	}
	if win, ok := windowsZones[strings.ToLower(name)]; ok {
		candidates = append(candidates, win)
	}
	for _, c := range candidates {
		if c == "" || c == "Local" {
			continue
		}
		if loc, err := time.LoadLocation(c); err == nil {
			return loc
		}
	}
	return nil
}

func civil(y int, m time.Month, d int) time.Time { return time.Date(y, m, d, 0, 0, 0, 0, time.UTC) }

func civilOf(t time.Time) time.Time { return civil(t.Year(), t.Month(), t.Day()) }

// parseDateValue reads a DATE or DATE-TIME value.
func parseDateValue(value string, params map[string]string, zone *time.Location) (t time.Time, allDay bool, loc *time.Location, err error) {
	v := strings.TrimSpace(value)
	if strings.EqualFold(params["VALUE"], "DATE") || len(v) == 8 {
		d, err := time.Parse("20060102", v)
		return d, true, zone, err
	}
	loc = zone
	if tz := params["TZID"]; tz != "" {
		if l := loadZone(tz); l != nil {
			loc = l
		}
	}
	if strings.HasSuffix(strings.ToUpper(v), "Z") {
		t, err = time.Parse("20060102T150405", v[:len(v)-1])
		return t, false, time.UTC, err
	}
	t, err = time.ParseInLocation("20060102T150405", v, loc)
	return t, false, loc, err
}

// parseDuration reads e.g. P1D, PT1H30M, -P1W into whole days and the rest.
func parseDuration(s string) (days int, rest time.Duration, err error) {
	s = strings.ToUpper(strings.TrimSpace(s))
	sign := 1
	if strings.HasPrefix(s, "-") {
		sign = -1
	}
	s = strings.TrimLeft(s, "+-")
	if !strings.HasPrefix(s, "P") {
		return 0, 0, errors.New("bad duration")
	}
	inTime, num := false, ""
	for _, c := range s[1:] {
		switch {
		case c >= '0' && c <= '9':
			num += string(c)
		case c == 'T':
			inTime = true
		default:
			n, err := strconv.Atoi(num)
			if err != nil {
				return 0, 0, errors.New("bad duration")
			}
			num = ""
			switch {
			case c == 'W':
				days += 7 * n
			case c == 'D':
				days += n
			case c == 'H' && inTime:
				rest += time.Duration(n) * time.Hour
			case c == 'M' && inTime:
				rest += time.Duration(n) * time.Minute
			case c == 'S' && inTime:
				rest += time.Duration(n) * time.Second
			default:
				return 0, 0, errors.New("bad duration")
			}
		}
	}
	return sign * days, time.Duration(sign) * rest, nil
}

func buildEvent(props []icsProp, zone *time.Location) (icsEvent, error) {
	ev := icsEvent{Loc: zone}
	var end *icsProp
	duration, haveStart := "", false
	for _, p := range props {
		switch p.Name {
		case "UID":
			ev.UID = strings.TrimSpace(p.Value)
		case "SUMMARY":
			ev.Summary = strings.TrimSpace(unescapeText(p.Value))
		case "DESCRIPTION":
			ev.Description = strings.TrimSpace(unescapeText(p.Value))
		case "LOCATION":
			ev.Location = strings.TrimSpace(unescapeText(p.Value))
		case "STATUS":
			ev.Cancelled = strings.EqualFold(strings.TrimSpace(p.Value), "CANCELLED")
		case "DTSTART":
			t, allDay, loc, err := parseDateValue(p.Value, p.Params, zone)
			if err != nil {
				return ev, err
			}
			ev.Start, ev.AllDay, ev.Loc, haveStart = t, allDay, loc, true
		case "DTEND":
			q := p
			end = &q
		case "DURATION":
			duration = p.Value
		case "RRULE":
			if ev.RRule == "" {
				ev.RRule = strings.TrimSpace(p.Value)
			}
		case "EXDATE", "RDATE":
			if strings.EqualFold(p.Params["VALUE"], "PERIOD") {
				continue
			}
			for _, v := range strings.Split(p.Value, ",") {
				t, allDay, _, err := parseDateValue(v, p.Params, zone)
				if err != nil {
					continue
				}
				switch {
				case p.Name == "RDATE":
					ev.RDates = append(ev.RDates, t)
				case allDay:
					ev.ExDays = append(ev.ExDays, t.Format("20060102"))
				default:
					ev.ExDates = append(ev.ExDates, t)
				}
			}
		case "RECURRENCE-ID":
			if t, _, _, err := parseDateValue(p.Value, p.Params, zone); err == nil {
				ev.RecurrenceID = &t
			}
		}
	}
	if !haveStart {
		return ev, errors.New("event without DTSTART")
	}
	if end != nil {
		if t, allDay, _, err := parseDateValue(end.Value, end.Params, zone); err == nil {
			if ev.AllDay && !allDay {
				t = civilOf(t.In(zone))
			}
			ev.End = t
		}
	} else if duration != "" {
		if days, rest, err := parseDuration(duration); err == nil {
			if ev.AllDay {
				ev.End = ev.Start.AddDate(0, 0, days)
			} else {
				ev.End = ev.Start.In(ev.Loc).AddDate(0, 0, days).Add(rest)
			}
		}
	}
	switch {
	case ev.AllDay && !ev.End.After(ev.Start):
		ev.End = ev.Start.AddDate(0, 0, 1)
	case !ev.AllDay && (ev.End.IsZero() || ev.End.Before(ev.Start)):
		ev.End = ev.Start
	}
	if ev.UID == "" {
		ev.UID = "nouid-" + shortHash(ev.Summary+"|"+ev.Start.String())
	}
	return ev, nil
}
