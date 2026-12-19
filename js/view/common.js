/**
 * Maps theme names to their stylesheet paths
 */
const THEME_BY_NAME = {
    "nord": "./css/mini-nord.css",
    "dark": "./css/mini-dark.min.css"
};

/**
 * Gets current theme
 * @returns the current theme or "auto" if no theme has been selected so far
 */
function getCurrentTheme() {
    return localStorage.getItem("theme") || "auto";
}

/**
 * Sets current theme
 * @param theme one of: "dark", "nord", "auto"
 */
function setTheme(theme) {
    localStorage.setItem("theme", theme);
    setExistingTheme();
}

/**
 * Cycles stylesheets depending on current theme
 */
function toggleTheme() {
    var theme = getCurrentTheme();
    var next = (theme === "auto") ? "dark" : (theme === "dark" ? "nord" : "dark");
    setTheme(next);
}

/**
 * Applies the theme to the page
 */
function setExistingTheme() {
    var theme = getCurrentTheme();

    if (theme === "auto") {
        theme = (window.matchMedia('(prefers-color-scheme: dark)').matches) ? "dark" : "nord";
    }

    var pagestyle = document.getElementById("pagestyle");
    if (pagestyle) {
        pagestyle.setAttribute("href", THEME_BY_NAME[theme]);
    }
}

/**
 * Registers callback to cycle theme button
 */
function registerCycleThemeCallback() {
    var button = document.getElementById("cycle-theme");
    if (button) {
        button.addEventListener("click", toggleTheme);
    }
}
