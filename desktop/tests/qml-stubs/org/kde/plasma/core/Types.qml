pragma Singleton
import QtQuick

QtObject {
    enum BackgroundHints {
        NoBackground = 0,
        StandardBackground = 1,
        TranslucentBackground = 2,
        ShadowBackground = 4,
        ConfigurableBackground = 8,
        DefaultBackground = 1
    }
    enum FormFactor {
        Planar = 0,
        MediaCenter = 1,
        Horizontal = 2,
        Vertical = 3,
        Application = 4
    }
}
