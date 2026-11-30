import QtQuick
import QtQuick.Controls as T

T.TextField {
    color: testDark ? "#fcfcfc" : "#232629"
    placeholderTextColor: testDark ? "#a1a9b1" : "#707d8a"
    background: Rectangle {
        radius: 4
        color: testDark ? "#141618" : "#ffffff"
        border.color: testDark ? "#4d5257" : "#c4c9cd"
    }
}
