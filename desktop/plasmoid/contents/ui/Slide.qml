import QtQuick
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// A page that comes from the right over the one before it, which goes a little to the left
// meanwhile; the way back is the other way round. What isn't seen isn't drawn.
Item {
    id: slide

    property bool shown: true
    property bool covered: false         // another page is over it

    property real away: shown ? 0 : 1
    property real under: covered ? 1 : 0

    visible: (shown || away < 1) && (!covered || under < 1)
    enabled: shown                       // (one on its way out takes no clicks)
    opacity: (1 - away) * (1 - under)
    transform: Translate {
        x: Math.round(slide.width * (slide.away - slide.under / 3))
    }

    Behavior on away {
        NumberAnimation {
            duration: slide.shown ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
    }

    Behavior on under {
        NumberAnimation {
            duration: slide.covered ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
    }
}
