import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The head of a page inside the widget: the arrow back, its name and a line under it
RowLayout {
    id: header

    property string lang: "cs"
    property string title
    property string sub

    signal back()

    Layout.fillWidth: true
    spacing: Kirigami.Units.smallSpacing

    IconPressable {
        objectName: "pageBack"
        icon: "go-previous"
        name: Logic.t(header.lang, "back")
        onClicked: header.back()
    }

    ColumnLayout {
        Layout.fillWidth: true
        spacing: 0

        Text {
            Layout.fillWidth: true
            text: header.title
            color: Kirigami.Theme.textColor
            elide: Text.ElideRight
            fontSizeMode: Text.HorizontalFit
            minimumPointSize: Kirigami.Theme.defaultFont.pointSize
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * (header.sub !== "" ? 1.3 : 1.6)
            font.weight: Font.Bold
            Accessible.role: Accessible.Heading
            Accessible.name: text
        }

        Text {
            objectName: "pageSub"
            Layout.fillWidth: true
            visible: header.sub !== ""
            text: header.sub
            color: Look.fade(Kirigami.Theme.textColor, 0.65)
            elide: Text.ElideRight
            font: Kirigami.Theme.smallFont
        }
    }
}
