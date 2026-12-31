/**
 * localStorage key holding the array of deck ids
 */
const deckKey = "index";

/**
 * Starts the local storage if required
 */
function initDb() {
    var archiveIndex = localStorage.getItem(deckKey);
    if (!archiveIndex) {
        localStorage.setItem(deckKey, "[]");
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
 * Generates a localStorage key for a deck id
 */
function deckIdKey(deckId) {
    return `deck-${deckId}`;
}

/**
 * Lists all decks
 */
function getDecks() {
    var index = localStorage.getItem(deckKey);
    return JSON.parse((!!index) ? index : "[]");
}

/**
 * Creates a new empty deck in the archive index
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
    archiveIndex.push(deckId);
    localStorage.setItem(deckKey, JSON.stringify(archiveIndex));
    localStorage.setItem(deckIdKey(deckId), JSON.stringify(deck));

    return deckId;
}

/**
 * Gets a deck
 * @param deckId the deck id
 * @returns null if there isn't a deck with this id; or a deck object
 */
function getDeck(deckId) {
    return JSON.parse(localStorage.getItem(deckIdKey(deckId)));
}

/**
 * Updates a deck on the database
 * @param deckId deck id
 * @param newDeck the new deck to be saved
 */
function updateDeck(deckId, newDeck) {
    var oldDeck = getDeck(deckId);
    localStorage.setItem(deckIdKey(deckId), JSON.stringify({
        id: deckId,
        title: newDeck.title || oldDeck.title,
        contents: newDeck.contents
    }));
}

/**
 * Renames a deck on the database
 * @param deckId deck id
 * @param newName new deck title
 */
function updateDeckName(deckId, newName) {
    var deck = getDeck(deckId);
    updateDeck(deckId, {
        title: newName,
        contents: deck.contents
    });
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

    localStorage.setItem(deckKey, JSON.stringify(archiveIndex));
    localStorage.removeItem(deckIdKey(deckId));
}

/**
 * @returns a JSON backup of all decks, keyed by deck id
 */
function exportDecks() {
    var backup = {};
    var archiveIndex = getDecks();

    for (var i = 0; i < archiveIndex.length; i++) {
        var deckId = archiveIndex[i];
        var deck = getDeck(deckId);
        backup[deckId] = deck;
    }

    return backup;
}

/**
 * Replaces the local state with the decks from a backup
 * @param backup JSON deck backup, keyed by deck id
 */
function importDecks(backup) {
    // removing existing decks in database
    var archiveIndex = getDecks();

    for (var i = 0; i < archiveIndex.length; i++) {
        var deckId = archiveIndex[i];
        localStorage.removeItem(deckIdKey(deckId));
    }

    // filling database with new decks
    archiveIndex = [];

    for (var id in backup) {
        var deck = backup[id];
        localStorage.setItem(deckIdKey(id), JSON.stringify(deck));

        archiveIndex.push(id);
    }

    localStorage.setItem(deckKey, JSON.stringify(archiveIndex));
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
