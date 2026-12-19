function generateDeckList(deckIndex, emptyMessage = "Start by creating another deck") {
    var outlet = `
        <p>
            ${emptyMessage}
        </p>
    `;

    if (deckIndex.length > 0) {
        outlet = `<div class="row">`;
        for (var i = 0; i < deckIndex.length; i++) {
            var deckId = deckIndex[i];
            var deck = getDeck(deckId);
            outlet += `
                <div class="card">
                    <h5>
                        <a class="deck-link" href="deck.html?id=${deckId}">
                            ${deck.title}
                        </a>
                    </h5>
                </div>
            `;
        }
        outlet += `</div>`;
    }

    return outlet;
}

function setup() {
    // content setup
    var deckIndex = getDecks();
    document.getElementById("content").innerHTML = generateDeckList(deckIndex);

    // theme setup
    setExistingTheme();
    registerCycleThemeCallback();
}
