// CheckThat for Cinnamon: a card on the desktop with your open tasks and countdowns
// (the agreed design, variant D). The card's content – the list, its pages, the local
// copy and the sync – is the GNOME extension's (widget.js, pages.js, parts.js,
// store.js; desktop/packaging/cinnamon-desklet.sh turns them into what Cinnamon
// loads). This file puts it on the desktop and gives it Cinnamon's settings, colours
// and keyboard.

const Clutter = imports.gi.Clutter;
const Gio = imports.gi.Gio;
const GLib = imports.gi.GLib;
const St = imports.gi.St;
const Desklet = imports.ui.desklet;
const Extension = imports.ui.extension;
const DeskletManager = imports.ui.deskletManager;
const Main = imports.ui.main;
const Settings = imports.ui.settings;

const Logic = require('./logic.js');
const {Look} = require('./parts.js');
const {Store} = require('./store.js');
const {View} = require('./widget.js');

const UUID = 'checkthat@summit-w';
const MARGIN = 16;  // px from the screen's top-right corner where the card first appears

// The colour variants of Linux Mint's themes (the last word of the theme's name:
// Mint-Y-Dark-Aqua); Mint's own green for the rest
const ACCENTS = {
    aqua: '#1f9ede', blue: '#0c75de', brown: '#b5754f', grey: '#70737a', orange: '#ff7139', pink: '#e54980',
    purple: '#8c5dd8', red: '#e82127', sand: '#c5a07c', teal: '#199ca8',
};
const GREEN = '#35a854';

// The Cinnamon theme's name → light or dark card and the accent
function themeLook(name) {
    const words = String(name || '').toLowerCase().split('-');
    const dark = name === '' || name === 'cinnamon' || words.includes('dark');
    return {dark, accent: ACCENTS[words[words.length - 1]] || GREEN};
}

// What View needs of Gio.Settings for its one key (the page shown), kept in the desklet's settings
class PageSetting {
    constructor(settings) {
        this._settings = settings;
        this._listeners = new Map();
        this._next = 1;
    }

    get_string(key) {
        return this._settings.getValue(key);
    }

    set_string(key, value) {
        this._settings.setValue(key, value);
        for (const listener of this._listeners.values())
            listener();
    }

    connect(signal, listener) {
        this._listeners.set(this._next, listener);
        return this._next++;
    }

    disconnect(id) {
        this._listeners.delete(id);
    }
}

