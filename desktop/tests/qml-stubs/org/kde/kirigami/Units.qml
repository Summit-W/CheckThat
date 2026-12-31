pragma Singleton
import QtQuick

QtObject {
    readonly property int gridUnit: 18
    readonly property int smallSpacing: 4
    readonly property int largeSpacing: 8
    readonly property int shortDuration: 100
    // (1 with animations switched off in Plasma)
    readonly property int longDuration: typeof testStill !== "undefined" && testStill ? 1 : 200
    readonly property int toolTipDelay: 700
    readonly property QtObject iconSizes: QtObject {
        readonly property int small: 16
        readonly property int smallMedium: 22
        readonly property int medium: 32
    }
}
