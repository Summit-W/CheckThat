pragma Singleton
import QtQuick

QtObject {
    // testConfig: a QQmlPropertyMap the test puts in the root context
    property var configuration: testConfig || ({ serverUrl: "", token: "", language: "", backgroundOpacity: 85, keepInCorner: true, cornerWidth: 380, cornerHeight: 660, view: "tasks" })
    // Planar (0) on the desktop, Horizontal (2) in a panel
    property int formFactor: testCompact ? 2 : 0
    property int backgroundHints: 0
    property var globalShortcut: ""
    signal activated()
    property QtObject containment: QtObject {
        property QtObject corona: QtObject {
            property bool editMode: false
        }
    }
    property string icon: "view-calendar-tasks"
    property int configureTriggered: 0
    property QtObject configureAction: QtObject {
        function trigger() { configureTriggered += 1 }
    }
    function internalAction(name) { return configureAction }
}
