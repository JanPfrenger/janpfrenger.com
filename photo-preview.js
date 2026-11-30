(() => {
    let expanded = null;

    function collapse(returnFocus = false) {
        if (!expanded) return;

        const { frame, toggle, image, sources } = expanded;
        frame.classList.remove("photo-expanded");
        toggle.setAttribute("aria-expanded", "false");
        frame.querySelector(".photo-close").remove();
        if (sources) image.setAttribute("srcset", sources);
        expanded = null;

        if (returnFocus) {
            toggle.focus({ preventScroll: true });
            toggle.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
    }

    function expand(frame, toggle, image) {
        collapse();
        const sources = image.getAttribute("srcset");
        expanded = { frame, toggle, image, sources };
        frame.classList.add("photo-expanded");
        toggle.setAttribute("aria-expanded", "true");
        // The src is the original photograph. Use it for the uncropped view.
        if (sources) image.removeAttribute("srcset");

        const close = document.createElement("button");
        close.type = "button";
        close.className = "photo-close";
        close.textContent = "×";
        close.setAttribute("aria-label", "Close photo preview");
        close.addEventListener("click", () => collapse(true));
        toggle.after(close);

        // Keep the beginning of a tall print within reach on short screens.
        const bounds = frame.getBoundingClientRect();
        if (bounds.top < 0 || bounds.top > window.innerHeight * 0.6) {
            frame.scrollIntoView({ block: "start", inline: "nearest" });
        }
    }

    for (const image of document.querySelectorAll(".story-print > img, .about-portrait > img, .intro-portrait > img")) {
        const frame = image.parentElement;
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "photo-toggle";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Photo preview: " + image.alt);
        image.before(toggle);
        toggle.append(image);
        toggle.addEventListener("click", () => {
            if (expanded?.frame === frame) collapse(true);
            else expand(frame, toggle, image);
        });
    }

    document.addEventListener("click", (event) => {
        if (expanded && !expanded.frame.contains(event.target)) collapse();
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && expanded) {
            event.preventDefault();
            collapse(true);
        }
    });
})();
