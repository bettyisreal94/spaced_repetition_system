/**
 * Starts the local storage if required
 */
function initDb() {
    var archiveIndex = localStorage.getItem("index");
    if (!archiveIndex) {
        localStorage.setItem("index", "[]");
    }
}

/**
 * Deletes current database
 */
function dropDb() {
    localStorage.clear();
}

/**
 * Creates UUID identifier
 */
function uuidv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * Generates a learning deck in the archive index
 * @returns the new deck id
 */
function createDeck() {
    var deckId = uuidv4();
    var deck = {
        id: deckId,
        title: "New deck",
        contents: ""
    };

    var archiveIndex = getDecks();
    archiveIndex.push(deck);
    localStorage.setItem("index", JSON.stringify(archiveIndex));
    localStorage.setItem("deck-" + deckId, JSON.stringify(deck));

    return deckId;
}

/**
 * Lists all decks
 */
function getDecks() {
    let index = localStorage.getItem("index");
    return JSON.parse((!!index)? index : "[]");
}

/**
 * Gets a deck
 * @param deckId the deck id
 * @returns null if there isn't a deck with this id; or a deck object
 */
function getDeck(deckId) {
    return JSON.parse(localStorage.getItem("deck-" + deckId));
}

/**
 * Updates a deck on the database
 * @param deckId deck id
 * @param newDeck the new deck to be saved
 */
function updateDeck(deckId, newDeck) {
    var oldDeck = getDeck(deckId);
    localStorage.setItem("deck-" + deckId, JSON.stringify({
        id: deckId,
        title: newDeck.title || oldDeck.title,
        contents: newDeck.contents
    }));
}

/**
 * Removes a deck from the database
 * @param deckId deck id
 */
function deleteDeck(deckId) {
    var oldArchiveIndex = getDecks();
    var archiveIndex = [];

    for (var i = 0; i < oldArchiveIndex.length; i++) {
        var id = oldArchiveIndex[i];
        if (deckId !== id) {
            archiveIndex.push(id);
        }
    }

    localStorage.setItem("index", JSON.stringify(archiveIndex));
    localStorage.removeItem("deck-" + deckId);
}

/**
 * @returns true if offline mode is enabled
 */
function getOfflineMode() {
    return JSON.parse(localStorage.getItem("offline") || "false");
}

/**
 * Toggles offline mode
 */
function toggleOfflineMode() {
    localStorage.setItem("offline", JSON.stringify(!getOfflineMode()));
}
