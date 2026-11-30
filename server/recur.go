package main

// Expands repeating iCalendar events into single occurrences, so clients get
// plain events and never need EXDATE or RECURRENCE-ID.
//
// Supported RRULE parts: FREQ (DAILY, WEEKLY, MONTHLY, YEARLY), INTERVAL,
// COUNT, UNTIL, BYDAY (with ordinals such as 2MO or -1FR), BYMONTHDAY,
// BYMONTH, BYSETPOS and WKST. Others (BYYEARDAY, BYWEEKNO, BYHOUR…) are ignored.

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"sort"
	"strconv"
	"strings"
	"time"
)

const maxOccurrences = 50_000 // per calendar, in the window

var errTooManyEvents = fmt.Errorf("more than %d events in two years", maxOccurrences)

type weekdayNum struct {
	N   int
	Day time.Weekday
}

type recurRule struct {
	Freq       string
	Interval   int
	Count      int
	Until      *time.Time // an instant; for all-day events a civil date
	ByDay      []weekdayNum
	ByMonthDay []int
	ByMonth    []int
	BySetPos   []int
	WkSt       time.Weekday
}

var dayNames = map[string]time.Weekday{"SU": time.Sunday, "MO": time.Monday, "TU": time.Tuesday,
	"WE": time.Wednesday, "TH": time.Thursday, "FR": time.Friday, "SA": time.Saturday}

func intList(v string) ([]int, error) {
	var out []int
	for _, s := range strings.Split(v, ",") {
		n, err := strconv.Atoi(strings.TrimSpace(s))
		if err != nil {
			return nil, err
		}
		out = append(out, n)
	}
	return out, nil
}

func parseRecurRule(text string, allDay bool, loc *time.Location) (recurRule, error) {
	r := recurRule{Interval: 1, WkSt: time.Monday}
	for _, part := range strings.Split(strings.TrimPrefix(strings.TrimSpace(text), "RRULE:"), ";") {
		k, v, ok := strings.Cut(part, "=")
		if !ok {
			continue
		}
		k, v = strings.ToUpper(strings.TrimSpace(k)), strings.ToUpper(strings.TrimSpace(v))
		var err error
		switch k {
		case "FREQ":
			r.Freq = v
		case "INTERVAL":
			r.Interval, err = strconv.Atoi(v)
			if r.Interval < 1 {
				r.Interval = 1
			}
		case "COUNT":
			r.Count, err = strconv.Atoi(v)
		case "UNTIL":
			var t time.Time
			var dateOnly bool
			t, dateOnly, _, err = parseDateValue(v, nil, loc)
			if err == nil {
				switch {
				case allDay && !dateOnly:
					t = civilOf(t.In(loc))
				case !allDay && dateOnly:
					t = time.Date(t.Year(), t.Month(), t.Day(), 23, 59, 59, 0, loc)
				}
				r.Until = &t
			}
		case "BYDAY":
			for _, d := range strings.Split(v, ",") {
				d = strings.TrimSpace(d)
				if len(d) < 2 {
					continue
				}
				day, ok := dayNames[d[len(d)-2:]]
				if !ok {
					return r, fmt.Errorf("bad BYDAY %q", d)
				}
				n := 0
				if num := d[:len(d)-2]; num != "" {
					if n, err = strconv.Atoi(strings.TrimPrefix(num, "+")); err != nil {
						return r, err
					}
				}
				r.ByDay = append(r.ByDay, weekdayNum{N: n, Day: day})
			}
		case "BYMONTHDAY":
			r.ByMonthDay, err = intList(v)
		case "BYMONTH":
			r.ByMonth, err = intList(v)
		case "BYSETPOS":
			r.BySetPos, err = intList(v)
		case "WKST":
			if day, ok := dayNames[v]; ok {
				r.WkSt = day
			}
		}
		if err != nil {
			return r, fmt.Errorf("bad %s: %w", k, err)
		}
	}
	switch r.Freq {
	case "DAILY", "WEEKLY", "MONTHLY", "YEARLY":
		return r, nil
	}
	return r, fmt.Errorf("unsupported FREQ %q", r.Freq)
}

