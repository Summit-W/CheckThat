"""For run.sh: drives the CheckThat desklet in a running Cinnamon like a person would
(xdotool clicks and types on the X screen) and looks inside it over Cinnamon's D-Bus
Eval. Prints PROBE RESULT <json> for test_cinnamon.py, or PROBE ERROR <what>.
Screenshots of the card go to CHECKTHAT_SHOTS when set."""

import ast
import json
import os
import subprocess
import sys
import time
from pathlib import Path

UUID = "checkthat@summit-w"
DESKLET = f'imports.ui.deskletManager.definitions.find(d => d.uuid === "{UUID}")?.desklet'
SHOTS = os.environ.get("CHECKTHAT_SHOTS", "")
CONFIG = Path(os.environ["XDG_CONFIG_HOME"]) / "cinnamon/spices" / UUID / f"{UUID}.json"
FOLDER = Path(os.environ["XDG_DATA_HOME"]) / "cinnamon/desklets" / UUID


def ev(code):
    """Runs code (a function body; d is the desklet) inside Cinnamon and returns what it returns."""
    wrapped = (f"(() => {{ try {{ const d = {DESKLET}; {code} }} "
               f"catch (e) {{ return {{probeError: String(e) + '\\n' + e.stack}}; }} }})()")
    out = subprocess.run(["gdbus", "call", "--session", "--dest", "org.Cinnamon", "--object-path", "/org/Cinnamon",
                          # quoted, or gdbus may read the code as a value of its own
                          "--method", "org.Cinnamon.Eval", json.dumps(wrapped)], capture_output=True, text=True, timeout=20)
    if out.returncode != 0:
        raise RuntimeError(out.stderr.strip())
    text = out.stdout.strip()  # (true, '<JSON>')
    value = ast.literal_eval(text[text.index(",") + 1:-1].strip())
    if not text.startswith("(true"):
        raise RuntimeError(f"Eval failed ({value}): {code}")
    value = json.loads(value) if value else None
    if isinstance(value, dict) and "probeError" in value:
        raise RuntimeError(f"{value['probeError']} in: {code}")
    return value


def wait_for(code, seconds):
    end = time.time() + seconds
    last = None
    while time.time() < end:
        try:
            if ev(code):
                return
            last = None
        except RuntimeError as e:
            last = e  # Cinnamon or the desklet not there yet
        time.sleep(0.5)
    raise RuntimeError(f"waited {seconds} s for: {code}" + (f" ({last})" if last else ""))


def xdotool(*args):
    subprocess.run(["xdotool", *args], check=True)
    time.sleep(0.4)


def click(actor):
    x, y, w, h = ev(f"const a = {actor}; return [...a.get_transformed_position(), ...a.get_transformed_size()]")
    # As a hand would: there first, then the click (Cinnamon looks where the pointer is twice a second)
    xdotool("mousemove", "--sync", str(int(x + w / 2)), str(int(y + h / 2)))
    time.sleep(0.4)
    xdotool("click", "1")


def shot(name):
    if not SHOTS:
        return
    x, y, w, h = ev("return [...d.actor.get_transformed_position(), ...d.actor.get_transformed_size()].map(Math.round)")
    subprocess.run(["gdbus", "call", "--session", "--dest", "org.Cinnamon", "--object-path", "/org/Cinnamon",
                    "--method", "org.Cinnamon.ScreenshotArea", "false", str(x - 12), str(y - 12), str(w + 24), str(h + 24),
                    "false", f"{SHOTS}/{name}.png"], capture_output=True, timeout=20)


def change_setting(key, value):
    """As Cinnamon's settings window does: the value in the desklet's settings file."""
    data = json.loads(CONFIG.read_text())
    data[key]["value"] = value
    CONFIG.write_text(json.dumps(data))


TITLES = "return d.store.rows.filter(r => !r.placeholder).map(r => r.title)"
# Everything under an actor, itself included; and the button (or row) of a page by its name
WITHIN = "function within(a) { return [a].concat(...a.get_children().map(within)); }"


def named(text):
    text = json.dumps(text)
    return (f"({WITHIN})(d.view._sub).find(a => a.can_focus && "
            f"((a.accessible_name || '').startsWith({text}) || a.label === {text}))")


FIRST_ROW = "d.view._list.get_children().find(c => c.has_style_class_name('checkthat-row'))"


