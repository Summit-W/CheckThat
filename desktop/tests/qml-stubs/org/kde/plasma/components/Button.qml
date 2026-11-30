import QtQuick
import QtQuick.Controls as T

T.Button {
    id: control
    implicitHeight: 30
    palette.buttonText: testDark ? "#fcfcfc" : "#232629"
    background: Rectangle {
        visible: !control.flat || control.hovered
        radius: 4
        color: control.checked || control.highlighted ? (testDark ? "#2b4d63" : "#d6ecf8")
             : (testDark ? "#31363b" : "#fcfcfc")
        border.color: control.checked || control.highlighted ? "#3daee9" : (testDark ? "#4d5257" : "#c4c9cd")
    }
    contentItem: Text {
        text: control.text
        color: testDark ? "#fcfcfc" : "#232629"
        horizontalAlignment: Text.AlignHCenter
        verticalAlignment: Text.AlignVCenter
        font: control.font
    }
}
