.pragma library
// Small helpers for drawing with the Plasma theme's colours

function fade(color, alpha) {
    return Qt.rgba(color.r, color.g, color.b, alpha);
}

// How long things move, the same as in the app (180, 280 and 200 ms), from Plasma's own speed:
// with animations switched off there they are none. units: Kirigami.Units
function change(units) {
    return Math.round(units.longDuration * 0.9);
}

function appear(units) {
    return Math.round(units.longDuration * 1.4);
}

function vanish(units) {
    return units.longDuration;
}

function hover(units) {
    return Math.round(units.longDuration * 0.6);
}
