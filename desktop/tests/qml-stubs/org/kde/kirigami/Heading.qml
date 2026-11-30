import QtQuick
import QtQuick.Controls as T

T.Label {
    property int level: 1
    font.pointSize: level === 1 ? 18 : level === 2 ? 14 : level === 3 ? 12 : 11
    font.weight: Font.DemiBold
    color: testDark ? "#fcfcfc" : "#232629"
}
