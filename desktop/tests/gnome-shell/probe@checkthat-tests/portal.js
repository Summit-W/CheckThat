// A stand-in for the desktop portal: answers every request for a file with the given one, as
// the real one does (the reply first, then the request's Response signal). Both probes use it:
// GNOME Shell's imports it, Cinnamon's evaluates it.
export function fakePortal(GLib, Gio, path) {
    const xml = `<node><interface name="org.freedesktop.portal.FileChooser"><method name="OpenFile">
        <arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="a{sv}" direction="in"/><arg type="o" direction="out"/>
        </method></interface></node>`;
    const asked = {title: '', filters: null};
    const object = Gio.DBusExportedObject.wrapJSObject(xml, {
        OpenFileAsync([, title, options], invocation) {
            asked.title = title;
            asked.filters = options.filters.print(false);
            const sender = invocation.get_sender().slice(1).replace(/\./g, '_');
            const request = `/org/freedesktop/portal/desktop/request/${sender}/${options.handle_token.deep_unpack()}`;
            invocation.return_value(new GLib.Variant('(o)', [request]));
            GLib.timeout_add(GLib.PRIORITY_DEFAULT, 300, () => {
                const uri = Gio.File.new_for_path(path).get_uri();
                Gio.DBus.session.emit_signal(null, request, 'org.freedesktop.portal.Request', 'Response',
                    new GLib.Variant('(ua{sv})', [0, {uris: new GLib.Variant('as', [uri])}]));
                return GLib.SOURCE_REMOVE;
            });
        },
    });
    globalThis.checkthatPortal = object;  // (collected, it would be gone from the bus)
    object.export(Gio.DBus.session, '/org/freedesktop/portal/desktop');
    Gio.bus_own_name_on_connection(Gio.DBus.session, 'org.freedesktop.portal.Desktop', Gio.BusNameOwnerFlags.REPLACE, null, null);
    return asked;
}
