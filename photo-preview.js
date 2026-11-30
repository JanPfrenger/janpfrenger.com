(() => {
    const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
    const neighbors = document.querySelectorAll("main figure, main h1, main h2, main h3, main p, main a, .site-header, .site-footer");
    const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

    // Limit growth to the space around this print. The resting figure keeps its grid slot.
    function fit(frame) {
        const box = frame.getBoundingClientRect();
        const page = document.documentElement;
        const room = {
            left: Math.min(6, box.left), right: Math.max(page.clientWidth - 6, box.right),
            top: box.top < 5 ? 5 - window.scrollY : 5,
            bottom: box.bottom > window.innerHeight - 5 ? page.scrollHeight - window.scrollY - 5 : window.innerHeight - 5
        };
        const range = document.createRange();
        for (const neighbor of neighbors) {
            if (neighbor === frame || frame.contains(neighbor) || neighbor.contains(frame)) continue;
            range.selectNodeContents(neighbor);
            const other = neighbor.matches("figure") ? neighbor.getBoundingClientRect() : range.getBoundingClientRect();
            if (!other.width || !other.height) continue;
            const horizontal = Math.max(box.left - other.right, other.left - box.right);
            const vertical = Math.max(box.top - other.bottom, other.top - box.bottom);
            // For a diagonal neighbor, keep clear along whichever axis has more room.
            if (horizontal >= 0 && horizontal / box.width > vertical / box.height) {
                if (other.right <= box.left) room.left = Math.max(room.left, Math.min(box.left, other.right + 3));
                else room.right = Math.min(room.right, Math.max(box.right, other.left - 3));
            } else if (vertical >= 0) {
                if (other.bottom <= box.top) room.top = Math.max(room.top, Math.min(box.top, other.bottom + 3));
                else room.bottom = Math.min(room.bottom, Math.max(box.bottom, other.top - 3));
            }
        }

        const scale = Math.min(desktop.matches ? 1.48 : 1.24, (room.right - room.left) / box.width,
            (room.bottom - room.top) / box.height);
        const extraX = box.width * (scale - 1) / 2;
        const extraY = box.height * (scale - 1) / 2;
        const side = box.left + box.width / 2 < page.clientWidth / 2 ? -1 : 1;
        const outward = desktop.matches ? side * extraX : 0;
        const dx = clamp(outward, room.left - box.left + extraX, room.right - box.right - extraX);
        const dy = clamp(0, room.top - box.top + extraY, room.bottom - box.bottom - extraY);
        frame.style.setProperty("--print-scale", scale);
        frame.style.setProperty("--print-shift", dx + "px " + dy + "px");
    }

    let active = null;
    let returning = null;
    function collapse() {
        if (!active) return;
        const { frame, toggle, image, sources } = active;
        active = null;
        if (frame.contains(document.activeElement)) toggle.focus({ preventScroll: true });
        toggle.setAttribute("aria-expanded", "false");
        frame.classList.remove("print-enlarged");
        if (sources) image.setAttribute("srcset", sources);
        returning = frame;
    }

    function expand(frame, toggle, image) {
        collapse();
        // A second click can arrive before the previous print has finished settling.
        if (returning) {
            for (const animation of returning.getAnimations()) animation.finish();
            returning = null;
        }
        fit(frame);
        active = { frame, toggle, image, sources: image.getAttribute("srcset") };
        frame.classList.add("print-enlarged");
        toggle.setAttribute("aria-expanded", "true");
        image.removeAttribute("srcset");
    }

    for (const image of document.querySelectorAll(".story-print > img, .about-portrait > img, .intro-portrait > img")) {
        const frame = image.parentElement;
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "photo-toggle";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", image.alt);
        image.before(toggle);
        toggle.append(image);
        // The small and original files can differ by a rounding pixel in their aspect ratios.
        frame.style.setProperty("--photo-ratio", image.getAttribute("width") + " / " + image.getAttribute("height"));
        frame.classList.add("zoomable-print");

        frame.addEventListener("click", () => {
            if (active?.frame === frame) collapse();
            else expand(frame, toggle, image);
        });
    }

    document.addEventListener("click", event => {
        if (active && !active.frame.contains(event.target)) collapse();
    });
    document.addEventListener("keydown", event => {
        if (active && event.key === "Escape") {
            event.preventDefault();
            collapse();
        }
    });
    document.addEventListener("focusin", event => {
        if (active && !active.frame.contains(event.target)) collapse();
    });
    window.addEventListener("resize", collapse);
})();
