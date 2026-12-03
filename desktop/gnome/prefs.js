// The extension's settings window (Extensions app → CheckThat, or ⋯ → Configure…):
// server address, token, language and background calendars, kept in GSettings.

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import * as Logic from './logic.js';

// What only this window says (everything else comes from logic.js)
const TEXTS = {
    cs: {
        server: 'Server', server_url: 'Adresa serveru', token: 'Token zařízení',
        token_help: 'Token vytvoříš na serveru: checkthat token create <název zařízení>',
        language: 'Jazyk', system: 'Podle systému', background: 'Podkladové kalendáře',
        background_help: 'Události podkladových kalendářů mezi úkoly (dnes a příštích 7 dní)',
        show: 'Zobrazovat', look: 'Vzhled',
    },
    en: {
        server: 'Server', server_url: 'Server address', token: 'Device token',
        token_help: 'Create one on the server: checkthat token create <device name>',
        language: 'Language', system: 'System language', background: 'Background calendars',
        background_help: 'Events of background calendars between the tasks (today and the next 7 days)',
        show: 'Show', look: 'Look',
    },
};

export default class CheckThatPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const lang = Logic.language(settings.get_string('language'), GLib.get_language_names()[0]);
        const text = key => TEXTS[lang][key];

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
        const languages = ['', 'cs', 'en'];
        const language = new Adw.ComboRow({
            title: text('language'),
            model: Gtk.StringList.new([text('system'), 'Čeština', 'English']),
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
