(() => {
    const root = document.documentElement;
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    let preference;
    try {
        preference = window.localStorage.getItem("theme");
    } catch {
        // The toggle still works for this visit when storage is unavailable.
    }

    function updateTheme() {
        const dark = preference === "light" ? false : preference === "dark" || system.matches;
        root.dataset.theme = dark ? "dark" : "light";
        const button = document.querySelector(".theme-toggle");
        if (button) {
            button.hidden = false;
            button.setAttribute("aria-pressed", String(dark));
        }
    }

    updateTheme();
    system.addEventListener("change", updateTheme);
    document.addEventListener("DOMContentLoaded", () => {
        updateTheme();
        document.querySelector(".theme-toggle").addEventListener("click", () => {
            preference = root.dataset.theme === "dark" ? "light" : "dark";
            try {
                window.localStorage.setItem("theme", preference);
            } catch {
                // The in-memory preference remains active.
            }
            updateTheme();
        });
    });
})();