def play_logo(name):
    """A click on the logo; what it went through until it stood again"""
    click("d.view._logo.actor")
    phases, told, start = [], False, time.time()
    shots = [1.4, 2.0, 2.5, 3.1]
    while time.time() - start < 12:
        run, visible = ev("return [d.view._logo._logo.run, d.view._status.visible]")
        if not run:
            break
        phase = f"{run['kind']} {'waits' if run['answer'] < 0 else 'answered'}"
        if phase not in phases:
            phases.append(phase)
        told = told or visible
        if shots and time.time() - start > shots[0]:
            shot(f"13-logo-{name}-{shots.pop(0)}")
        time.sleep(0.05)
    return {"phases": phases, "told": told, **ev(
        "return {status: d.view._status.text, problem: d.view._logo._logo.problem, "
        "playing: d.view._logo._frames.is_playing(), name: d.view._logo.actor.accessible_name}")}


def main():
    seen = {}
    # Loaded, moved to the corner (Cinnamon loads it again there) and synced
    wait_for("return !!d && d.settings.getValue('placed') && !!d.store.lastSync", 90)
    time.sleep(1.5)
    seen["corner"] = ev("const [w] = d.actor.get_transformed_size(); "
                        "return [Math.round(d.actor.x + w), Math.round(d.actor.y), global.stage.width]")
    seen["rows"] = ev(TITLES)
    seen["groups"] = ev("return d.store.rows.map(r => r.group)")
    seen["tab"] = ev("return d.view._tabs.tasks.label")
    seen["dark"] = ev("return d._card.has_style_class_name('checkthat-dark')")
    seen["czechSettings"] = (FOLDER / "settings-override.json").exists()
    shot("1-list")

    # Typing: a click into the field takes the keyboard, Enter adds, Esc gives it back
    click("d.view._taskAdd.entry")
    seen["grabbed"] = ev("return d._modal")
    xdotool("type", "--delay", "40", "From Cinnamon")
    xdotool("key", "Return")
    wait_for("return d.store.outbox.length === 0 && d.store.rows.some(r => r.title === 'From Cinnamon')", 20)
    seen["afterAdd"] = ev(TITLES)
    xdotool("key", "Escape")
    seen["escReleases"] = not ev("return d._modal")

    # Ticking the first task's box
    seen["ticked"] = ev("return d.store.rows.find(r => !r.placeholder && !r.stripe).title")
    click(f"{FIRST_ROW}.child.get_children()[0]")
    time.sleep(1.5)
    seen["whileWaiting"] = ev(TITLES)
    shot("2-ticked")
    xdotool("mousemove", "--sync", "200", "400")
    time.sleep(7)
    seen["afterTick"] = ev(TITLES)

    # A row opens its page (with the keyboard); Esc goes back, Esc again gives the keyboard back
    click(FIRST_ROW)
    time.sleep(0.6)
    seen["rowOpens"] = ev("return !!d.view._sub && d._modal")
    shot("3-task")
    xdotool("key", "Escape")
    time.sleep(0.5)
    seen["escBack"] = ev("return !d.view._sub && d._modal")
    xdotool("key", "Escape")
    seen["escReleases2"] = not ev("return d._modal")

    # A click outside the card gives the keyboard back
    click("d.view._taskAdd.entry")
    xdotool("mousemove", "--sync", "200", "400")
    time.sleep(0.4)
    xdotool("click", "1")
    seen["outsideReleases"] = not ev("return d._modal")

    # The form of a new task with what was typed: an end, then the repeat; Esc goes back to the form
    ev("d.view._taskAdd.entry.text = 'Rehearsal zítra 18:00'; return true")
    seen["recognized"] = ev("return d.view._recognized.text")
    click("d.view._taskAdd.calendar")
    time.sleep(0.8)
    click(named("Konec"))
    time.sleep(0.3)
    shot("4-form")
    click(named("Opakování"))
    time.sleep(0.8)
    click(named("Týdně"))
    time.sleep(0.3)
    shot("4-repeat")
    seen["repeatWhole"] = ev("const {body, scroll} = d.view._sheets.top.shown; return body.height > 300 && body.height <= scroll.height + 1")
    xdotool("key", "Escape")
    time.sleep(0.5)
    seen["escFromRepeat"] = ev(f"return !!({named('Opakování: Nikdy')})")
    click(named("Opakování"))
    time.sleep(0.8)
    click(named("Týdně"))
    click(named("OK"))
    time.sleep(0.8)
    click(named("Uložit"))
    wait_for("return d.store.outbox.length === 0 && d.store.rows.some(r => r.title === 'Rehearsal')", 20)

    # Deleted, and taken back
    ev("d.store.deleteItem(d.store.rows.find(r => r.title === 'Buy a present').taskId); return true")
    time.sleep(0.5)
    seen["undo"] = ev("return d.view._undo.visible && d.view._undo.checkthatText.text")
    shot("6-undo")
    click("d.view._undo.checkthatButton")
    time.sleep(0.8)
    seen["afterUndo"] = ev(TITLES)
    event = ev("return d.store.rows.find(r => r.stripe)?.taskId ?? null")
    if event:
        ev(f"d.view._openEvent({json.dumps(event)}); return true")
        time.sleep(0.8)
        shot("5-event")
        ev("d.view.back(); return true")
        time.sleep(0.5)  # (the page slides away over the gear)
    # The logo: a click syncs, winds up, bangs and shows the tick; without a server it ends
    # crossed out, and only then the status tells why
    seen["logoName"] = ev("return d.view._logo.actor.accessible_name")
    animations = ev("const was = imports.ui.main.animations_enabled; imports.ui.main.animations_enabled = true; return was")
    # Only the taps sync meanwhile: the sync of every minute would move the logo too, and a tap is ignored while it moves
    ev("const s = d.store, sync = s.refresh; s.refresh = () => { if (d.view._logo._logo.run) sync.call(s); }; return true")
    seen["logoGood"] = play_logo("good")
    url = ev("const url = d.store.serverUrl; d.store.serverUrl = 'http://127.0.0.1:9'; return url")
    seen["logoOffline"] = play_logo("offline")
    shot("13-logo-offline")
    ev(f"d.store.serverUrl = {json.dumps(url)}; imports.ui.main.animations_enabled = false; return true")
    seen["logoStill"] = play_logo("still")
    ev("delete d.store.refresh; return true")
    ev(f"imports.ui.main.animations_enabled = {json.dumps(animations)}; return true")
    # The names of the pages whole in the languages where they are the longest
    seen["cutTabs"] = []
    for lang in ("de", "el", "fi", "cs"):
        ev(f"d.store.setLang('{lang}'); return true")
        time.sleep(0.6)
        seen["cutTabs"] += [f"{lang} {name}" for name in ev(
            "return Object.values(d.view._tabs).filter(tab => { const text = tab.get_children()[0]; "
            "return text.get_preferred_width(-1)[1] > text.width + 1; }).map(tab => tab.label)")]
        shot(f"14-tabs-{lang}")
    click("d.view._gear")
    time.sleep(0.8)
    seen["settings"] = ev(f"return ({WITHIN})(d.view._sub).filter(a => a.has_style_class_name && a.has_style_class_name('checkthat-small')).map(a => a.text)")
    shot("6-settings")
    # Visibility: picked at once, kept in the settings, Esc back to the settings
    click(named("Viditelnost"))
    time.sleep(0.8)
    click(named("Úkoly: Všechny"))
    time.sleep(0.3)
    shot("12-visibility")
    click(named("Dnes a zítra"))
    time.sleep(0.4)
    seen["taskRange"] = ev(f"return [d.settings.getValue('task-range'), d.store.ranges.tasks, !!({named('Úkoly: Dnes a zítra')})]")
    ev("d.view.settings.set_string('task-range', 'all'); d.view._readRanges(); return true")
    xdotool("key", "Escape")
    time.sleep(0.8)
    seen["escToSettings"] = ev(f"return !!({named('Viditelnost')})")
    ev("d.view.back(); return true")

    # The calendar: a day, what is typed in it belongs to it, a tick taken off, Esc back to the month
    ev("d.view.settings.set_string('view', 'calendar'); return true")
    time.sleep(0.8)
    shot("9-month")
    # The weeks: notches add up, the title goes back to today
    TOP = "d.view._month.at - 53"
    IN_VIEW = ("(d.view._month._rows.filter(row => row.actor.visible)"
               ".sort((a, b) => a.actor.translation_y - b.actor.translation_y)[%d].cells[%d])")
    RESTS = "!d.view._month.moving && Number.isInteger(d.view._month.at)"
    height = ev("return d.view.actor.height")
    weeks = {"opens": ev(f"return {TOP}")}
    x, y, w, h = ev("const a = d.view._month.area; return [...a.get_transformed_position(), ...a.get_transformed_size()]")
    xdotool("mousemove", "--sync", str(int(x + w / 2)), str(int(y + h / 4)))
    time.sleep(0.6)
    xdotool("click", "--repeat", "3", "--delay", "40", "5")
    time.sleep(1.5)
    weeks["wheel"] = ev(f"return [{TOP}, {RESTS}]")
    weeks["shown"] = ev("return d.view._month._rows.filter(row => row.actor.visible).length")
    weeks["sameHeight"] = ev("return d.view.actor.height") == height
    shot("9-month-later")
    click("d.view._month.title")
    time.sleep(1.5)
    weeks["title"] = ev(f"return [{TOP}, {RESTS}]")
    seen["weeks"] = weeks
    click("d.view._month.dayAt(d.view._month.cursor)")
    time.sleep(0.8)
    seen["dayHint"] = ev("return d.view.dayAdd.entry.hint_text")
    ev("d.view.dayAdd.entry.text = 'Do dne 9:00'; d.view.dayAdd.entry.clutter_text.emit('activate'); return true")
    time.sleep(0.8)
    DAY = "d.store.dayRows(d.view._day).map(r => r.title + ' ' + r.date)"
    seen["day"] = ev(f"return {DAY}")
    click(named("Označit jako hotové: Do dne"))
    time.sleep(1)
    seen["dayTicked"] = ev(f"return {DAY}")
    shot("9-day")
    click(named("Vrátit zpět: Do dne"))
    time.sleep(1)
    seen["dayReopened"] = ev(f"return {DAY}")
    xdotool("key", "Escape")
    time.sleep(0.6)
    seen["monthAfterEsc"] = ev("return !d.view._sub && d.view._month.area.has_key_focus()")
    # An open day leaves the weeks in reach: another day comes into the panel with what is typed, the same one closes it;
    # one under the panel comes up, a pull at the heading closes it
    click("d.view._month.dayAt(d.view._month.cursor)")
    time.sleep(0.8)
    ev("d.view.dayAdd.entry.text = 'Rozepsaný'; return true")
    later = ev(f"return {IN_VIEW % (1, 2)}.day")
    day = f"d.view._month.dayAt('{later}')"
    click(day)
    time.sleep(0.8)
    open_day = ev(f"return {{other: d.view._day === '{later}', text: d.view.dayAdd.entry.get_text(), one: d.view._sheets._sheets.length}}")
    shot("9-day-other")
    click(day)
    time.sleep(0.8)
    open_day["sameCloses"] = ev("return !d.view._sub && d.view._day === '' && d.view._month.openDay === ''")
    last = ev(f"return {IN_VIEW % (4, 0)}.day")
    click(f"d.view._month.dayAt('{last}')")
    time.sleep(1.5)
    open_day["comesUp"] = ev(f"return {IN_VIEW % (0, 0)}.day") == last
    x, y, w, h = ev("const a = d.view._sheets.top.shown.head; return [...a.get_transformed_position(), ...a.get_transformed_size()]")
    xdotool("mousemove", "--sync", str(int(x + w / 3)), str(int(y + h / 2)))
    xdotool("mousedown", "1")
    for by in (30, 60, 100):
        xdotool("mousemove", "--sync", str(int(x + w / 3)), str(int(y + h / 2 + by)))
    xdotool("mouseup", "1")
    time.sleep(0.8)
    open_day["pulled"] = ev("return !d.view._sub && d.view._day === ''")
    click("d.view._tabs.calendar")
    time.sleep(1.5)
    open_day["tab"] = ev(f"return {TOP}")
    seen["openDay"] = open_day
    ev("d.view._month.focus(); return true")
    xdotool("key", "Page_Down")
    time.sleep(1.5)
    seen["nextMonth"] = ev("return [d.view._month.year, d.view._month.month]")
    ev("d.store.deleteItem(Object.values(d.store.cache.items).find(i => i.title === 'Do dne').id); return true")

    # The background calendars: one added from a file, put first with the keyboard and with the mouse
    portal = (Path(__file__).parent.parent / "gnome-shell/probe@checkthat-tests/portal.js").read_text().replace("export ", "")
    portal = "\n".join(line for line in portal.splitlines() if not line.startswith("//"))
    ev(f"{portal}\nfakePortal(imports.gi.GLib, imports.gi.Gio, {json.dumps(os.environ['CHECKTHAT_ICS'])}); return true")
    ROWS = f"({WITHIN})(d.view._sub).filter(a => a.checkthatKey)"
    NAMES = f"return {ROWS}.map(a => a.accessible_name.split(',')[0])"
    click("d.view._month.calendars")
    time.sleep(0.8)
    seen["calendars"] = ev(NAMES)
    click(named("Přidat kalendář"))
    time.sleep(0.8)
    shot("11-address")
    click(named("Ze souboru"))
    click(named("Vybrat soubor .ics"))
    time.sleep(1.5)
    seen["fileNamed"] = ev(f"return !!({named('zkousky.ics')})")
    shot("11-file")
    click(named("Přidat"))
    time.sleep(1.5)
    seen["calendarsAdded"] = ev(NAMES)
    shot("11-calendars")
    ev(f"{ROWS}[1].checkthatHandle.grab_key_focus(); return true")
    time.sleep(0.3)
    xdotool("key", "Up")
    time.sleep(1)
    seen["calendarsByKey"] = ev(NAMES)
    x, y, w, h = ev(f"const a = {ROWS}[1].checkthatHandle; return [...a.get_transformed_position(), ...a.get_transformed_size()]")
    xdotool("mousemove", "--sync", str(int(x + w / 2)), str(int(y + h / 2)))
    xdotool("mousedown", "1")
    for step in range(1, 6):
        xdotool("mousemove", "--sync", str(int(x + w / 2)), str(int(y + h / 2 - 9 * step)))
    xdotool("mouseup", "1")
    time.sleep(1)
    seen["calendarsByMouse"] = ev(NAMES)
    click(f"{ROWS}[1].checkthatSwitch")
    time.sleep(1)
    seen["calendarsShown"] = ev("return Object.values(d.store.cache.calendars).map(c => `${c.name} ${!c.hidden}`).sort()")
    xdotool("key", "Escape")
    time.sleep(0.6)
    seen["escToMonth"] = ev("return !d.view._sub")

    ev("d.view.settings.set_string('view', 'countdowns'); return true")
    time.sleep(0.5)
    seen["countdowns"] = ev("return d.store.countdownList.map(c => `${c.name} ${c.days}`)")
    shot("7-countdowns")
    ev("d.view._openCountdown('', 'Nový odpočet'); return true")
    time.sleep(0.8)
    shot("8-countdown")
    ev("d.view.back(); d.view.settings.set_string('view', 'tasks'); return true")

    # The add shortcut: the desklets above the windows with the cursor in the add field;
    # Enter adds and puts them back, and so does Esc
    LOWERED = "return !d._summoned && !d._modal && !imports.ui.main.deskletContainer.isModal"
    seen["shortcutTaken"] = ev("return d.settings.getValue('shortcut-taken')")
    ev("d._release(); return true")  # (while the card has the keyboard, Cinnamon's shortcuts wait)
    xdotool("key", "super+ctrl+t")
    try:
        wait_for("return d._summoned && d._modal", 10)
    except RuntimeError:
        state = ev("const f = global.stage.get_key_focus(); return {summoned: !!d._summoned, modal: d._modal, "
                   "raised: imports.ui.main.deskletContainer.isModal, taken: d.settings.getValue('shortcut-taken'), "
                   "binding: d.settings.getValue('add-shortcut'), focus: f ? f.toString() : null, "
                   "bound: [...imports.ui.main.keybindingManager.bindings.values()].map(b => b.name + ' ' + b.bindings)"
                   ".filter(s => s.includes('checkthat') || s.includes('Super'))}")
        raise RuntimeError(f"the shortcut: {json.dumps(state)}")
    seen["shortcutRaises"] = ev("return imports.ui.main.deskletContainer.isModal")
    seen["shortcutFocus"] = ev("return global.stage.get_key_focus() === d.view._taskAdd.entry.clutter_text")
    shot("10-shortcut")
    xdotool("type", "--delay", "40", "From the shortcut")
    xdotool("key", "Return")
    wait_for("return d.store.rows.some(r => r.title === 'From the shortcut')", 20)
    seen["shortcutLowersAfterAdd"] = ev(LOWERED)
    xdotool("key", "super+ctrl+t")
    wait_for("return d._summoned && d._modal", 10)
    xdotool("key", "Escape")
    seen["shortcutLowersOnEsc"] = ev(LOWERED)
    # One Cinnamon uses itself (Alt+F4 closes windows): the settings say so
    change_setting("add-shortcut", "<Alt>F4::")
    wait_for("return d.settings.getValue('shortcut-taken') === true", 10)
    seen["takenLabel"] = json.loads((FOLDER / "settings-override.json").read_text())["shortcut-taken-label"]["description"]
    change_setting("add-shortcut", "<Super><Control>t::")
    wait_for("return d.settings.getValue('shortcut-taken') === false", 10)

    # Settings as the settings window changes them
    change_setting("language", "en")
    wait_for("return d.view._tabs.tasks.label === 'Agenda'", 10)
    seen["english"] = ev("return d.view._tabs.tasks.label")
    seen["englishHint"] = ev("return d.view._taskAdd.entry.clutter_text.text")
    time.sleep(0.5)
    seen["pill"] = ev("return Math.abs(d.view._pill.get_transformed_position()[0] - d.view._tabs[d.view.page].get_transformed_position()[0]) < 1")
    seen["englishSettings"] = not (FOLDER / "settings-override.json").exists()
    change_setting("opacity", 50)
    wait_for("return String(d._card.style).includes('0.5)')", 10)
    change_setting("opacity", 90)

    # A light theme: a light card
    subprocess.run(["gsettings", "set", "org.cinnamon.theme", "name", "Mint-Y-Aqua"], check=True)
    time.sleep(1)  # Cinnamon loads the desklet again
    wait_for("return d._card.has_style_class_name('checkthat-light') && !!d.store.lastSync", 20)
    seen["light"] = True
    time.sleep(0.5)
    shot("9-light")

    print("PROBE RESULT " + json.dumps(seen, ensure_ascii=False), flush=True)


