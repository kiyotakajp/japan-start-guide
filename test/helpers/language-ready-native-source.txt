/* Legacy pages signal readiness only after their final translation/render script. */
(function () {
    function ready() {
        const language = window.appI18n?.getLanguage?.() || (document.documentElement.lang === "ja" ? "jp" : document.documentElement.lang);
        window.dispatchEvent(new CustomEvent("jsg:language-ready", { detail: { language } }));
    }
    window.addEventListener("pageshow", event => {
        if (!event.persisted) return;
        let language;
        try { language = localStorage.getItem("siteLanguage"); } catch { /* Retain in-memory language. */ }
        if (["ru", "en", "jp"].includes(language) && window.appI18n?.getLanguage?.() !== language) window.appI18n?.changeLanguage?.(language);
        ready();
    });
    ready();
})();
