import QtQuick

// Keeps the command it was given; a test answers it
QtObject {
    objectName: "dataSource"
    property string engine
    property string source: ""

    signal newData(string source, var data)

    function connectSource(name) {
        source = name
    }

    function disconnectSource(name) {
        source = ""
    }
}