class CheckThatDesklet extends Desklet.Desklet {
    _init(metadata, id) {
        super._init(metadata, id);
        this._dir = metadata.path;
        // The settings window's labels follow the language: they have to be in place
        // before the settings are read (settings-override.json)
        this._labels(this._savedLanguage());
        this.settings = new Settings.DeskletSettings(this, UUID, id);

        this.store = new Store({lang: this._lang(), showBackground: this.settings.getValue('show-background')});
        this.view = new View(this.store, new PageSetting(this.settings), this._dir, () => this.configureDesklet());
        this._card = new St.Bin({child: this.view.actor});
        this.setContent(this._card);

        this._theme = new Gio.Settings({schema_id: 'org.cinnamon.theme'});
        // After a change of theme the card's text keeps its old colour (Cinnamon puts
        // this desklet's stylesheet into the new theme only after restyling everything):
        // Cinnamon loads the desklet again, as after an update
        this._themeId = Main.themeManager.connect('theme-set', () => {
            GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
                Extension.reloadExtension(UUID, Extension.Type.DESKLET);
                return GLib.SOURCE_REMOVE;
            });
        });
        this._look();

        this.store.connect(() => this.view.update());
        this._settingIds = [
            this.settings.connect('changed::server-url', () => this._configure()),
            this.settings.connect('changed::token', () => this._configure()),
            this.settings.connect('changed::language', () => {
                this.store.setLang(this._lang());
                this._labels(this.settings.getValue('language'));
            }),
            this.settings.connect('changed::show-background', () =>
                this.store.setShowBackground(this.settings.getValue('show-background'))),
            this.settings.connect('changed::opacity', () => this._look()),
        ];
        this._keyboard();
        this._configure();
    }

    _lang() {
        return Logic.language(this.settings.getValue('language'), GLib.get_language_names()[0]);
    }

    _configure() {
        this.store.configure(this.settings.getValue('server-url').trim(), this.settings.getValue('token').trim());
    }

    // ── look: the Cinnamon theme's light or dark and its colour ─────────

    _look() {
        const look = themeLook(this._theme.get_string('name'));
        Look.accent = look.accent;
        const alpha = Math.min(100, Math.max(20, this.settings.getValue('opacity'))) / 100;
        this._card.style_class = `checkthat-card ${look.dark ? 'checkthat-dark' : 'checkthat-light'}`;
        this._card.style = `background-color: ${look.dark ? `rgba(36, 36, 36, ${alpha})` : `rgba(250, 250, 250, ${alpha})`};`;
        this.view.update();
    }

    // ── the settings window's language ─────────────────────────────

    // The language saved in this desklet's settings file, before the settings are read
    // (one desklet at most, so Cinnamon names the file after the uuid)
    _savedLanguage() {
        try {
            const path = GLib.build_filenamev([GLib.get_user_config_dir(), 'cinnamon', 'spices', UUID, `${UUID}.json`]);
            const [, bytes] = GLib.file_get_contents(path);
            return JSON.parse(new TextDecoder().decode(bytes)).language?.value ?? '';
        } catch (e) {
            return '';
        }
    }

    // The settings window in the widget's language: settings-schema.json is in English,
    // settings-override.json carries the labels of any other language. A change shows
    // the next time Cinnamon reads the settings (the next login).
    _labels(setting) {
        const lang = Logic.language(setting, GLib.get_language_names()[0]);
        const override = Gio.File.new_for_path(`${this._dir}/settings-override.json`);
        try {
            if (lang === 'en') {
                if (override.query_exists(null))
                    override.delete(null);
                return;
            }
            const text = key => Logic.t(lang, key);
            const label = (description, tooltip) =>
                Object.assign({'override-props': true, description}, tooltip ? {tooltip} : {});
            const options = {[text('language_system')]: ''};
            for (const [code, name] of Logic.LANGUAGES)
                options[name] = code;
            const labels = {
                'head-server': label(text('server')),
                'server-url': label(text('server_url'), text('server_url_tooltip')),
                'token': label(text('token'), text('token_help')),
                'head-look': label(text('look')),
                'language': Object.assign(label(text('language')), {options}),
                'opacity': label(text('opacity')),
                'show-background': label(text('background'), text('background_help')),
            };
            override.replace_contents(new TextEncoder().encode(JSON.stringify(labels, null, 4)), null, false,
                Gio.FileCreateFlags.REPLACE_DESTINATION, null);
        } catch (e) {
            global.logWarning(`CheckThat: ${e.message}`);
        }
    }

    // ── the keyboard ──────────────────────────────────────────────

    // The desktop gets no keys of its own: while a field or a page of the card has the
    // focus, the card takes the keyboard (like a menu); a click outside it or Esc on
    // the list gives it back
    _keyboard() {
        this._modal = false;
        this._focusId = global.stage.connect('notify::key-focus', () => {
            const focus = global.stage.get_key_focus();
            if (!this._releasing && focus && focus !== this.actor && this.actor.contains(focus))
                this._grab(focus);
        });
    }

    _grab(focus) {
        if (this._modal || !Main.pushModal(this.actor))
            return;
        this._modal = true;
        focus.grab_key_focus();  // pushModal moves the focus to the card itself
        // Esc wherever the focus is (after a page closes, nowhere), clicks outside the card
        this._outsideId = global.stage.connect('captured-event', (actor, event) => {
            const type = event.type();
            if (type === Clutter.EventType.KEY_PRESS && event.get_key_symbol() === Clutter.KEY_Escape) {
                if (!this.view.escape())
                    this._release();
                return Clutter.EVENT_STOP;
            }
            if (type === Clutter.EventType.BUTTON_PRESS && !this.actor.contains(event.get_source()))
                this._release();
            return Clutter.EVENT_PROPAGATE;
        });
    }

    _release() {
        if (!this._modal)
            return;
        this._modal = false;
        global.stage.disconnect(this._outsideId);
        this._releasing = true;
        Main.popModal(this.actor);
        global.stage.set_key_focus(null);
        this._releasing = false;
    }

    // ── on the desktop ──────────────────────────────────────────

    on_desklet_added_to_desktop() {
        // Cinnamon lets the mouse through to desklets only from its next change between
        // a window and the desktop: one that comes later (installed, moved to the corner,
        // a new version) would miss the clicks until then
        if (DeskletManager.mouseTrackEnabled)
            this._trackMouse();
        // The first time, the card goes to the top-right corner of the main screen
        if (this.settings.getValue('placed'))
            return;
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._placeInCorner();
            return GLib.SOURCE_REMOVE;
        });
    }

    _placeInCorner() {
        const index = Main.layoutManager.primaryIndex;
        let area = Main.layoutManager.primaryMonitor;
        try {
            area = global.workspace_manager.get_active_workspace().get_work_area_for_monitor(index);
        } catch (e) {
            // the whole monitor then
        }
        const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        const x = Math.round(area.x + area.width - this.actor.width - MARGIN * scale);
        const y = Math.round(area.y + MARGIN * scale);
        this.settings.setValue('placed', true);
        // Cinnamon keeps the position in the list of desklets (and loads the desklet again)
        const enabled = global.settings.get_strv('enabled-desklets').map(definition => {
            const [uuid, id] = definition.split(':');
            return uuid === UUID && id === String(this.instance_id) ? `${uuid}:${id}:${x}:${y}` : definition;
        });
        global.settings.set_strv('enabled-desklets', enabled);
    }

    on_desklet_removed() {
        this._release();
        global.stage.disconnect(this._focusId);
        Main.themeManager.disconnect(this._themeId);
        for (const id of this._settingIds)
            this.settings.disconnect(id);
        this.settings.finalize();
        this.store.destroy();
        this.view.destroy();
    }
}

function main(metadata, id) {
    return new CheckThatDesklet(metadata, id);
}
