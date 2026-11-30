package main

import (
	"strings"
	"testing"
	"time"
)

func ics(lines ...string) []byte {
	all := append([]string{"BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//test//EN"}, lines...)
	return []byte(strings.Join(append(all, "END:VCALENDAR"), "\r\n") + "\r\n")
}

func prague(t *testing.T) *time.Location {
	t.Helper()
	t.Setenv("TZ", "Europe/Prague")
	loc, _ := time.LoadLocation("Europe/Prague")
	return loc
}

// expandAt expands data in the window around a fixed day, 2026-11-30.
func expandAt(t *testing.T, data []byte) []CalendarEvent {
	t.Helper()
	loc := prague(t)
	cal, err := parseICS(data, loc)
	if err != nil {
		t.Fatal(err)
	}
	day := time.Date(2026, 11, 30, 0, 0, 0, 0, loc)
	events, err := expandCalendar(cal, day.AddDate(-1, 0, 0), day.AddDate(1, 0, 1))
	if err != nil {
		t.Fatal(err)
	}
	return events
}

func starts(events []CalendarEvent) []string {
	var out []string
	for _, e := range events {
		out = append(out, e.Start)
	}
	return out
}

func eq(t *testing.T, got, want any) {
	t.Helper()
	if g, w := fmtAny(got), fmtAny(want); g != w {
		t.Fatalf("\n got %s\nwant %s", g, w)
	}
}

func fmtAny(v any) string {
	switch x := v.(type) {
	case []string:
		return "[" + strings.Join(x, " ") + "]"
	case *string:
		if x == nil {
			return "<nil>"
		}
		return *x
	case string:
		return x
	case bool:
		if x {
			return "true"
		}
		return "false"
	case int:
		return itoa(x)
	}
	return "?"
}

func TestNotACalendarIsRefused(t *testing.T) {
	for _, data := range []string{"", "hello", "<html><body>Not found</body></html>", "BEGIN:VCARD\r\nEND:VCARD"} {
		if _, err := parseICS([]byte(data), time.UTC); err != errNotICal {
			t.Errorf("%q: want errNotICal, got %v", data, err)
		}
	}
}

func TestAllDayEventsUseDatesAndAnInclusiveEnd(t *testing.T) {
	events := expandAt(t, ics(
		"X-WR-CALNAME:Sv\\, átky",
		"BEGIN:VEVENT", "UID:a", "SUMMARY:Štědrý den", "DTSTART;VALUE=DATE:20261224", "DTEND;VALUE=DATE:20261225", "END:VEVENT",
		"BEGIN:VEVENT", "UID:b", "SUMMARY:Prázdniny", "DTSTART;VALUE=DATE:20261223", "DTEND;VALUE=DATE:20270103", "END:VEVENT",
		"BEGIN:VEVENT", "UID:c", "SUMMARY:Bez konce", "DTSTART;VALUE=DATE:20261201", "END:VEVENT",
	))
	eq(t, starts(events), []string{"2026-12-01", "2026-12-23", "2026-12-24"})
	eq(t, events[0].End, "<nil>")
	eq(t, events[1].End, "2027-01-02")
	eq(t, events[2].End, "<nil>")
	eq(t, events[2].AllDay, true)
	eq(t, events[2].Occurrence, "2026-12-24")
}

func TestFoldedLinesAndEscapedText(t *testing.T) {
	data := ics("BEGIN:VEVENT", "UID:x", "SUMMARY:Přednáška z ",
		" dynamiky", "DESCRIPTION:Řádek 1\\nŘádek 2\\, s čárkou\\; a středníkem \\\\ konec",
		"LOCATION;LANGUAGE=cs:\"Konviktská 20\"\\, Praha", "DTSTART:20261201T090000Z", "END:VEVENT")
	cal, err := parseICS(data, time.UTC)
	if err != nil {
		t.Fatal(err)
	}
	ev := cal.Events[0]
	eq(t, ev.Summary, "Přednáška z dynamiky")
	eq(t, ev.Description, "Řádek 1\nŘádek 2, s čárkou; a středníkem \\ konec")
	eq(t, ev.Location, "\"Konviktská 20\", Praha")
}

func TestTimeZones(t *testing.T) {
	events := expandAt(t, ics(
		"X-WR-TIMEZONE:Europe/Prague",
		"BEGIN:VTIMEZONE", "TZID:Europe/Prague", "BEGIN:STANDARD", "DTSTART:19701025T030000", "TZOFFSETFROM:+0200",
		"TZOFFSETTO:+0100", "END:STANDARD", "END:VTIMEZONE",
		"BEGIN:VEVENT", "UID:tzid", "DTSTART;TZID=Europe/Prague:20261201T080000", "DTEND;TZID=Europe/Prague:20261201T093000", "SUMMARY:TZID", "END:VEVENT",
		"BEGIN:VEVENT", "UID:utc", "DTSTART:20261201T120000Z", "DURATION:PT45M", "SUMMARY:UTC", "END:VEVENT",
		"BEGIN:VEVENT", "UID:float", "DTSTART:20261201T150000", "DTEND:20261201T160000", "SUMMARY:Floating", "END:VEVENT",
		"BEGIN:VEVENT", "UID:ny", "DTSTART;TZID=America/New_York:20261201T120000", "SUMMARY:New York", "END:VEVENT",
		"BEGIN:VEVENT", "UID:win", "DTSTART;TZID=\"W. Europe Standard Time\":20261202T100000", "SUMMARY:Outlook", "END:VEVENT",
	))
	eq(t, starts(events), []string{"2026-12-01T08:00:00+01:00", "2026-12-01T13:00:00+01:00",
		"2026-12-01T15:00:00+01:00", "2026-12-01T12:00:00-05:00", "2026-12-02T10:00:00+01:00"})
	eq(t, events[0].End, "2026-12-01T09:30:00+01:00")
	eq(t, events[1].End, "2026-12-01T13:45:00+01:00")
	eq(t, events[1].TZ, "Europe/Prague")
	eq(t, events[3].End, "<nil>")
	eq(t, events[3].TZ, "America/New_York")
}

