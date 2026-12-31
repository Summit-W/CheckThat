pragma Singleton
import QtQuick

// Breeze Dark or Breeze (testDark comes from the test)
QtObject {
    readonly property color textColor: testDark ? "#fcfcfc" : "#232629"
    readonly property color disabledTextColor: testDark ? "#a1a9b1" : "#707d8a"
    readonly property color backgroundColor: testDark ? "#202326" : "#eff0f1"
    readonly property color highlightColor: testHighlight
    readonly property color highlightedTextColor: "#ffffff"
    readonly property color linkColor: testDark ? "#1d99f3" : "#2980b9"
    readonly property color negativeTextColor: "#da4453"
    readonly property font defaultFont: Qt.font({ family: "Noto Sans", pointSize: 10 })
    readonly property font smallFont: Qt.font({ family: "Noto Sans", pointSize: 8 })
}