func contains(list []int, n int) bool {
	for _, x := range list {
		if x == n {
			return true
		}
	}
	return false
}

func daysInMonth(y int, m time.Month) int { return civil(y, m+1, 0).Day() }

func (r recurRule) monthOK(d time.Time) bool {
	return len(r.ByMonth) == 0 || contains(r.ByMonth, int(d.Month()))
}

func (r recurRule) weekdayOK(d time.Time) bool {
	if len(r.ByDay) == 0 {
		return true
	}
	for _, w := range r.ByDay {
		if w.Day == d.Weekday() {
			return true
		}
	}
	return false
}

func (r recurRule) monthDayOK(d time.Time) bool {
	if len(r.ByMonthDay) == 0 {
		return true
	}
	last := daysInMonth(d.Year(), d.Month())
	for _, md := range r.ByMonthDay {
		if md == d.Day() || (md < 0 && last+md+1 == d.Day()) {
			return true
		}
	}
	return false
}

// nthWeekdays: the days of a span (a month or a year) that BYDAY picks, e.g. 2MO or -1FR.
func nthWeekdays(first time.Time, length int, byDay []weekdayNum) []time.Time {
	var out []time.Time
	for _, w := range byDay {
		var all []time.Time
		for i := 0; i < length; i++ {
			if d := first.AddDate(0, 0, i); d.Weekday() == w.Day {
				all = append(all, d)
			}
		}
		switch {
		case w.N == 0:
			out = append(out, all...)
		case w.N > 0 && w.N <= len(all):
			out = append(out, all[w.N-1])
		case w.N < 0 && -w.N <= len(all):
			out = append(out, all[len(all)+w.N])
		}
	}
	return out
}

func (r recurRule) monthDays(first, start time.Time) []time.Time {
	last := daysInMonth(first.Year(), first.Month())
	var out []time.Time
	switch {
	case len(r.ByMonthDay) > 0:
		for _, md := range r.ByMonthDay {
			day := md
			if md < 0 {
				day = last + md + 1
			}
			if day >= 1 && day <= last {
				if d := first.AddDate(0, 0, day-1); r.weekdayOK(d) {
					out = append(out, d)
				}
			}
		}
	case len(r.ByDay) > 0:
		out = nthWeekdays(first, last, r.ByDay)
	case start.Day() <= last:
		out = []time.Time{first.AddDate(0, 0, start.Day()-1)}
	}
	return out
}

// eachDate calls yield with the dates of the rule in order, from the period of
// start until a date passes limit or yield returns false. Dates are civil.
func (r recurRule) eachDate(start, limit time.Time, yield func(time.Time) bool) {
	weekFirst := start.AddDate(0, 0, -((int(start.Weekday()) - int(r.WkSt) + 7) % 7))
	for i := 0; i < 100_000; i++ {
		var period time.Time
		var dates []time.Time
		switch r.Freq {
		case "DAILY":
			period = start.AddDate(0, 0, i*r.Interval)
			if r.monthOK(period) && r.monthDayOK(period) && r.weekdayOK(period) {
				dates = []time.Time{period}
			}
		case "WEEKLY":
			period = weekFirst.AddDate(0, 0, 7*i*r.Interval)
			for k := 0; k < 7; k++ {
				d := period.AddDate(0, 0, k)
				dayOK := r.weekdayOK(d)
				if len(r.ByDay) == 0 {
					dayOK = d.Weekday() == start.Weekday()
				}
				if dayOK && r.monthOK(d) {
					dates = append(dates, d)
				}
			}
		case "MONTHLY":
			period = civil(start.Year(), start.Month()+time.Month(i*r.Interval), 1)
			if r.monthOK(period) {
				dates = r.monthDays(period, start)
			}
		case "YEARLY":
			year := start.Year() + i*r.Interval
			period = civil(year, time.January, 1)
			if len(r.ByMonth) == 0 && len(r.ByMonthDay) == 0 && len(r.ByDay) > 0 {
				dates = nthWeekdays(period, civil(year, 12, 31).YearDay(), r.ByDay)
			} else {
				months := r.ByMonth
				if len(months) == 0 {
					months = []int{int(start.Month())}
				}
				for _, m := range months {
					if m >= 1 && m <= 12 {
						dates = append(dates, r.monthDays(civil(year, time.Month(m), 1), start)...)
					}
				}
			}
		}
		if period.After(limit) {
			return
		}
		sort.Slice(dates, func(a, b int) bool { return dates[a].Before(dates[b]) })
		dates = uniqueDates(dates)
		if len(r.BySetPos) > 0 {
			var picked []time.Time
			for _, pos := range r.BySetPos {
				switch {
				case pos > 0 && pos <= len(dates):
					picked = append(picked, dates[pos-1])
				case pos < 0 && -pos <= len(dates):
					picked = append(picked, dates[len(dates)+pos])
				}
			}
			sort.Slice(picked, func(a, b int) bool { return picked[a].Before(picked[b]) })
			dates = uniqueDates(picked)
		}
		for _, d := range dates {
			if d.After(limit) || !yield(d) {
				return
			}
		}
	}
}

