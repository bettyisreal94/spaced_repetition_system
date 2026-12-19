/**
 * @returns true if the user is logged in, false otherwise
 */
function isUserLoggedIn() {
    return !!localStorage.getItem("auth_key");
}

/**
 * Stores auth key on local database
 * @param auth_key key from database
 */
function logIn(auth_key) {
    localStorage.setItem("auth_key", auth_key);
}

/**
 * Logs the user off
 */
function logOff() {
    localStorage.removeItem("auth_key");
}
