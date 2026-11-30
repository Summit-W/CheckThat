import QtQuick
import QtQuick.Controls as T

T.ToolTip {
    visible: parent !== null && parent.hovered === true
    delay: 700
}
