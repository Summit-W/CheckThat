import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.kirigami as Kirigami
import org.kde.kcmutils as KCM

// Widget settings: server address, device token and language (the installer
// fills these in), where it sits on the desktop and how see-through it is, and
// whether the background calendars show (they are added in the phone app).
KCM.SimpleKCM {
    property alias cfg_serverUrl: serverField.text
    property alias cfg_token: tokenField.text
    property string cfg_language
    property alias cfg_backgroundOpacity: opacitySlider.value
    property alias cfg_keepInCorner: cornerBox.checked
    property alias cfg_showBackground: backgroundBox.checked
    property alias cfg_cornerWidth: widthBox.value
    property alias cfg_cornerHeight: heightBox.value
    property string cfg_serverUrlDefault
    property string cfg_tokenDefault
    property string cfg_languageDefault
    property int cfg_backgroundOpacityDefault
    property bool cfg_keepInCornerDefault
    property bool cfg_showBackgroundDefault
    property int cfg_cornerWidthDefault
    property int cfg_cornerHeightDefault

    Kirigami.FormLayout {
        QQC2.TextField {
            id: serverField
            Kirigami.FormData.label: "Server:"
            placeholderText: "http://server:16384"
        }

        Kirigami.PasswordField {
            id: tokenField
            Kirigami.FormData.label: "Token:"
        }

        QQC2.ComboBox {
            Kirigami.FormData.label: "Jazyk / Language:"
            model: ["Čeština", "English"]
            currentIndex: cfg_language === "en" ? 1 : 0
            onActivated: index => cfg_language = index === 1 ? "en" : "cs"
        }

        QQC2.CheckBox {
            id: cornerBox
            Kirigami.FormData.label: "Na ploše / On the desktop:"
            text: "Vpravo nahoře, i po změně obrazovky / Top right, also after a screen change"
        }

        RowLayout {
            Kirigami.FormData.label: "Velikost / Size:"
            enabled: cornerBox.checked

            QQC2.SpinBox {
                id: widthBox
                from: 260
                to: 1200
                stepSize: 10
            }

            QQC2.Label {
                text: "×"
            }

            QQC2.SpinBox {
                id: heightBox
                from: 260
                to: 2000
                stepSize: 10
            }

            QQC2.Label {
                text: "px"
            }
        }

        QQC2.CheckBox {
            id: backgroundBox
            Kirigami.FormData.label: "Podklad / Background calendars:"
            text: "Zobrazovat podkladové kalendáře / Show background calendars"
        }

        RowLayout {
            Kirigami.FormData.label: "Pozadí / Background:"

            QQC2.Slider {
                id: opacitySlider
                Layout.preferredWidth: Kirigami.Units.gridUnit * 10
                from: 0
                to: 100
                stepSize: 5
            }

            QQC2.Label {
                text: Math.round(opacitySlider.value) + " %"
            }
        }
    }
}
