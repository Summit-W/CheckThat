import QtQuick
import QtQuick.Controls as T

// Plasma draws its dialog frame here; this is a look-alike for previews
T.Popup {
    background: Rectangle {
        color: testDark ? "#2a2e32" : "#ffffff"
        radius: 6
        border.color: testDark ? "#43484d" : "#c4c9cd"
    }
}
