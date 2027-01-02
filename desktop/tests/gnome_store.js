// Runs the GNOME extension's Store (gnome/store.js) under plain gjs, for test_gnome.py:
//
//   gjs -m gnome_store.js <extension folder> <scenario>
//
// with CHECKTHAT_URL, CHECKTHAT_TOKEN and CHECKTHAT_DATA in the environment. Prints
// what the store shows afterwards as one line of JSON.
import GLib from 'gi://GLib';
import System from 'system';

const [folder, scenario] = ARGV;
const loop = new GLib.MainLoop(null, false);
let store, Logic;
const idle = () => new Promise(resolve => store.whenIdle(resolve));
const pause = ms => new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
    resolve();
    return GLib.SOURCE_REMOVE;
}));

function report(extra = {}) {
    print(JSON.stringify(Object.assign({
        rows: store.rows, countdowns: store.countdownList, counts: store.counts, dueCount: store.dueCount,
        outbox: store.outbox.length + store.countdownOutbox.length, offline: store.offline, error: store.error,
        status: store.statusText, lastSync: store.lastSync,
    }, extra)));
}

async function run() {
    // (imported here: a dynamic import needs the main loop running)
    const {Store} = await import(`file://${folder}/store.js`);
    Logic = await import(`file://${folder}/logic.js`);
    store = new Store({dataDir: GLib.getenv('CHECKTHAT_DATA'), lang: 'cs', zone: 'Europe/Prague'});
    let changes = 0;
    store.connect(() => changes++);
    store.configure(GLib.getenv('CHECKTHAT_URL'), GLib.getenv('CHECKTHAT_TOKEN'));
    await idle();
    if (scenario === 'basic') {
        // On the server already: "Na serveru" (made by the test), to tick off
        const there = Object.values(store.cache.items).find(item => item.title === 'Na serveru');
        store.add(Logic.buildFields('Z GNOME', Logic.isoDay(new Date()), 14 * 60, '15', 'Europe/Prague'));
        store.addCountdown({name: 'Babička', day: '1950-03-05', birthday: true, yearKnown: true, reminders: true});
        if (there)
            store.complete(there.id);
        await pause(500);
        await idle();
        report({changes, ticked: there ? there.id : null});
    } else if (scenario === 'edit') {
        const item = Object.values(store.cache.items).find(i => i.title === 'Na serveru');
        const form = Logic.itemForm(item);
        form.title = 'Přejmenováno';
        form.notes = 'popisek';
        store.editItem(item.id, form);
        const cd = Object.values(store.cache.countdowns).find(c => c.name === 'Svatba');
        store.deleteCountdown(cd.id);
        store.toggleGroup('nodate');
        await idle();
        report({folded: store.collapsed});
    } else if (scenario === 'calendars') {
        const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//t//EN\r\nBEGIN:VEVENT\r\nUID:q\r\nDTSTART;VALUE=DATE:${
            Logic.isoDay(new Date()).replace(/-/g, '')}\r\nSUMMARY:Zápočet\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
        const names = () => Logic.calendarRows(store.cache.calendars, new Date(), 'cs').map(r => `${r.name} ${r.shown}`);
        const ask = call => new Promise(resolve => call(problem => resolve(problem && Logic.calendarProblem(problem, 'cs').field)));
        const form = {...Logic.calendarForm({}, ''), fromFile: true, fileName: 'zkoušky & co.ics'};
        const seen = [await ask(done => store.addCalendar({...form, name: 'První'}, ics, done))];
        seen.push(await ask(done => store.addCalendar({...form, name: 'První', color: Logic.freeColor(store.cache.calendars)}, ics.replace('UID:q', 'UID:r'), done)));
        seen.push(await ask(done => store.addCalendar({...form, color: Logic.freeColor(store.cache.calendars)}, ics.replace('UID:q', 'UID:r'), done)));
        seen.push(await ask(done => store.addCalendar({...form, name: 'X'}, 'nesmysl', done)));
        await idle();
        const added = names();
        const ids = Logic.managedCalendars(store.cache.calendars).map(c => c.id);
        seen.push(await ask(done => store.orderCalendars([ids[1], ids[0]], done)));
        seen.push(await ask(done => store.setCalendarShown(ids[0], false, done)));
        await idle();
        const changed = names();
        seen.push(await ask(done => store.deleteCalendar(ids[1], done)));
        await idle();
        report({seen, added, changed, left: names(), titles: store.rows.map(r => r.title)});
    } else if (scenario === 'undo') {
        const find = title => Object.values(store.cache.items).find(i => i.title === title);
        const [ticked, deleted] = [find('Na serveru'), find('Druhá')];
        const texts = [];
        store.onUndo = () => texts.push(store.undo?.text ?? '');
        const rows = () => store.rows.map(r => `${r.title} ${r.done}`).sort();
        store.complete(ticked.id);
        await idle();
        const waiting = rows();
        store.untick(ticked.id, ticked.id);
        await idle();
        const back = rows();
        store.deleteItem(deleted.id);
        await idle();
        store.takeBack();
        await idle();
        store.complete(deleted.id);
        store.dropTicks();
        const left = store.rows.map(r => r.title);
        store.untick(deleted.id, deleted.id);
        await idle();
        report({texts, ticked: waiting, back, left, sync: store.syncText});
    } else if (scenario === 'offline') {
        store.add(Logic.buildFields('Bez spojení', '', -1, 'none', 'Europe/Prague'));
        await idle();
        report();
    } else {
        report();
    }
    store.destroy();
    loop.quit();
}

GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
    run().catch(e => {
        printerr(`${e}\n${e.stack}`);
        System.exit(1);
    });
    return GLib.SOURCE_REMOVE;
});
loop.run();
