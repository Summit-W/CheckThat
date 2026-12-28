import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.kirigami as Kirigami
import org.kde.kcmutils as KCM
import "../code/logic.js" as Logic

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

    // The page speaks the widget's language (a newly picked one at once)
    readonly property string lang: Logic.language(cfg_language, Qt.locale().uiLanguages[0] || Qt.locale().name)
    // "" (the system's), then every language under its own name
    readonly property var languageCodes: [""].concat(Logic.LANGUAGES.map(language => language[0]))

    function label(key) {
        return Logic.t(lang, "form_label", { label: Logic.t(lang, key) })
    }

    Kirigami.FormLayout {
        QQC2.TextField {
            id: serverField
            Kirigami.FormData.label: label("server_url")
            placeholderText: "http://server:16384"
        }

        // Who answers for the connection's security
        QQC2.Label {
            Layout.preferredWidth: Kirigami.Units.gridUnit * 20
            wrapMode: Text.WordWrap
            opacity: 0.7
            text: Logic.t(lang, "security_text")
        }

        Kirigami.PasswordField {
            id: tokenField
            Kirigami.FormData.label: label("token")
        }

        QQC2.ComboBox {
            Kirigami.FormData.label: label("language")
            model: [Logic.t(lang, "language_system")].concat(Logic.LANGUAGES.map(language => language[1]))
            currentIndex: Math.max(0, languageCodes.indexOf(cfg_language))
            onActivated: index => cfg_language = languageCodes[index]
        }

        QQC2.CheckBox {
            id: cornerBox
            Kirigami.FormData.label: label("in_corner")
            text: Logic.t(lang, "in_corner_text")
        }

        RowLayout {
            Kirigami.FormData.label: label("size")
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
            Kirigami.FormData.label: label("background")
            text: Logic.t(lang, "show_background")
        }

        RowLayout {
            Kirigami.FormData.label: label("opacity")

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
