# CheckThat for Android

A lightweight native app with the agenda, a calendar and countdowns from a CheckThat server, three home-screen widgets and reminders that work offline. No WebView, no telemetry. Requires Android 12 or newer.

## Install

1. Download `checkthat-<version>.apk` from the [latest release](https://github.com/Summit-W/CheckThat/releases/latest) on the phone.
2. Open it and confirm the installation; allow installing from the browser or file manager when asked.

For automatic updates, [Obtainium](https://github.com/ImranR98/Obtainium) can be used.

## Connect to your server

The first start guides you through the setup in three steps:

1. **Starting the server** – the details of the container to copy, and the commands for Docker. Skip it with **The server is already running**.
2. **Address and security** – how the phone reaches your server, e.g. `http://192.168.1.5:16384`, `http://my-server:16384` over a VPN, or `https://tasks.example.com` behind a [reverse proxy](../deploy/README.md#2-make-it-reachable). If you type just a name or an IP, `http://` and port 16384 are added.
3. **Access verification** – the token for the phone, created on the server:
   <pre><code>docker exec checkthat checkthat token create <i>device-name</i></code></pre>

   Replace *device-name* with a name of your choice.

At the end the app offers what reminders need: notifications and running in the background. Some phones (Samsung One UI, Xiaomi and others) delay reminders of apps whose background activity is limited.

## Settings

The gear at the top of every page opens them: the state of the server and of the copies of its data, task visibility, the look of the widgets, adding one, permissions for reminders, default reminders of countdowns, language and version. The server's address and the token are changed there under the server's state.

**Task visibility** sets how far ahead tasks and background calendars show: today and tomorrow, 7 days, 30 days or all; background calendars can be left out. The Agenda and the Calendar in the app and the Agenda and Week widgets have their own setting. Overdue tasks always show, tasks without a date only with all. The widget on a computer has its own.

## In the app

Swipe left and right or use the bottom bar to move between the three pages. Tapping the open page again goes back to its start, in the calendar to this week.

- **Agenda** – what's ahead, by day; tick an item off (it stays crossed out for five seconds while a ring around the box runs out, and another tap on the box takes the tick back), tap it to edit or delete it.
- **Calendar** – scrolls week by week; tap a day for its list, including faded history.
- **Countdowns** – sorted by the days left; new ones get reminders 3 days before and on the day at 9:00, which can be changed in the settings.
- **Reminders** – a notification with **Done**, **In 10 min** and **In 1 h**; tapping it opens the item. Reminders missed while the phone was off (up to 6 hours back) show when it starts again.

## Widgets

Long-press the home screen → **Widgets** → **CheckThat**:

| Widget | Shows |
|---|---|
| **Agenda** | what's coming, grouped by day, with check boxes |
| **Countdowns** | birthdays and other dates, with the days left |
| **Week** | seven days side by side; ‹ › move by a week, the calendar icon (or the month name) jumps back to this week, a day opens it in the calendar |

All start at 4×2 and grow downwards. After you add one, its settings open (background, dark text, and task visibility for Agenda and Week). All widgets share one look, also set in **Settings → Widget appearance**; turn off **Same appearance for all widgets** to set each on its own.

## Adding items

The words today, tomorrow and the day after tomorrow, a time and a range of times are taken from the text, in the app's language and in English:

| You type | You get |
|---|---|
| `Dentist tomorrow 9:00` | tomorrow at 9:00 |
| `Meeting tomorrow 14:00–15:30` | tomorrow, 14:00 to 15:30 |
| `Trip the day after tomorrow 8am – 4pm` | in two days, 8:00 to 16:00 |
| `Submit the report today` | all day, today |
| `Call 18:00` | today at 18:00, or tomorrow when it is already past |

Weekdays and dates such as "Friday" or "27. 12." stay in the title. Those, an end on another day, the reminder and the repeat are picked in the form before saving.

## Sharing into CheckThat

Share text from any app (a message, a web page, an e-mail) and choose **CheckThat**: a new item opens filled in. The first line, or an e-mail's subject, is the title and the rest goes to the note. A date and time in the title are recognised as when typing. Nothing is saved until you tap **Save**, and it works offline too.

## Background calendars

Someone else's calendar – a timetable, shifts, holidays – can show beside your items, in its own colour and read-only: **Calendar → Background calendars (the calendar with a link, at the top) → Add calendar**. Paste its `.ics` (or `webcal://`) address, which the server refreshes every hour, or upload an `.ics` file. The server keeps them, so every device sees the same ones.

Tapping an event shows its details, with **Create as a task** to add an item with the same title and time. Past events stay faded in the calendar, and leave the Agenda and the widgets.

## Development

See [`CONTRIBUTING.md`](../CONTRIBUTING.md) for building and testing. A map of the code:

| File | What it does |
|---|---|
| `logic/Share.kt` | title and note from shared text |
| `logic/Recognize.kt` | today, tomorrow, the day after tomorrow and times from text |
| `logic/Visibility.kt` | how far ahead each list shows tasks and background calendars |
| `logic/Agenda.kt` | groups by day and month, time labels, occurrences of repeating items |
| `logic/Repeat.kt` | repeats (RRULE): occurrences; checking one off moves to the next – same as the desktop (`logic.js`) |
| `logic/Calendar.kt`, `logic/Countdowns.kt` | what is on which day (calendar, Week widget); countdowns, ages and their reminders |
| `logic/Background.kt` | background calendars: their events beside the items, when one is over, texts of the settings and the detail |
| `logic/Outbox.kt`, `data/Repo.kt` | local copy, queue of changes and sync – same rules as the desktop (`logic.js`) |
| `logic/Reminders.kt`, `reminder/` | computing and scheduling reminders; notifications with "Done" and snooze |
| `widget/` | the Agenda, Countdowns and Week widgets and their settings |
| `widget-motion.mjs` (in this folder) | draws how the logo and the tick move in the widgets (`node android/widget-motion.mjs` after a change of `logoFrame` or `tickFrame`) |
| `ui/` | the screens: Agenda, Calendar, Countdowns, new/edit item, server connection, background calendars (`BackgroundScreens.kt`) |