func uniqueDates(dates []time.Time) []time.Time {
	out := dates[:0]
	for i, d := range dates {
		if i == 0 || !d.Equal(dates[i-1]) {
			out = append(out, d)
		}
	}
	return out
}

// CalendarEvent is one occurrence of a background calendar event, in the
// same form as items: all-day ones use dates (end = last day, null for one
// day), timed ones RFC 3339 datetimes with offset.
type CalendarEvent struct {
	UID        string  `json:"uid"`
	Occurrence string  `json:"occurrence"`
	Title      string  `json:"title"`
	Notes      string  `json:"notes"`
	Location   string  `json:"location"`
	Start      string  `json:"start"`
	End        *string `json:"end"`
	AllDay     bool    `json:"all_day"`
	TZ         string  `json:"tz"`
	RRule      *string `json:"rrule"`
}

func truncateRunes(s string, n int) string {
	if r := []rune(s); len(r) > n {
		return string(r[:n])
	}
	return s
}

// expandCalendar turns the events of a calendar into occurrences that overlap [from, to).
func expandCalendar(cal *icsCalendar, from, to time.Time) ([]CalendarEvent, error) {
	// RECURRENCE-ID events replace single occurrences of the event with the same UID.
	overridden := map[string]map[string]bool{}
	for _, ev := range cal.Events {
		if ev.RecurrenceID != nil {
			if overridden[ev.UID] == nil {
				overridden[ev.UID] = map[string]bool{}
			}
			overridden[ev.UID][occurrenceKey(*ev.RecurrenceID, ev.AllDay, ev.Loc)] = true
		}
	}
	rules := map[string]string{}
	for _, ev := range cal.Events {
		if ev.RecurrenceID == nil && ev.RRule != "" {
			rules[ev.UID] = ev.RRule
		}
	}

	var out []CalendarEvent
	add := func(ev icsEvent, start time.Time, occurrence time.Time) error {
		if len(out) >= maxOccurrences {
			return errTooManyEvents
		}
		ce := CalendarEvent{UID: truncateRunes(ev.UID, 500), Title: truncateRunes(ev.Summary, 500),
			Notes: truncateRunes(ev.Description, 10_000), Location: truncateRunes(ev.Location, 500), AllDay: ev.AllDay}
		if rule, ok := rules[ev.UID]; ok {
			ce.RRule = &rule
		}
		display := ev.Loc
		if display == time.UTC || ev.AllDay {
			display = cal.Zone
		}
		ce.TZ = display.String()
		if ev.AllDay {
			days := int(ev.End.Sub(ev.Start).Hours()/24 + 0.5)
			last := start.AddDate(0, 0, max(days, 1)-1)
			if last.Format(dateLayout) < from.Format(dateLayout) || start.Format(dateLayout) >= to.Format(dateLayout) {
				return nil
			}
			ce.Start, ce.Occurrence = start.Format(dateLayout), occurrence.Format(dateLayout)
			if days > 1 {
				end := last.Format(dateLayout)
				ce.End = &end
			}
		} else {
			end := start.Add(ev.End.Sub(ev.Start))
			if end.Before(from) || !start.Before(to) {
				return nil
			}
			ce.Start, ce.Occurrence = start.In(display).Format(time.RFC3339), occurrence.In(display).Format(time.RFC3339)
			if end.After(start) {
				e := end.In(display).Format(time.RFC3339)
				ce.End = &e
			}
		}
		out = append(out, ce)
		return nil
	}

	for _, ev := range cal.Events {
		if ev.Cancelled {
			continue
		}
		if ev.RecurrenceID != nil {
			if err := add(ev, ev.Start, *ev.RecurrenceID); err != nil {
				return nil, err
			}
			continue
		}
		starts := []time.Time{ev.Start}
		if ev.RRule != "" {
			if rule, err := parseRecurRule(ev.RRule, ev.AllDay, ev.Loc); err == nil {
				starts = expandStarts(ev, rule, to)
			}
		}
		starts = append(starts, ev.RDates...)
		excluded := overridden[ev.UID]
		seen := map[string]bool{}
		for _, s := range starts {
			key := occurrenceKey(s, ev.AllDay, ev.Loc)
			if seen[key] || excluded[key] || isExcluded(ev, s) {
				continue
			}
			seen[key] = true
			if err := add(ev, s, s); err != nil {
				return nil, err
			}
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		a, b := out[i], out[j]
		if a.Start != b.Start {
			return eventSortKey(a) < eventSortKey(b)
		}
		if a.UID != b.UID {
			return a.UID < b.UID
		}
		return a.Occurrence < b.Occurrence
	})
	return out, nil
}

