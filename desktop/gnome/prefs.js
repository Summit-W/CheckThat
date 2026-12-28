// The extension's settings window (Extensions app → CheckThat, or ⋯ → Configure…):
// server address, token, language, background calendars and the add shortcut, kept in GSettings.

import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import * as Logic from './logic.js';

// Where GNOME keeps its own shortcuts; one of them on the same keys makes ours taken
const SYSTEM_SHORTCUTS = ['org.gnome.desktop.wm.keybindings', 'org.gnome.shell.keybindings', 'org.gnome.mutter.keybindings',
    'org.gnome.mutter.wayland.keybindings', 'org.gnome.settings-daemon.plugins.media-keys'];

function sameKeys(a, b) {
    const [okA, keyA, modsA] = Gtk.accelerator_parse(a);
    const [okB, keyB, modsB] = Gtk.accelerator_parse(b);
    return okA && okB && keyA !== 0 && Gdk.keyval_to_lower(keyA) === Gdk.keyval_to_lower(keyB) && modsA === modsB;
}

function taken(accel) {
    const source = Gio.SettingsSchemaSource.get_default();
    for (const id of SYSTEM_SHORTCUTS) {
        const schema = source.lookup(id, true);
        if (!schema)
            continue;
        const settings = new Gio.Settings({settings_schema: schema});
        for (const name of schema.list_keys()) {
            const value = settings.get_value(name);
            const type = value.get_type_string();
            const list = type === 'as' ? value.deep_unpack() : type === 's' ? [value.deep_unpack()] : [];
            if (list.some(other => sameKeys(other, accel)))
                return true;
        }
    }
    return false;
}

export default class CheckThatPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const lang = Logic.language(settings.get_string('language'), GLib.get_language_names()[0]);
        const text = key => Logic.t(lang, key);

        const page = new Adw.PreferencesPage({title: 'CheckThat', icon_name: 'emblem-system-symbolic'});
        window.add(page);

        const server = new Adw.PreferencesGroup({title: text('server'), description: text('token_help')});
        page.add(server);
        const url = new Adw.EntryRow({title: text('server_url')});
        url.text = settings.get_string('server-url');
        url.connect('changed', () => settings.set_string('server-url', url.text.trim()));
        server.add(url);
        server.add(new Adw.ActionRow({title: text('security_title'), subtitle: text('security_text'), subtitle_lines: 0}));
        const token = new Adw.PasswordEntryRow({title: text('token')});
        token.text = settings.get_string('token');
        token.connect('changed', () => settings.set_string('token', token.text.trim()));
        server.add(token);

        const look = new Adw.PreferencesGroup({title: text('look')});
        page.add(look);
        // "" (the system's), then every language under its own name
        const languages = [''].concat(Logic.LANGUAGES.map(([code]) => code));
        const language = new Adw.ComboRow({
            title: text('language'),
            model: Gtk.StringList.new([text('language_system')].concat(Logic.LANGUAGES.map(([, name]) => name))),
            selected: Math.max(0, languages.indexOf(settings.get_string('language'))),
        });
        language.connect('notify::selected', () => settings.set_string('language', languages[language.selected] ?? ''));
        look.add(language);

        const background = new Adw.SwitchRow({title: text('background'), subtitle: text('background_help')});
        settings.bind('show-background', background, 'active', Gio.SettingsBindFlags.DEFAULT);
        look.add(background);

        // The add shortcut: a click on the row, then the keys (Esc cancels)
        const keys = new Adw.PreferencesGroup();
        page.add(keys);
        const shortcut = new Adw.ActionRow({title: text('shortcut'), activatable: true});
        const label = new Gtk.ShortcutLabel({accelerator: settings.get_strv('add-shortcut')[0] ?? '', valign: Gtk.Align.CENTER});
        shortcut.add_suffix(label);
        keys.add(shortcut);
        let listening = false;
        shortcut.connect('activated', () => {
            listening = true;
            shortcut.subtitle = text('shortcut_press');
        });
        const keyboard = new Gtk.EventControllerKey();
        keyboard.connect('key-pressed', (controller, keyval, keycode, state) => {
            if (!listening)
                return false;
            const mods = state & Gtk.accelerator_get_default_mod_mask();
            if (keyval === Gdk.KEY_Escape && !mods) {
                listening = false;
                shortcut.subtitle = '';
                return true;
            }
            if (!mods || !Gtk.accelerator_valid(keyval, mods))
                return true;  // a modifier alone, or a plain key: wait for more
            listening = false;
            const accel = Gtk.accelerator_name_with_keycode(null, keyval, keycode, mods);
            if (taken(accel)) {
                shortcut.subtitle = Logic.t(lang, 'shortcut_taken', {shortcut: Gtk.accelerator_get_label(keyval, mods)});
                return true;
            }
            settings.set_strv('add-shortcut', [accel]);
            label.accelerator = accel;
            shortcut.subtitle = '';
            return true;
        });
        window.add_controller(keyboard);

        window.set_default_size(560, 600);
    }
}