func TestWeeklyRepeatWithExceptionsAndAMovedOccurrence(t *testing.T) {
	events := expandAt(t, ics(
		"BEGIN:VEVENT", "UID:lecture", "SUMMARY:Statika", "DTSTART;TZID=Europe/Prague:20261012T080000",
		"DTEND;TZID=Europe/Prague:20261012T094000", "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261104T225959Z",
		"EXDATE;TZID=Europe/Prague:20261014T080000,20261021T080000", "END:VEVENT",
		"BEGIN:VEVENT", "UID:lecture", "SUMMARY:Statika (posunuto)", "RECURRENCE-ID;TZID=Europe/Prague:20261026T080000",
		"DTSTART;TZID=Europe/Prague:20261027T100000", "DTEND;TZID=Europe/Prague:20261027T114000", "END:VEVENT",
		"BEGIN:VEVENT", "UID:lecture", "RECURRENCE-ID;TZID=Europe/Prague:20261102T080000", "STATUS:CANCELLED",
		"DTSTART;TZID=Europe/Prague:20261102T080000", "END:VEVENT",
	))
	// 8:00 stays 8:00 across the switch to winter time on 25 Oct
	eq(t, starts(events), []string{"2026-10-12T08:00:00+02:00", "2026-10-19T08:00:00+02:00",
		"2026-10-27T10:00:00+01:00", "2026-10-28T08:00:00+01:00", "2026-11-04T08:00:00+01:00"})
	eq(t, events[2].Title, "Statika (posunuto)")
	eq(t, events[2].Occurrence, "2026-10-26T08:00:00+01:00")
	eq(t, events[3].End, "2026-10-28T09:40:00+01:00")
	eq(t, events[0].RRule, "FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261104T225959Z")
	eq(t, events[2].RRule, "FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261104T225959Z")
}

func TestCancelledEventsAreLeftOut(t *testing.T) {
	events := expandAt(t, ics(
		"BEGIN:VEVENT", "UID:a", "STATUS:CANCELLED", "DTSTART;VALUE=DATE:20261201", "END:VEVENT",
		"BEGIN:VEVENT", "UID:b", "STATUS:CONFIRMED", "DTSTART;VALUE=DATE:20261202", "END:VEVENT",
	))
	eq(t, starts(events), []string{"2026-12-02"})
}

func TestMonthlyAndYearlyRules(t *testing.T) {
	events := expandAt(t, ics(
		// last Friday of the month, three times
		"BEGIN:VEVENT", "UID:m", "DTSTART;VALUE=DATE:20261127", "RRULE:FREQ=MONTHLY;BYDAY=-1FR;COUNT=3", "END:VEVENT",
		// a birthday every year since 1990: only the ones in the window
		"BEGIN:VEVENT", "UID:y", "DTSTART;VALUE=DATE:19900308", "RRULE:FREQ=YEARLY", "END:VEVENT",
		// the last working day of the month, twice
		"BEGIN:VEVENT", "UID:p", "DTSTART;VALUE=DATE:20261201", "RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=2", "END:VEVENT",
		// 31st only in months that have it
		"BEGIN:VEVENT", "UID:d", "DTSTART;VALUE=DATE:20261231", "RRULE:FREQ=MONTHLY;COUNT=3", "END:VEVENT",
	))
	byUID := map[string][]string{}
	for _, e := range events {
		byUID[e.UID] = append(byUID[e.UID], e.Start)
	}
	eq(t, byUID["m"], []string{"2026-11-27", "2026-12-25", "2027-01-29"})
	eq(t, byUID["y"], []string{"2026-03-08", "2027-03-08"})
	eq(t, byUID["p"], []string{"2026-12-31", "2027-01-29"})
	eq(t, byUID["d"], []string{"2026-12-31", "2027-01-31", "2027-03-31"})
}

func TestEndlessRepeatsStopAtTheWindow(t *testing.T) {
	events := expandAt(t, ics(
		"BEGIN:VEVENT", "UID:daily", "DTSTART:20200101T060000Z", "RRULE:FREQ=DAILY", "END:VEVENT",
		"BEGIN:VEVENT", "UID:old", "DTSTART;VALUE=DATE:20200101", "END:VEVENT",
		"BEGIN:VEVENT", "UID:far", "DTSTART;VALUE=DATE:20300101", "END:VEVENT",
	))
	if n := len(events); n < 730 || n > 733 {
		t.Fatalf("want about two years of daily events, got %d", n)
	}
	eq(t, events[0].Start, "2025-11-30T07:00:00+01:00")
	eq(t, events[len(events)-1].Start, "2027-11-30T07:00:00+01:00")
}

func TestEveryOtherWeekOnTuesdays(t *testing.T) {
	events := expandAt(t, ics(
		"BEGIN:VEVENT", "UID:w", "DTSTART;VALUE=DATE:20261201", "RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=4", "END:VEVENT",
		"BEGIN:VEVENT", "UID:e", "DTSTART;VALUE=DATE:20261202", "RRULE:FREQ=DAILY;COUNT=3", "EXDATE;VALUE=DATE:20261203", "END:VEVENT",
	))
	eq(t, starts(events), []string{"2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-15", "2026-12-17"})
}