def showcase(size):
    """The picture for the README (showcase.py): the card alone, twice the size"""
    wait_for("return !!d && d.settings.getValue('placed') && !!d.store.lastSync", 90)
    subprocess.run(["gsettings", "set", "org.cinnamon.theme", "name", "Mint-Y-Dark-Orange"], check=True)
    time.sleep(2)  # Cinnamon loads the desklet again
    change_setting("language", "en")
    change_setting("opacity", 100)
    # (what a display with 200 % sets: letters by this, everything else by the scale factor below)
    subprocess.run(["gsettings", "set", "org.cinnamon.desktop.interface", "text-scaling-factor", "2.0"], check=True)
    wait_for("return !!d && !!d.store.lastSync && d.view._tabs.tasks.label === 'Agenda'", 30)
    ev("const St = imports.gi.St; St.ThemeContext.get_for_stage(global.stage).scale_factor = 2; d.actor.set_position(200, 60); "
       f"d.view.actor.style = 'width: {size['width'] - 20}px; min-height: {size['height'] - 20}px;'; return true")
    xdotool("mousemove", "--sync", "20", "1300")
    time.sleep(2)
    about = ev("const St = imports.gi.St; const c = d._card; return {radius: c.get_theme_node().get_border_radius(St.Corner.TOPLEFT), "
               "area: [...c.get_transformed_position(), ...c.get_transformed_size()].map(Math.round), "
               "list: [d.view._list.height, d.view._tasks.list.scroll.height]}")
    subprocess.run(["gdbus", "call", "--session", "--dest", "org.Cinnamon", "--object-path", "/org/Cinnamon", "--method",
                    "org.Cinnamon.ScreenshotArea", "false", *map(str, about["area"]), "false", f"{SHOTS}/cinnamon.png"], check=True, timeout=20)
    time.sleep(1)
    Path(SHOTS, "cinnamon.json").write_text(json.dumps(about))
    print("PROBE RESULT " + json.dumps(about), flush=True)


if __name__ == "__main__":
    try:
        wanted = os.environ.get("CHECKTHAT_SHOWCASE")
        showcase(json.loads(wanted)) if wanted else main()
    except Exception as e:  # noqa: BLE001 – everything goes to the test as one line
        print(f"PROBE ERROR {e!r}".replace("\n", " | "), flush=True)
        sys.exit(1)
