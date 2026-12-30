import QtQuick
import QtQuick.Dialogs
import org.kde.plasma.plasma5support as Plasma5Support

import "../code/logic.js" as Logic

// The system's window to choose an .ics file, and its content. QML may not read local files
// itself (XMLHttpRequest refuses file://), so Plasma runs 'cat' on it.
Item {
    id: picker

    property bool open: false

    signal picked(string name, string text)
    signal failed()

    function show() {
        open = true          // before the window takes the focus from a panel's popup
        dialog.open()
    }

    function read(url) {
        var path = decodeURIComponent(String(url).replace(/^file:\/\//, ""))
        reader.path = path
        // (one byte over the limit is enough to know that it is too large)
        reader.connectSource("head -c " + (Logic.MAX_CALENDAR_SIZE + 1) + " -- '" + path.replace(/'/g, "'\\''") + "'")
    }

    FileDialog {
        id: dialog
        nameFilters: ["iCalendar (*.ics *.ICS)"]
        onAccepted: {
            picker.open = false
            picker.read(selectedFile)
        }
        onRejected: picker.open = false
    }

    Plasma5Support.DataSource {
        id: reader

        property string path

        engine: "executable"
        onNewData: (source, data) => {
            disconnectSource(source)
            if (data["exit code"] === 0)
                picker.picked(path.slice(path.lastIndexOf("/") + 1), data.stdout)
            else
                picker.failed()
        }
    }
}