func eventSortKey(e CalendarEvent) string {
	if e.AllDay {
		return e.Start
	}
	t, _ := time.Parse(time.RFC3339, e.Start)
	return t.UTC().Format("2006-01-02T15:04:05")
}

// expandStarts lists the starts of a repeating event up to the window's end.
func expandStarts(ev icsEvent, rule recurRule, to time.Time) []time.Time {
	local := ev.Start
	if !ev.AllDay {
		local = ev.Start.In(ev.Loc)
	}
	h, m, s := local.Clock()
	var out []time.Time
	n := 0
	rule.eachDate(civilOf(local), civilOf(to).AddDate(0, 0, 1), func(d time.Time) bool {
		occ := d
		if !ev.AllDay {
			occ = time.Date(d.Year(), d.Month(), d.Day(), h, m, s, 0, ev.Loc)
		}
		if occ.Before(ev.Start) {
			return true
		}
		if rule.Until != nil && occ.After(*rule.Until) {
			return false
		}
		n++
		if rule.Count > 0 && n > rule.Count {
			return false
		}
		out = append(out, occ)
		return len(out) <= maxOccurrences
	})
	return out
}

func occurrenceKey(t time.Time, allDay bool, loc *time.Location) string {
	if allDay {
		return t.Format("20060102")
	}
	return strconv.FormatInt(t.Unix(), 10)
}

func isExcluded(ev icsEvent, occ time.Time) bool {
	day := occ.Format("20060102")
	if !ev.AllDay {
		day = occ.In(ev.Loc).Format("20060102")
	}
	for _, d := range ev.ExDays {
		if d == day {
			return true
		}
	}
	for _, t := range ev.ExDates {
		if (ev.AllDay && civilOf(t.In(ev.Loc)).Equal(occ)) || (!ev.AllDay && t.Equal(occ)) {
			return true
		}
	}
	return false
}

func shortHash(s string) string {
	sum := sha256.Sum256([]byte(s))
	return hex.EncodeToString(sum[:8])
}
