# CheckThat for Android

Agenda, calendar and countdowns on your phone, with three home-screen widgets and reminders that work offline. Android 12 or newer.

## Install

**With [Obtainium](https://github.com/ImranR98/Obtainium) (recommended – updates arrive by themselves):**

1. In Obtainium: **Add app** → `https://github.com/Summit-W/CheckThat`
2. Under *Filter APKs by regular expression* enter `checkthat-.*\.apk` → **Add** → **Install**.

**Or by hand:** download `checkthat-<version>.apk` from the [latest release](https://github.com/Summit-W/CheckThat/releases/latest) and open it on the phone (allow installing from your browser or file manager when asked).

## Connect to your server

The first start guides you through the setup in three steps:

1. **Starting the server** – the details of the container to copy, and the commands for a computer without Docker so far. Skip it with **The server is already running**.
2. **Address and security** – how the phone reaches your server, e.g. `http://192.168.1.5:16384`, `http://my-server:16384` over a VPN, or `https://tasks.example.com` behind a [reverse proxy](../deploy/README.md#2-make-it-reachable). If you type just a name or an IP, `http://` and port 16384 are added.
3. **Verifying access** – the token for the phone, created on the server:
   ```bash
   docker exec checkthat checkthat token create phone
   ```

At the end the app offers what reminders need: notifications and running in the background. Some phones (Samsung One UI, Xiaomi and others) delay reminders of apps whose background activity is limited.

## Settings

The gear at the top of every page opens them: the state of the server and of the copies of its data, the look of the widgets, adding one, permissions for reminders, default reminders of countdowns, language and version. The server's address and the token are changed there under **Server**.

## In the app

- **Agenda** – everything ahead, by day; tick an item off (undo is offered for a moment), tap it to edit or delete it.
- **Calendar** – scrolls week by week; tap a day for its list, including faded history.
- **Countdowns** – sorted by the days left; new ones get reminders 3 days before and on the day at 9:00.
- **Reminders** – a notification with **Done**, **In 10 min** and **In 1 h**; tapping it opens the item. Reminders missed while the phone was off (up to 6 hours back) show when it starts again.

## Widgets

Long-press the home screen → **Widgets** → **CheckThat**:

| Widget | Shows |
|---|---|
| **Agenda** | what's coming, grouped by day, with check boxes |
| **Countdowns** | birthdays and other dates, with the days left |
| **Week** | seven days side by side; ‹ › move by a week, the calendar icon (or the month name) jumps back to this week, a day opens it in the calendar |

In the app, swipe left and right or use the bottom bar to move between Agenda, Calendar and Countdowns. Tapping the open page again goes back to its start, in the calendar to this week.

How far ahead tasks and background calendars show is set for the app and for the widgets in **Settings → Task visibility**: today and tomorrow, 7 days, 30 days or all.

All start at 4×2 and grow downwards. After you add one, its settings open (background, dark text, and the range for Agenda). All widgets share one look, also set in **Settings → Appearance**; turn off **Same appearance for all widgets** to set each on its own.

## Adding items

Type naturally, and the date and time are taken from the text:

| You type | You get |
|---|---|
| `Dentist tomorrow 9:00` | tomorrow at 9:00 |
| `Meeting on Wednesday 14:00–15:30` | next Wednesday, 14:00 to 15:30 |
| `Trip Sat 8:00 – Sun 16:00` | a weekend event with times |
| `Holidays 27.–31. 12.` | an all-day event over five days |
| `Submit the report by Friday` | all day, on Friday |

You can always adjust the date, time, reminder and repeat by hand before saving.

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
| `logic/Agenda.kt` | groups by day and month, time labels, occurrences of repeating items |
| `logic/Repeat.kt` | repeats (RRULE): occurrences; checking one off moves to the next – same as the desktop (`logic.js`) |
| `logic/Calendar.kt`, `logic/Countdowns.kt` | what is on which day (calendar, Week widget); countdowns, ages and their reminders |
| `logic/Background.kt` | background calendars: their events beside the items, when one is over, texts of the settings and the detail |
| `logic/Outbox.kt`, `data/Repo.kt` | local copy, queue of changes and sync – same rules as the desktop (`logic.js`) |
| `logic/Reminders.kt`, `reminder/` | computing and scheduling reminders; notifications with "Done" and snooze |
| `widget/` | the Agenda, Countdowns and Week widgets and their settings |
| `ui/` | the screens: Agenda, Calendar, Countdowns, new/edit item, server connection, background calendars (`BackgroundScreens.kt`) |
