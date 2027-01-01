const TEST_SERVER = "http://localhost:7780";
const TEST_APP_AUTH_KEY = "eyJhbGciOiJIUzI1NiJ9.eyJhcHBfaWQiOjEyfQ.Cv3k5rIRl3UBrKr9gb1oKLU2tAB9LSwvU7tosmD-lTA";

describe("Model Tests", function() {
    describe("Offline Mode", function() {
        it("returns an offline callback when offline mode is set", function(done) {
            localStorage.setItem("offline", "false");
            toggleOfflineMode();
            chai.assert.ok(getOfflineMode() === true);

            var result;
            auth("user", "pass", function(response) {
                result = response;
            });
            chai.assert.ok(result.status === "offline");

            var result2;
            downloadDeck(function(response) {
                result2 = response;
            });
            chai.assert.ok(result2.status === "offline");

            toggleOfflineMode();
            chai.assert.ok(getOfflineMode() === false);

            done();
        });
    });

    describe("Login", function() {
        it("reflects the stored auth key", function(done) {
            logOff();
            chai.assert.ok(!isUserLoggedIn());

            logIn("some-key");
            chai.assert.ok(isUserLoggedIn());

            logOff();
            done();
        });
    });

    describe("Decks", function() {
        beforeEach(function() {
            dropDb();
            initDb();
        });

        it("sets up the index when the database is empty", function(done) {
            dropDb();
            chai.assert.isNull(localStorage.getItem("index"));

            initDb();
            chai.assert.equal(localStorage.getItem("index"), "[]");
            chai.assert.deepEqual(getDecks(), []);
            done();
        });

        it("doesn't get inexistent decks", function(done) {
            chai.assert.isNull(getDeck("some deck"));
            done();
        });

        it("creates decks", function(done) {
            var deckId = createDeck();
            var deck = getDeck(deckId);

            chai.assert.ok(!!deckId);
            chai.assert.equal(deck.id, deckId);
            chai.assert.ok(!!deck.title);
            chai.assert.deepEqual(getDecks(), [deckId]);
            done();
        });

        it("reads, updates, and deletes a deck", function(done) {
            var deckId = createDeck();
            var deck = getDeck(deckId);
            var oldTitle = deck.title;

            updateDeck(deckId, {
                title: "Renamed",
                contents: "Hello Joe!"
            });
            deck = getDeck(deckId);
            chai.assert.equal(deck.title, "Renamed");
            chai.assert.equal(deck.contents, "Hello Joe!");

            deleteDeck(deckId);
            chai.assert.isNull(getDeck(deckId));
            chai.assert.deepEqual(getDecks(), []);
            chai.assert.ok(oldTitle === "New deck");
            done();
        });

        it("renames a deck with updateDeckName", function(done) {
            var deckId = createDeck();
            updateDeckName(deckId, "My Deck");
            chai.assert.equal(getDeck(deckId).title, "My Deck");
            done();
        });

        it("restores state from an export/import round-trip", function(done) {
            var id1 = createDeck();
            var id2 = createDeck();
            updateDeckName(id1, "First deck");
            updateDeckName(id2, "Second deck");

            var backup = exportDecks();
            chai.assert.equal(Object.keys(backup).length, 2);

            dropDb();
            initDb();
            chai.assert.deepEqual(getDecks(), []);

            importDecks(backup);
            chai.assert.deepEqual(getDecks().sort(), [id1, id2].sort());
            chai.assert.deepEqual(getDeck(id1), {
                id: id1,
                title: "First deck",
                contents: ""
            });
            chai.assert.deepEqual(getDeck(id2), {
                id: id2,
                title: "Second deck",
                contents: ""
            });
            done();
        });
    });

    describe("BaaS API client", function() {
        const originalFetch = window.fetch;
        const saved = {};
        const PASSWORD = "pass123";
        var calls;
        var counter = 0;

        function call(fn) {
            var args = Array.prototype.slice.call(arguments, 1);
            return new Promise((resolve) => {
                fn.apply(null, args.concat([resolve]));
            });
        }

        // signup rejects duplicates, so every test gets its own email
        function uniqueEmail() {
            counter += 1;
            return `user-${Date.now()}-${counter}@example.com`;
        }

        // creates a user, so tests do not depend on each other or run order
        async function signUp() {
            var email = uniqueEmail();
            var result = await call(baas__createUser, email, PASSWORD);
            chai.assert.isUndefined(result.error, "test setup: signup failed");
            calls = [];
            return {email: email, authKey: result.data.auth_key};
        }

        before(function() {
            ["baas_url", "baas_app_auth_key", "auth_key"].forEach((key) => {
                saved[key] = localStorage.getItem(key);
            });
            setServerUrl(TEST_SERVER);
            setBaasAppAuthKey(TEST_APP_AUTH_KEY);
        });

        beforeEach(function() {
            logOff();
            calls = [];
            window.fetch = function(url, options) {
                calls.push({url: url, options: options});
                return originalFetch(url, options);
            };
        });

        afterEach(function() {
            window.fetch = originalFetch;
        });

        after(function() {
            window.fetch = originalFetch;
            Object.keys(saved).forEach((key) => {
                if (saved[key] === null) {
                    localStorage.removeItem(key);
                } else {
                    localStorage.setItem(key, saved[key]);
                }
            });
        });

        it("creates a user and surfaces the auth key", async function() {
            var email = uniqueEmail();
            var result = await call(baas__createUser, email, PASSWORD);

            chai.assert.isUndefined(result.error);
            chai.assert.isString(result.data.auth_key);
            chai.assert.isNotEmpty(result.data.auth_key);

            chai.assert.equal(calls.length, 1);
            chai.assert.equal(calls[0].url, `${TEST_SERVER}/users/signup`);
            chai.assert.equal(calls[0].options.method, "POST");
            chai.assert.equal(calls[0].options.headers["Content-Type"], "application/json");
            chai.assert.deepEqual(JSON.parse(calls[0].options.body), {
                app_auth_key: getBaasAppAuthKey(),
                email: email,
                password: PASSWORD
            });
        });

        it("reports an error when the user already exists", async function() {
            var user = await signUp();

            var result = await call(baas__createUser, user.email, PASSWORD);

            chai.assert.isString(result.error);
            chai.assert.isUndefined(result.data);
        });

        it("logs in and surfaces the auth key", async function() {
            var user = await signUp();

            var result = await call(baas__auth, user.email, PASSWORD);

            chai.assert.isUndefined(result.error);
            chai.assert.isString(result.data.auth_key);
            chai.assert.isNotEmpty(result.data.auth_key);

            chai.assert.equal(calls.length, 1);
            chai.assert.equal(calls[0].url, `${TEST_SERVER}/users/login`);
            chai.assert.equal(calls[0].options.method, "POST");
            chai.assert.equal(calls[0].options.headers["Content-Type"], "application/json");
            chai.assert.deepEqual(JSON.parse(calls[0].options.body), {
                app_auth_key: getBaasAppAuthKey(),
                email: user.email,
                password: PASSWORD
            });
        });

        it("reports an error on wrong credentials", async function() {
            var user = await signUp();

            var result = await call(baas__auth, user.email, "wrong");

            chai.assert.isString(result.error);
            chai.assert.isUndefined(result.data);
        });

        it("reports an error on validation failure", async function() {
            var result = await call(baas__auth, "not-an-email", PASSWORD);

            chai.assert.match(result.error, /Validation Failed/);
            chai.assert.isUndefined(result.data);
        });

        it("reports an error when the server is unreachable", async function() {
            var url = getServerUrl();
            setServerUrl("http://localhost:1");
            var result = await call(baas__auth, uniqueEmail(), PASSWORD);
            setServerUrl(url);

            chai.assert.isString(result.error);
            chai.assert.isUndefined(result.data);
        });

        it("refuses to touch files when logged out", async function() {
            var download = await call(baas__downloadDeck);
            var upload = await call(baas__uploadDeck, []);

            chai.assert.isString(download.error);
            chai.assert.isString(upload.error);
            chai.assert.equal(calls.length, 0);
        });

        it("reports an error when there is no deck to download yet", async function() {
            var user = await signUp();
            logIn(user.authKey);

            var result = await call(baas__downloadDeck);

            chai.assert.equal(result.error, NO_DECKS_ERROR);
            chai.assert.isUndefined(result.data);
        });

        it("uploads and downloads decks", async function() {
            var user = await signUp();
            var authKey = user.authKey;
            logIn(authKey);
            var decks = [{name: "Deck", cards: [{front: "a", back: "b"}]}];

            calls = [];
            var uploaded = await call(baas__uploadDeck, decks);
            chai.assert.isUndefined(uploaded.error);
            chai.assert.equal(calls[0].url, `${TEST_SERVER}/users/files`);
            chai.assert.equal(calls[0].options.method, "POST");
            chai.assert.equal(calls[0].options.headers["X-USER-AUTH-KEY"], authKey);
            chai.assert.equal(calls[0].options.headers["X-FILENAME"], "decks.json");
            chai.assert.equal(calls[0].options.body, JSON.stringify(decks));

            var downloaded = await call(baas__downloadDeck);
            chai.assert.isUndefined(downloaded.error);
            chai.assert.deepEqual(downloaded.data, decks);
            chai.assert.equal(calls[1].url, `${TEST_SERVER}/users/files`);
            chai.assert.equal(calls[1].options.method, "GET");
            chai.assert.equal(calls[1].options.headers["X-USER-AUTH-KEY"], authKey);
            chai.assert.equal(calls[1].options.headers["X-FILENAME"], "decks.json");
        });
    });
});
