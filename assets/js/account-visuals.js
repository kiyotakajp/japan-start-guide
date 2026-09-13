/* Read-only presentation helpers. Images come only from this local allowlist. */
(function (root) {
    "use strict";
    const cities = new Set(["tokyo", "kyoto", "osaka", "fukuoka", "sapporo", "okinawa", "nara", "kanazawa", "hiroshima", "hakone"]);
    function cityImage(city, className = "account-city-image") {
        const key = typeof city === "string" ? city.trim().toLowerCase() : "";
        if (!cities.has(key)) return null;
        const image = document.createElement("img");
        image.className = className;
        image.src = `assets/images/travel/${key}-card.webp`;
        image.alt = ""; image.width = 1200; image.height = 800;
        image.loading = "lazy"; image.decoding = "async";
        return image;
    }
    function steps(completed) {
        const rail = document.createElement("div"); rail.className = "account-step-rail";
        rail.setAttribute("aria-hidden", "true");
        const next = completed.findIndex(value => value === false);
        completed.forEach((value, index) => {
            const step = document.createElement("span");
            step.textContent = value ? "✓" : String(index + 1).padStart(2, "0");
            step.dataset.state = value ? "done" : index === next ? "next" : "pending";
            rail.append(step);
        });
        return rail;
    }
    root.JSGAccountVisuals = Object.freeze({cityImage, steps});
})(globalThis);
