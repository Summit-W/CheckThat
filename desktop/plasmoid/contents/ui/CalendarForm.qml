import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// Adding a background calendar from an address or a file, and editing one. What the server
// refuses is written at the field it is about and the form stays filled in.
FocusScope {
    id: page
    objectName: "calendarForm"

    property var store
    property string lang: "cs"
    property bool shown: false
    property var form: Logic.calendarForm({}, "")
    property string file: ""             // the chosen file's content
    property var problem: ({ field: "", text: "" })
    property bool busy: false
    property string asking: ""           // what has to be confirmed: "delete", "replace" or ""
    property string newer: ""            // the newer file waiting for it
    readonly property bool picking: picker.item !== null && picker.item.open
    readonly property bool isNew: form.id === ""
    readonly property var calendar: isNew ? null : store.cache.calendars[form.id] || null
    readonly property bool ready: !busy && Logic.calendarFormReady(form)

    signal closed()

    visible: shown
    Keys.onEscapePressed: {
        if (asking !== "")
            asking = ""
        else
            close()
    }

    property int turn: 0                 // grows with each opening: a late answer isn't for the next form

    // Another server: its calendars are others
    Connections {
        target: page.store
        function onRoundChanged() {
            if (page.shown)
                page.close()
        }
    }

    function show(id) {
        turn++
        form = Logic.calendarForm(store.cache.calendars, id)
        urlField.text = form.url
        nameField.text = form.name
        file = ""
        newer = ""
        asking = ""
        busy = false
        problem = { field: "", text: "" }
        shown = true
        Qt.callLater(() => (isNew ? urlField : nameField).forceActiveFocus())
    }

    function close() {
        shown = false
        closed()
    }

    function change(changes) {
        form = Logic.formWith(form, changes)
    }

    function said(field) {
        return problem.field === field ? problem.text : ""
    }

    // after(): when the server took it
    function send(call, after) {
        var mine = turn
        busy = true
        problem = { field: "", text: "" }
        call(function (refused) {
            if (!page.shown || page.turn !== mine)
                return
            page.busy = false
            if (refused)
                page.problem = Logic.calendarProblem(refused, page.lang)
            else if (after)
                after()
        })
    }

    function accept() {
        if (!ready || asking !== "")
            return
        if (isNew) {
            send(done => store.addCalendar(form, file, done), close)
            return
        }
        var changes = calendar ? Logic.calendarChanges(form, calendar) : {}
        if (Object.keys(changes).length === 0)
            close()
        else
            send(done => store.changeCalendar(form.id, changes, done), close)
    }

    function pick() {
        picker.active = true
        picker.item.show()
    }

    function picked(name, text) {
        if (Logic.byteLength(text) > Logic.MAX_CALENDAR_SIZE) {
            problem = Logic.calendarProblem({ status: 413, code: "too_large" }, lang)
            return
        }
        problem = { field: "", text: "" }
        if (isNew) {
            file = text
            change({ fileName: name })
            if (nameField.text.trim() === "")
                nameField.text = Logic.calendarNameOf(text, name)
        } else {
            newer = text
            change({ fileName: name })
            if (calendar && calendar.source === "url")
                asking = "replace"
            else
                replace()
        }
    }

    function replace() {
        asking = ""
        send(done => store.uploadCalendar(form.id, newer, done), () => page.change({ fromFile: true }))
    }

    // What the keyboard is on is in view
    Connections {
        target: page.shown ? page.Window.window : null
        function onActiveFocusItemChanged() {
            revealing.restart()
        }
    }

    // (after the new sizes are laid out)
    Timer {
        id: revealing
        interval: 50
        onTriggered: page.reveal()
    }

    function reveal() {
        var item = page.Window.window ? page.Window.window.activeFocusItem : null
        for (var up = item; up && up !== fields; up = up.parent) {}
        if (!up)
            return
        var y = item.mapToItem(fields, 0, 0).y
        var view = scroll.contentItem
        view.contentY = Math.max(0, Math.min(y, Math.max(view.contentY, y + item.height - view.height)))
    }

    // (exists only once a file is asked for)
    Loader {
        id: picker
        active: false
        source: "FilePicker.qml"

        Connections {
            target: picker.item
            function onPicked(name, text) {
                page.picked(name, text)
            }
            function onFailed() {
                page.problem = { field: "source", text: Logic.calendarError("other", page.lang) }
            }
        }
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: Kirigami.Units.smallSpacing * 1.5

        PageHeader {
            lang: page.lang
            title: Logic.t(page.lang, page.isNew ? "add_calendar" : "edit_calendar")
            onBack: page.close()
        }

        QQC2.ScrollView {
            id: scroll
            Layout.fillWidth: true
            Layout.fillHeight: true
            contentWidth: availableWidth
            QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff

            ColumnLayout {
                id: fields
                width: scroll.availableWidth
                spacing: Kirigami.Units.smallSpacing * 1.5

                RowLayout {
                    visible: page.isNew
                    Layout.fillWidth: true
                    spacing: Kirigami.Units.smallSpacing

                    Repeater {
                        model: [false, true]

                        PlasmaComponents.Button {
                            required property bool modelData
                            objectName: modelData ? "fromFile" : "fromAddress"
                            Layout.fillWidth: true
                            Layout.preferredWidth: 1
                            checkable: true
                            checked: page.form.fromFile === modelData
                            text: Logic.t(page.lang, modelData ? "from_file" : "from_address")
                            onClicked: {
                                page.change({ fromFile: modelData })
                                checked = Qt.binding(() => page.form.fromFile === modelData)
                            }
                        }
                    }
                }

                FieldLabel {
                    visible: urlField.visible
                    text: Logic.t(page.lang, "calendar_url")
                }

                PlasmaComponents.TextField {
                    id: urlField
                    objectName: "calendarUrl"
                    Layout.fillWidth: true
                    visible: !page.form.fromFile
                    placeholderText: "https://…/calendar.ics"
                    Accessible.name: Logic.t(page.lang, "calendar_url")
                    inputMethodHints: Qt.ImhUrlCharactersOnly
                    onTextChanged: {
                        if (text !== page.form.url)
                            page.change({ url: text })
                    }
                    onAccepted: page.accept()
                }

                PlasmaComponents.Button {
                    objectName: "pickFile"
                    Layout.fillWidth: true
                    visible: page.isNew && page.form.fromFile
                    enabled: !page.busy
                    icon.name: "document-open"
                    text: page.form.fileName !== "" ? page.form.fileName : Logic.t(page.lang, "pick_file")
                    onClicked: page.pick()
                }

                FieldNote {
                    objectName: "sourceNote"
                    problem: page.said("source")
                    hint: page.form.fromFile ? (page.isNew ? Logic.t(page.lang, "file_hint") : "") : Logic.t(page.lang, "calendar_url_hint")
                }

                FieldLabel {
                    text: Logic.t(page.lang, "name")
                }

                PlasmaComponents.TextField {
                    id: nameField
                    objectName: "calendarName"
                    Layout.fillWidth: true
                    maximumLength: 100
                    placeholderText: page.isNew ? Logic.t(page.lang, "name_from_calendar") : ""
                    Accessible.name: Logic.t(page.lang, "name")
                    onTextChanged: {
                        if (text !== page.form.name)
                            page.change({ name: text })
                    }
                    onAccepted: page.accept()
                }

                FieldNote {
                    problem: page.said("name")
                }

                FieldLabel {
                    text: Logic.t(page.lang, "color")
                }

                ColorPicker {
                    objectName: "calendarColors"
                    Layout.fillWidth: true
                    choices: Logic.calendarColors(page.calendar, page.lang)
                    selected: choices.findIndex(choice => Logic.sameColor(choice, page.form))
                    onPicked: choice => page.change({ color: choice.color, palette: choice.palette })
                }

                FieldNote {
                    problem: page.said("color")
                }

                // How its events will look
                Rectangle {
                    Layout.fillWidth: true
                    implicitHeight: Kirigami.Units.gridUnit * 2
                    radius: Kirigami.Units.smallSpacing
                    color: Look.fade(Kirigami.Theme.textColor, 0.05)

                    RowLayout {
                        anchors.fill: parent
                        anchors.leftMargin: Kirigami.Units.smallSpacing * 2
                        anchors.rightMargin: Kirigami.Units.smallSpacing * 2
                        spacing: Kirigami.Units.smallSpacing * 2

                        Rectangle {
                            implicitWidth: 4
                            implicitHeight: Kirigami.Units.gridUnit
                            radius: 2
                            color: page.form.color
                        }

                        PlasmaComponents.Label {
                            Layout.fillWidth: true
                            text: Logic.t(page.lang, "sample_event")
                            elide: Text.ElideRight
                            opacity: 0.8
                        }

                        PlasmaComponents.Label {
                            text: "9:15–10:45"
                            font: Kirigami.Theme.smallFont
                            opacity: 0.65
                        }
                    }
                }

                ColumnLayout {
                    Layout.fillWidth: true
                    visible: !page.isNew && page.asking === ""
                    spacing: Kirigami.Units.smallSpacing

                    WideButton {
                        objectName: "refreshCalendar"
                        visible: page.calendar !== null && page.calendar.source === "url"
                        icon.name: "view-refresh"
                        text: Logic.t(page.lang, "refresh_now")
                        onClicked: page.send(done => page.store.refreshCalendar(page.form.id, done))
                    }

                    WideButton {
                        objectName: "uploadNewer"
                        icon.name: "document-open"
                        text: Logic.t(page.lang, "upload_newer")
                        onClicked: page.pick()
                    }

                    WideButton {
                        objectName: "deleteCalendar"
                        icon.name: "edit-delete"
                        text: Logic.t(page.lang, "delete")
                        onClicked: page.asking = "delete"
                    }
                }

                // Deleting, and ending the downloads from an address, need a confirmation
                ColumnLayout {
                    objectName: "calendarConfirm"
                    Layout.fillWidth: true
                    visible: page.asking !== ""
                    spacing: Kirigami.Units.smallSpacing
                    onVisibleChanged: {
                        if (visible)
                            Qt.callLater(() => keep.forceActiveFocus())
                    }

                    PlasmaComponents.Label {
                        Layout.fillWidth: true
                        text: page.asking === "delete" ? Logic.t(page.lang, "delete_calendars", { n: 1 }) + " " + Logic.t(page.lang, "delete_calendars_hint")
                                                       : Logic.t(page.lang, "replace_address")
                        wrapMode: Text.Wrap
                    }

                    WideButton {
                        objectName: "confirmYes"
                        text: Logic.t(page.lang, page.asking === "delete" ? "delete" : "upload_newer")
                        onClicked: {
                            if (page.asking === "replace")
                                return page.replace()
                            page.asking = ""
                            page.send(done => page.store.deleteCalendar(page.form.id, done), page.close)
                        }
                    }

                    WideButton {
                        id: keep
                        objectName: "confirmNo"
                        text: Logic.t(page.lang, "cancel")
                        onClicked: page.asking = ""
                    }
                }

                FieldNote {
                    objectName: "formNote"
                    problem: page.said("")
                }
            }
        }

        RowLayout {
            Layout.fillWidth: true
            visible: page.asking === ""
            spacing: Kirigami.Units.smallSpacing

            PlasmaComponents.BusyIndicator {
                implicitWidth: Kirigami.Units.gridUnit * 1.5
                implicitHeight: implicitWidth
                visible: page.busy
                running: visible
            }

            Item {
                Layout.fillWidth: true
            }

            PlasmaComponents.Button {
                text: Logic.t(page.lang, "cancel")
                onClicked: page.close()
            }

            PlasmaComponents.Button {
                objectName: "saveCalendar"
                highlighted: true
                enabled: page.ready
                text: Logic.t(page.lang, page.isNew ? "add" : "save")
                onClicked: page.accept()
            }
        }
    }

    component WideButton: PlasmaComponents.Button {
        Layout.fillWidth: true
        enabled: !page.busy
    }

    component FieldLabel: PlasmaComponents.Label {
        Layout.fillWidth: true
        font: Kirigami.Theme.smallFont
        opacity: 0.7
        elide: Text.ElideRight
    }

    // Under a field: what the server refused, or else a hint
    component FieldNote: PlasmaComponents.Label {
        property string problem: ""
        property string hint: ""

        Layout.fillWidth: true
        visible: text !== ""
        text: problem !== "" ? problem : hint
        wrapMode: Text.Wrap
        textFormat: Text.PlainText
        font: Kirigami.Theme.smallFont
        color: problem !== "" ? Kirigami.Theme.negativeTextColor : Look.fade(Kirigami.Theme.textColor, 0.65)
    }
}
