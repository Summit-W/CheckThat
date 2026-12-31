// CheckThat for GNOME Shell: an icon in the top bar with the number of overdue and
// today's tasks (and today's countdowns); a click opens the list (widget.js).
// The local copy and the sync are in store.js, the rules in logic.js (made from the
// Plasma widget's, see desktop/packaging/logic-variant.sh).

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import * as Logic from './logic.js';
import {Look, accentSettings, fileIcon, hbox, readAccent} from './parts.js';
import {Store} from './store.js';
import {View} from './widget.js';

const Indicator = GObject.registerClass(
class Indicator extends PanelMenu.Button {
    _init(extension) {
        super._init(0.5, 'CheckThat', false);
        this._extension = extension;
        this._settings = extension.getSettings();
        // Up to 0.18 one switch hid the background calendars
        if (!this._settings.get_boolean('show-background')) {
            this._settings.set_string('background-range', 'none');
            this._settings.set_string('calendar-range', 'none');
            this._settings.reset('show-background');
        }
        this.store = new Store({lang: this._lang()});

        const panelBox = hbox({style_class: 'panel-status-menu-box checkthat-panel'});
        panelBox.add_child(fileIcon(extension.path, 'checkthat-symbolic', 16, {style_class: 'system-status-icon'}));
        this._count = new St.Label({style_class: 'checkthat-count', y_align: Clutter.ActorAlign.CENTER, visible: false});
        panelBox.add_child(this._count);
        this.add_child(panelBox);

        this._accent = accentSettings();
        readAccent(this._accent);

        Look.still = () => !St.Settings.get().enable_animations;
        this.view = new View(this.store, this._settings, extension.path, () => extension.openPreferences());
        this.view.onDismissed = () => this.menu.close();
        // The menu holds the screen: closed while the system's window for a file is open
        this.view.onPicking = picking => picking ? this.menu.close() : this.menu.open();
        const section = new PopupMenu.PopupMenuSection();
        section.actor.add_child(this.view.actor);
        this.menu.addMenuItem(section);
        this.menu.box.add_style_class_name('checkthat-menu');

        // Before the menu's own handling (which closes it on Esc): a page goes back first
        this.menu.actor.connect('captured-event', (actor, event) => {
            if (event.type() === Clutter.EventType.KEY_PRESS && event.get_key_symbol() === Clutter.KEY_Escape &&
                this.view.escape())
                return Clutter.EVENT_STOP;
            return Clutter.EVENT_PROPAGATE;
        });
        this.menu.connect('open-state-changed', (menu, open) => {
            if (open) {
                this.store.refresh();
            } else {
                this.view.reset();
            }
        });

        this.store.connect(() => this._update());
        this._settingsIds = [
            this._settings.connect('changed::server-url', () => this._configure()),
            this._settings.connect('changed::token', () => this._configure()),
            this._settings.connect('changed::language', () => this.store.setLang(this._lang())),
        ];
        this._accentId = this._accent?.connect('changed::accent-color', () => {
            readAccent(this._accent);
            this.view.update();
        });
        this._configure();
    }

    // The keyboard shortcut: the menu with the cursor in the add field; again, it closes
    summon() {
        if (this.menu.isOpen) {
            this.menu.close();
            return;
        }
        this.menu.open();
        this._summonId = GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._summonId = 0;
            if (this.menu.isOpen)
                this.view.summon();
            return GLib.SOURCE_REMOVE;
        });
    }

    _lang() {
        return Logic.language(this._settings.get_string('language'), GLib.get_language_names()[0]);
    }

    _configure() {
        this.store.configure(this._settings.get_string('server-url'), this._settings.get_string('token'));
    }

    _update() {
        const due = this.store.dueCount;
        this._count.text = String(due);
        this._count.visible = due > 0;
        this.accessible_name = `CheckThat: ${this.store.summary}`;
        this.view.update();
    }

    destroy() {
        if (this._summonId)
            GLib.source_remove(this._summonId);
        for (const id of this._settingsIds)
            this._settings.disconnect(id);
        if (this._accentId)
            this._accent.disconnect(this._accentId);
        this.store.destroy();
        this.view.destroy();
        super.destroy();
    }
});

export default class CheckThatExtension extends Extension {
    enable() {
        this._indicator = new Indicator(this);
        Main.panel.addToStatusArea(this.uuid, this._indicator);
        // (the settings window checks whether the shortcut is taken)
        Main.wm.addKeybinding('add-shortcut', this._indicator._settings, Meta.KeyBindingFlags.NONE,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW, () => this._indicator.summon());
    }

    disable() {
        Main.wm.removeKeybinding('add-shortcut');
        this._indicator?.destroy();
        this._indicator = null;
    }
}
