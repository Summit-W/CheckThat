// The extension's settings window (Extensions app → CheckThat, or ⋯ → Configure…):
// server address, token, language and background calendars, kept in GSettings.

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import * as Logic from './logic.js';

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

        window.set_default_size(560, 520);
    }
}
