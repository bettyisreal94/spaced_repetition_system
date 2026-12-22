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
});
