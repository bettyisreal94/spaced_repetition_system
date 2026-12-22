/**
 * @returns server URL. defaults to FPCL_API_URL if no cookie is set for that
 */
function getServerUrl() {
    return localStorage.getItem("baas_url");
}

/**
 * Saves server URL
 * @param url new server URL
 */
function setServerUrl(url) {
    return localStorage.setItem("baas_url", url);
}

/**
 * Checks if a given URL points to a valid BaaS server
 * @param url the tentative URL
 * @param callback function that will be called with either
 *                  {ok: true} or {error: true}
 */
function testServer(url, callback) {
    var request = new XMLHttpRequest();
    request.open("GET", `${url}/health`, true);
    request.onload = function() {
        callback({
            ok: true
        });
    };
    request.onerror = function() {
        callback({
            error: true
        });
    };
    request.send();
}

/**
 * Logs the user off
 */
function logOff() {
    localStorage.removeItem("auth_key");
}

/**
 * Stores auth key on local database
 * @param auth_key key from database
 */
function logIn(auth_key) {
    localStorage.setItem("auth_key", auth_key);
}

/**
 * @returns true if the user is logged in, false otherwise
 */
function isUserLoggedIn() {
    return !!localStorage.getItem("auth_key");
}

/********************
 * API INTERFACE   *
 ********************/

/**
 * Attempts to log the user in
 * @param username username
 * @param password password
 * @param callback function dealing with the result of the request
 */
function auth(username, password, callback) {
    if (getOfflineMode()) {
        return callback({
            status: "offline"
        });
    }
    return baas__auth(username, password, callback);
}

/**
 * Creates a new user
 * @param username username
 * @param password password
 * @param callback function dealing with the result of the request
 */
function createUser(username, password, callback) {
    if (getOfflineMode()) {
        return callback({
            status: "offline"
        });
    }
    return baas__createUser(username, password, callback);
}

/**
 * Downloads decks from database
 * @param callback in backup format
 */
function downloadDeck(callback) {
    if (getOfflineMode()) {
        return callback({
            status: "offline"
        });
    }
    return baas__downloadDeck(callback);
}

/**
 * Uploads decks to database
 * @param decks decks in backup format
 * @param callback callback result from database call
 */
function uploadDeck(decks, callback) {
    if (getOfflineMode()) {
        return callback({
            status: "offline"
        });
    }
    return baas__uploadDeck(decks, callback);
}

/********************
 * BAAS FUNCTIONS  *
 ********************/

const DECKS_FILENAME = "decks.json";

/**
 * @param authKey BaaS auth key
 */
function setBaasAppAuthKey(authKey) {
    return localStorage.setItem("baas_app_auth_key", authKey);
}

/**
 * @returns BaaS auth key
 */
function getBaasAppAuthKey() {
    return localStorage.getItem("baas_app_auth_key");
}

/**
 * Attempts to log the user in
 * @param username username
 * @param password password
 * @param callback function dealing with the result of the request
 */
function baas__auth(username, password, callback) {
    return fetch(`${getServerUrl()}/users/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "app_auth_key": getBaasAppAuthKey(),
            "email": username,
            "password": password,
        })
    }).then((response) => {
        return response.json();
    }).then((data) => {
        return callback(data);
    }).catch((error) => {
        return callback({
            error: error
        });
    });
}

/**
 * Creates a new user
 * @param username username
 * @param password password
 * @param callback function dealing with the result of the request
 */
function baas__createUser(username, password, callback) {
    return fetch(`${getServerUrl()}/users/signup`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "app_auth_key": getBaasAppAuthKey(),
            "email": username,
            "password": password,
        })
    }).then((response) => {
        return response.json();
    }).then((data) => {
        return callback(data);
    }).catch((error) => {
        return callback({
            error: error
        });
    });
}

/**
 * Downloads decks from database
 * @param callback in backup format
 */
function baas__downloadDeck(callback) {
    return fetch(`${getServerUrl()}/users/files`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "X-USER-AUTH-KEY": localStorage.getItem("auth_key"),
            "X-FILENAME": DECKS_FILENAME
        }
    }).then((response) => {
        return response.json();
    }).then((data) => {
        while ((typeof data === "string") || (data instanceof String)) {
            data = JSON.parse(data);
        }
        return callback({
            decks: data,
            error: null
        });
    }).catch((error) => {
        return callback({
            error: error
        });
    });
}

/**
 * Uploads decks to database
 * @param decks decks in backup format
 * @param callback callback result from database call
 */
function baas__uploadDeck(decks, callback) {
    return fetch(`${getServerUrl()}/users/files`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-USER-AUTH-KEY": localStorage.getItem("auth_key"),
            "X-FILENAME": DECKS_FILENAME
        },
        body: JSON.stringify(decks)
    }).then((response) => {
        return response.json();
    }).then((data) => {
        return callback(data);
    }).catch((error) => {
        return callback({
            error: error
        });
    });
}
