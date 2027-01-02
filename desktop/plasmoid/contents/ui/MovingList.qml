import QtQuick
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// A list whose rows appear, go away and move to their new place; the first filling is there at once
ListView {
    id: list

    property bool settled: false

    // Takes rows out that can't be seen any more: nothing moves for that
    property bool quiet: false
    function quietly(change) {
        quiet = true
        change()
        forceLayout()
        quiet = false
    }

    clip: true
    reuseItems: false
    boundsBehavior: Flickable.StopAtBounds

    onCountChanged: {
        if (count === 0)
            settled = false
    }

    Timer {
        running: list.count > 0 && !list.settled
        interval: 50
        onTriggered: list.settled = true
    }

    // Shown only while scrolling or under the mouse
    QQC2.ScrollBar.vertical: PlasmaComponents.ScrollBar {
        id: scrollBar
        opacity: scrollBar.active || scrollBar.hovered ? 1 : 0

        Behavior on opacity {
            NumberAnimation {
                duration: Look.vanish(Kirigami.Units)
            }
        }
    }

    Transition {
        id: arriving
        NumberAnimation {
            property: "opacity"
            from: 0
            to: 1
            duration: Look.appear(Kirigami.Units)
        }
    }

    Transition {
        id: leaving
        NumberAnimation {
            property: "opacity"
            to: 0
            duration: Look.change(Kirigami.Units)
        }
    }

    Transition {
        id: moving
        NumberAnimation {
            property: "y"
            duration: Look.appear(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
        // (one that was still appearing)
        NumberAnimation {
            property: "opacity"
            to: 1
            duration: Look.change(Kirigami.Units)
        }
    }

    add: settled ? arriving : null
    remove: settled && !quiet ? leaving : null
    move: settled ? moving : null
    displaced: settled && !quiet ? moving : null
}
