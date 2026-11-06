/* Presentation-only interactions. No account, financial or editorial data is changed. */
(function () {
    "use strict";
    const header = document.querySelector(".site-refresh .header");
    if (header?.hasAttribute("data-travel-chrome-owned")) return;
    const toggle = header?.querySelector(".site-menu-toggle");
    if (!header || !toggle) return;
    // Legacy pages share the same guide entry as the React header.
    const guideNav = header.querySelector('.nav a[href="guide.html"]') || document.createElement("a");
    guideNav.href = "guide.html";
    if (!guideNav.parentElement) header.querySelector('.nav a[href="videos.html"]')?.before(guideNav);
    const guideLabels = { ru: "Гид", en: "Guide", jp: "ガイド" };
    const syncGuideLabel = () => { guideNav.textContent = guideLabels[document.documentElement.lang === "ja" ? "jp" : document.documentElement.lang] || guideLabels.ru; };
    syncGuideLabel();
    window.addEventListener("languageChanged", syncGuideLabel);
    const mobile = window.matchMedia?.("(max-width: 1240px)");
    const syncScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 16);
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    const text = (key) => window.appI18n?.t(key) || key;
    function syncLabel() {
        const open = toggle.getAttribute("aria-expanded") === "true";
        const label = toggle.querySelector("[data-i18n]");
        label.dataset.i18n = open ? "uiCloseMenu" : "uiMenu";
        label.textContent = text(label.dataset.i18n);
    }
    function setMenu(open, restoreFocus = false) {
        header.classList.toggle("is-menu-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        syncLabel();
        if (restoreFocus) toggle.focus();
    }
    toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
    header.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { event.preventDefault(); setMenu(false, true); }
    });
    document.addEventListener("click", (event) => {
        if (!header.contains(event.target)) setMenu(false);
        else if (event.target.closest(".nav a")) setMenu(false);
    });
    // Pointer focus happens before click. Collapsing the menu on pointer focusout
    // can move the intended target away before release and swallow the first tap.
    let pointerActive = false;
    document.addEventListener("pointerdown", () => { pointerActive = true; }, true);
    document.addEventListener("pointerup", () => { pointerActive = false; }, true);
    document.addEventListener("pointercancel", () => { pointerActive = false; }, true);
    header.addEventListener("focusout", (event) => { if (!pointerActive && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false); });
    mobile?.addEventListener("change", () => setMenu(false));
    window.addEventListener("languageChanged", syncLabel);
    header.classList.add("menu-ready");

    function revealAnchor() {
        let id;
        try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
        const target = document.getElementById(id);
        if (!target) return;
        target.querySelectorAll("details[data-reveal-anchor]").forEach((details) => { details.open = true; });
        let parent = target.parentElement;
        while (parent) { if (parent.tagName === "DETAILS") parent.open = true; parent = parent.parentElement; }
    }
    document.querySelectorAll('a[href="#tripBudgetCalculator"]').forEach((link) => link.addEventListener("click", () => {
        const details = document.getElementById("tripBudgetDetails");
        if (details) details.open = true;
    }));
    window.addEventListener("hashchange", revealAnchor);
    revealAnchor();
    // Expose the selected language to assistive technology.
    document.querySelectorAll(".lang-btn").forEach((button) => button.setAttribute("aria-pressed", String(button.classList.contains("active"))));
    window.addEventListener("languageChanged", () => document.querySelectorAll(".lang-btn").forEach((button) => button.setAttribute("aria-pressed", String(button.classList.contains("active")))));
})();
