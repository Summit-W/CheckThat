import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// A box that is ticked or on its way there, painted as logic.js (boxFrame) says; there is none of it
// for an empty one. The ring and the rays reach over the box and take no clicks.
Canvas {
    id: picture
    objectName: "tickPicture"

    property var frame
    property real side                  // of the box
    property real corner
    property color edge                 // the line of the empty box
    property real rest: -1              // how much of the time to take it back is left; -1: without such a time
    property real beat: 0
    readonly property color accent: Kirigami.Theme.highlightColor
    readonly property color ink: Kirigami.Theme.highlightedTextColor

    width: Math.ceil(side / Logic.TICK_BOX * 50)
    height: width
    onFrameChanged: requestPaint()
    onRestChanged: requestPaint()
    onAccentChanged: requestPaint()
    onInkChanged: requestPaint()

    onPaint: {
        var unit = side / Logic.TICK_BOX
        var ctx = getContext("2d")
        ctx.reset()
        ctx.translate(width / 2, height / 2)
        ctx.lineCap = ctx.lineJoin = "round"

        var square = size => {
            ctx.beginPath()
            ctx.roundedRect(-size / 2, -size / 2, size, size, corner * size / side, corner * size / side)
        }
        var pen = (color, alpha) => {
            ctx.globalAlpha = alpha
            ctx.strokeStyle = color
            ctx.lineWidth = Logic.TICK_PEN * unit
            ctx.beginPath()
            for (var i = 0; i < frame.pen.length; i += 2)
                ctx[i ? "lineTo" : "moveTo"]((frame.pen[i] - 12) * unit, (frame.pen[i + 1] - 12) * unit)
            ctx.stroke()
        }

        ctx.save()
        ctx.scale(frame.scale, frame.scale)
        if (frame.edge > 0) {
            ctx.globalAlpha = frame.edge
            ctx.strokeStyle = edge
            ctx.lineWidth = 1.5
            square(side - 1.5)
            ctx.stroke()
        }
        if (frame.pen.length > 0 && frame.ink < 1)
            pen(accent, 1)
        if (frame.fill > 0) {
            ctx.globalAlpha = frame.fill
            ctx.fillStyle = accent
            square(side * frame.size)
            ctx.fill()
        }
        if (frame.pen.length > 0 && frame.ink > 0)
            pen(ink, frame.ink)
        ctx.restore()
        // Done means faded, the box as a whole
        if (frame.grey > 0) {
            ctx.globalCompositeOperation = "destination-out"
            ctx.globalAlpha = 0.4 * frame.grey
            ctx.fillStyle = "black"
            ctx.fillRect(-width / 2, -width / 2, width, width)
            ctx.globalCompositeOperation = "source-over"
        }

        ctx.strokeStyle = accent
        var ring = rest < 0 ? frame.rays : rest > 0 ? frame.ring : 0
        if (ring > 0) {
            // (it runs out clockwise: what is left ends at the top)
            ctx.globalAlpha = ring
            ctx.lineCap = "butt"
            ctx.lineWidth = (frame.ringWidth + 1.3 * beat) * unit
            ctx.beginPath()
            ctx.arc(0, 0, frame.ringRadius * unit, (rest < 0 ? -0.5 : 1.5 - 2 * rest) * Math.PI, 1.5 * Math.PI)
            ctx.stroke()
            ctx.lineCap = "round"
        }
        if (frame.rays > 0) {
            ctx.globalAlpha = frame.rays
            ctx.lineWidth = Logic.TICK_RAY * unit
            ctx.beginPath()
            for (var ray = 0; ray < 8; ray++) {
                var x = Math.cos((ray + 0.5) * Math.PI / 4) * unit, y = Math.sin((ray + 0.5) * Math.PI / 4) * unit
                ctx.moveTo(x * frame.rayFrom, y * frame.rayFrom)
                ctx.lineTo(x * (frame.rayFrom + frame.rayLength), y * (frame.rayFrom + frame.rayLength))
            }
            ctx.stroke()
        }
    }
}
