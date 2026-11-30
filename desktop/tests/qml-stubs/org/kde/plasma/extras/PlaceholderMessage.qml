import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as T

ColumnLayout {
    id: message
    property string text
    property string explanation
    property string iconName
    property T.Action helpfulAction: null
    spacing: 8

    T.Label {
        Layout.fillWidth: true
        horizontalAlignment: Text.AlignHCenter
        wrapMode: Text.Wrap
        text: message.text
        font.pointSize: 13
        opacity: 0.7
    }
    T.Label {
        Layout.fillWidth: true
        visible: message.explanation !== ""
        horizontalAlignment: Text.AlignHCenter
        wrapMode: Text.Wrap
        text: message.explanation
        opacity: 0.7
    }
    T.Button {
        Layout.alignment: Qt.AlignHCenter
        visible: message.helpfulAction !== null
        action: message.helpfulAction
    }
}
