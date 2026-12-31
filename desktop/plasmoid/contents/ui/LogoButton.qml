import QtQuick
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// The logo beside the gear, the one button that syncs. How it moves is in logic.js (logoNext,
// logoFrame); here it is painted, only while it moves: at rest nothing runs. The ring and the
// rays reach over the button and take no clicks.
Pressable {
    id: button

    property var store
    property string lang: "cs"

    // What is wrong shows only once the logo stands crossed out
    readonly property bool tells: Logic.logoTells(logo)
    // 'Synchronizovat · Synchronizováno 15:42', for the pointer and for screen readers
    readonly property string name: Logic.t(lang, "sync") + (tells && store.syncText !== "" ? " · " + store.syncText : "")

    property var logo: Logic.logoAt(store.problem)
    readonly property real wake: Logic.logoWake(logo)
    // (Plasma gives animations switched off in the system 1 ms)
    readonly property bool still: Kirigami.Units.longDuration <= 1

    function step() {
        var next = Logic.logoNext(logo, { configured: store.configured, busy: store.busy, finished: store.finished, problem: store.problem },
                                  Date.now(), still)
        var moved = next !== logo || frames.running
        logo = next
        if (moved)
            picture.requestPaint()
    }

    implicitWidth: Kirigami.Units.gridUnit * 1.6
    implicitHeight: implicitWidth
    shade: 0.1
    z: 1
    enabled: store.configured
    opacity: enabled ? 1 : 0.4
    Accessible.name: name
    onClicked: {
        var tapped = Logic.logoTap(logo, store.finished, Date.now(), still)
        if (tapped === logo)
            return
        logo = tapped
        store.refresh()
        step()
    }

    PlasmaComponents.ToolTip {
        text: button.name
        visible: button.hovered && !frames.running
        delay: Kirigami.Units.toolTipDelay
    }

    Connections {
        target: button.store
        function onBusyChanged() { button.step() }
        function onFinishedChanged() { button.step() }
        function onProblemChanged() { button.step() }
        function onConfiguredChanged() { button.step() }
    }

    FrameAnimation {
        id: frames
        running: button.wake === 0
        onTriggered: button.step()
    }

    Timer {
        running: button.wake > 0
        // (a timer can come a little early: a moment later, and again if that was not enough)
        interval: running ? Math.max(1, button.wake - Date.now()) + 20 : 1
        repeat: true
        onTriggered: button.step()
    }

    Canvas {
        id: picture
        objectName: "logoPicture"

        // The logo's 24 units, and the units around it with room for the ring and the rays
        readonly property real side: Kirigami.Units.iconSizes.smallMedium
        readonly property real field: 46
        readonly property color color: Kirigami.Theme.highlightColor

        anchors.centerIn: parent
        width: Math.ceil(side * field / 24)
        height: width
        onColorChanged: requestPaint()

        onPaint: {
            var frame = Logic.logoFrame(Logic.logoRun(button.logo), Date.now() - button.logo.at)
            var css = rgb => "rgb(" + rgb.map(v => Math.round(v * 255)).join(",") + ")"
            var accent = [color.r, color.g, color.b]
            var tones = { color: css(accent), disc: css(Logic.logoColor(accent, frame)), cut: "black" }
            var ctx = getContext("2d")
            ctx.reset()
            ctx.translate(width / 2, height / 2)
            ctx.scale(side / 24, side / 24)
            ctx.translate(-12, -12)
            ctx.lineCap = "round"
            frame.shapes.forEach(shape => {
                ctx.globalCompositeOperation = shape.tone === "cut" ? "destination-out" : "source-over"
                ctx.globalAlpha = shape.alpha
                ctx.fillStyle = ctx.strokeStyle = tones[shape.tone]
                ctx.lineWidth = shape.width
                ctx.beginPath()
                if (shape.kind === "circle")
                    ctx.arc(shape.at[0], shape.at[1], shape.r, 0, 2 * Math.PI)
                else
                    shape.lines.forEach(line => {
                        ctx.moveTo(line[0], line[1])
                        ctx.lineTo(line[2], line[3])
                    })
                if (shape.kind === "circle" && !shape.width)
                    ctx.fill()
                else
                    ctx.stroke()
            })
        }
    }
}
