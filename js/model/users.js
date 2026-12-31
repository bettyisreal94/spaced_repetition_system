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
const NO_DECKS_ERROR = "No decks found";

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
 * Extracts a human-readable message from a BaaS error body
 * @param body parsed response body, if any
 * @param fallback message used when the body has nothing useful
 */
function baas__errorMessage(body, fallback) {
    if (body && typeof body === "object" && body.error) {
        var details = body.details ? ` (${JSON.stringify(body.details)})` : "";
        return `${body.error}${details}`;
    }
    return fallback;
}

/**
 * Performs a request against the BaaS server and normalizes the outcome.
 * JSON parsing is wrapped, so callers never see a thrown exception.
 * @param path endpoint path, e.g. "/users/login"
 * @param options fetch options
 * @param callback function called exactly once with either {data} or {error},
 *                 where error is always a string
 */
function baas__request(path, options, callback) {
    return fetch(`${getServerUrl()}${path}`, options).then((response) => {
        return response.text().then((text) => {
            var body;
            try {
                body = JSON.parse(text);
            } catch (e) {
                body = text;
            }
            if (!response.ok) {
                return {
                    error: baas__errorMessage(body, `HTTP ${response.status}`)
                };
            }
            // BaaS reports some failures as 200 with a non-null "error"
            if (body && typeof body === "object" && body.error) {
                return {
                    error: baas__errorMessage(body)
                };
            }
            return {
                data: body
            };
        });
    }).catch((error) => {
        return {
            error: (error && error.message) ? error.message : String(error)
        };
    }).then((result) => {
        return callback(result);
    });
}

/**
 * Builds the request options for the login/signup endpoints
 */
function baas__credentialsRequest(username, password) {
    return {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "app_auth_key": getBaasAppAuthKey(),
            "email": username,
            "password": password,
        })
    };
}

/**
 * Attempts to log the user in
 * @param username username
 * @param password password
 * @param callback function called with {data: {auth_key}} or {error}
 */
function baas__auth(username, password, callback) {
    return baas__request("/users/login",
                         baas__credentialsRequest(username, password),
                         callback);
}

/**
 * Creates a new user
 * @param username username
 * @param password password
 * @param callback function called with {data: {auth_key}} or {error}
 */
function baas__createUser(username, password, callback) {
    return baas__request("/users/signup",
                         baas__credentialsRequest(username, password),
                         callback);
}

/**
 * Downloads decks from database
 * @param callback function called with {data: decks in backup format} or {error}
 */
function baas__downloadDeck(callback) {
    var authKey = localStorage.getItem("auth_key");
    if (!authKey) {
        return callback({
            error: "Not logged in"
        });
    }
    return baas__request("/users/files", {
        method: "GET",
        headers: {
            "X-USER-AUTH-KEY": authKey,
            "X-FILENAME": DECKS_FILENAME
        }
    }, (result) => {
        // a missing file is a 404, but the BaaS CORS layer turns that into a
        // 200 with an empty body when the request has an Origin (browsers)
        if (result.error === "HTTP 404" || result.data === "") {
            return callback({
                error: NO_DECKS_ERROR
            });
        }
        if (result.error) {
            return callback(result);
        }
        // files are stored as raw text, so decks may arrive as a JSON string
        // (possibly double-encoded) rather than an already parsed object
        var data = result.data;
        try {
            while (typeof data === "string") {
                data = JSON.parse(data);
            }
        } catch (e) {
            return callback({
                error: `Invalid decks file: ${e.message}`
            });
        }
        return callback({
            data: data
        });
    });
}

/**
 * Uploads decks to database
 * @param decks decks in backup format
 * @param callback function called with {data} or {error}
 */
function baas__uploadDeck(decks, callback) {
    var authKey = localStorage.getItem("auth_key");
    if (!authKey) {
        return callback({
            error: "Not logged in"
        });
    }
    return baas__request("/users/files", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-USER-AUTH-KEY": authKey,
            "X-FILENAME": DECKS_FILENAME
        },
        body: JSON.stringify(decks)
    }, callback);
}
