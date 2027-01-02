.pragma library
.import "logic.js" as Logic

// Fills a ListModel again so that only what changed is touched: the list can animate it and the
// keyboard and the scroll position stay. before, after: the rows with their key as the property `key`
function fill(model, before, after, key) {
    var changes = Logic.listChanges(before.map(row => row[key]), after.map(row => row[key]))
    var now = before.slice()
    changes.forEach(change => {
        if (change.op === "remove") {
            model.remove(change.at)
            now.splice(change.at, 1)
        } else if (change.op === "insert") {
            model.insert(change.at, after[change.at])
            now.splice(change.at, 0, after[change.at])
        } else {
            model.move(change.at, change.to, 1)
            now.splice(change.to, 0, now.splice(change.at, 1)[0])
        }
    })
    for (var i = 0; i < after.length; i++) {
        // (one by one: set() would build the row anew where a DelegateChooser picks it)
        for (var role in after[i])
            if (now[i][role] !== after[i][role])
                model.setProperty(i, role, after[i][role])
    }
    return after
}
