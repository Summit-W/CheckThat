"""The pictures of the desktop widgets for the README: dark, in English, twice the size, all with the same
made-up data (shared/showcase.json) and of the same shape, without anything around the card.

    CHECKTHAT_SERVER_BIN=/tmp/checkthat python3 desktop/tests/showcase.py plasma|gnome|cinnamon <folder>
    python3 desktop/tests/showcase.py seed <server> <token>      (only the data, for windows/showcase.ps1)

Writes <folder>/<desktop>.png and .json with the radius of the card's corners (docs/images/render.mjs cuts them
off). The days are counted from today: CI sets the computer's clock to the `now` of the data (at-showcase-time.sh).
Plasma runs in the harness (Qt from pip and stand-ins for its modules), the others in the real desktops.
"""

import json
import os
import subprocess
import sys
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
DATA = json.loads((HERE.parents[1] / "shared/showcase.json").read_text())
SIZE = (380, 607)  # the shape of the Windows widget, whose size is fixed
sys.path.insert(0, str(HERE))
if os.name != "nt":  # (Windows has zones of its own, showcase.ps1 sets one)
    os.environ.setdefault("TZ", DATA["zone"])


def moment(day, time=""):
    """A day from today, with a time when there is one"""
    if day is None:
        return None
    on = date.today() + timedelta(days=day)
    if not time:
        return on.isoformat()
    hours, minutes = map(int, time.split(":"))
    return datetime(on.year, on.month, on.day, hours, minutes).astimezone().isoformat()


def ics(calendar):
    def stamp(day, time):
        return datetime.fromisoformat(moment(day, time)).astimezone(tz=None).strftime("%Y%m%dT%H%M%S")
    events = []
    for event in calendar["events"]:
        for n, day in enumerate(range(event.get("weekly_from", event["day"]), 60, 7)):
            events.append(f"BEGIN:VEVENT\r\nUID:{n}-{event['title']}\r\nDTSTAMP:20261101T000000Z\r\nDTSTART:{stamp(day, event['time'])}\r\n"
                          f"DTEND:{stamp(day, event['end_time'])}\r\nSUMMARY:{event['title']}\r\nLOCATION:{event['location']}\r\nEND:VEVENT\r\n")
    return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//showcase//EN\r\n" + "".join(events) + "END:VCALENDAR\r\n"


def records():
    """The items and countdowns as the server takes them"""
    made = {"created_at": "2026-10-01T00:00:00Z", "updated_at": "2026-10-01T00:00:00Z"}
    items = [{"id": f"10000000-0000-4000-8000-0000000000{n:02}", "title": task["title"], "notes": task.get("notes", ""),
              "start": moment(task["day"], task.get("time", "")), "end": moment(task.get("end_day"), task.get("end_time", "")),
              "all_day": task["day"] is not None and "time" not in task,
              "done_at": moment(task["day"], "20:00") if task.get("done") else None, **made} for n, task in enumerate(DATA["tasks"])]
    countdowns = []
    for n, one in enumerate(DATA["countdowns"]):
        day = date.today() + timedelta(days=one["in"])
        countdowns.append({"id": f"20000000-0000-4000-8000-0000000000{n:02}", "name": one["name"], "year_known": "turns" in one,
                           "date": f"{day.year - one.get('turns', 0)}{day:-%m-%d}", "kind": "birthday" if one.get("birthday", True) else "other",
                           "reminders": [], **made})
    return items, countdowns


def post(server, to, body, kind):
    request = urllib.request.Request(f"{server.url}/api/v1/{to}", data=body, method="POST",
                                     headers={"Authorization": f"Bearer {server.token}", "Content-Type": kind})
    urllib.request.urlopen(request, timeout=5).read()


def seed(server):
    items, countdowns = records()
    post(server, "sync", json.dumps({"items": items, "countdowns": countdowns}).encode(), "application/json")
    for calendar in DATA["calendars"]:
        boundary = "checkthat-showcase"
        fields = "".join(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{key}\"\r\n\r\n{calendar[key]}\r\n" for key in ("name", "color"))
        body = (f"{fields}--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"calendar.ics\"\r\n"
                f"Content-Type: text/calendar\r\n\r\n{ics(calendar)}\r\n--{boundary}--\r\n").encode()
        post(server, "calendars", body, f"multipart/form-data; boundary={boundary}")


def plasma(server, folder):
    os.environ["QT_SCALE_FACTOR"] = "2"
    import plasmoid_harness
    widget = plasmoid_harness.Plasmoid(server.url, server.token, language="en", size=SIZE, highlight=DATA["accent"], storage=Path(server.tmp.name) / "storage")
    widget.set_config("backgroundOpacity", 100)
    shown = {task["title"] for task in DATA["tasks"] if not task.get("done")}
    if not widget.wait(lambda: shown < {row["title"] for row in widget.rows()}, 15):
        raise RuntimeError(f"the widget does not show everything: {widget.rows()} {widget.warnings}")
    widget.process(1)
    widget.grab(folder / "plasma.png")
    (folder / "plasma.json").write_text(json.dumps({"radius": 0}))   # (its corners are transparent)
    widget.close()


def in_shell(desktop, server, folder):
    scratch = Path(server.tmp.name) / "shell"
    scratch.mkdir()
    env = {**os.environ, "CHECKTHAT_URL": server.url, "CHECKTHAT_TOKEN": server.token, "LANG": "C.UTF-8", "CHECKTHAT_SHOTS": str(folder.resolve()),
           "CHECKTHAT_SHOWCASE": json.dumps({"width": SIZE[0], "height": SIZE[1]}), "CHECKTHAT_SCREEN": "1600x1400"}
    if desktop == "cinnamon":
        env.pop("DISPLAY", None)
    run = {"gnome": "gnome-shell", "cinnamon": "cinnamon"}[desktop]
    result = subprocess.run(["sh", str(HERE / run / "run.sh"), str(server.ext.parents[1]), str(scratch)], env=env, capture_output=True, text=True, timeout=240)
    if "PROBE ERROR" in result.stdout or not (folder / f"{desktop}.json").exists():
        raise RuntimeError(result.stdout[-4000:] + result.stderr[-2000:])


def main():
    if sys.argv[1] == "seed":
        return seed(SimpleNamespace(url=sys.argv[2], token=sys.argv[3]))
    desktop, folder = sys.argv[1], Path(sys.argv[2])
    folder.mkdir(parents=True, exist_ok=True)
    from test_gnome import WithServer
    server = WithServer()
    server.setUp()
    try:
        seed(server)
        plasma(server, folder) if desktop == "plasma" else in_shell(desktop, server, folder)
    finally:
        server.tearDown()
    print(f"{folder}/{desktop}.png")


if __name__ == "__main__":
    main()
