(function () {
    try {
        const theme = localStorage.getItem("siteTheme") === "dark" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", theme);
    } catch {
        document.documentElement.setAttribute("data-theme", "light");
    }

    // This head script runs before the first body paint. Keep the usable RU HTML
    // as a fallback, but do not expose it while a saved EN/JP choice is restored.
    const html = document.documentElement;
    const valid = value => ["ru", "en", "jp"].includes(value);
    const actual = () => html.lang === "ja" ? "jp" : html.lang;
    const preferred = fallback => {
        try { const value = localStorage.getItem("siteLanguage"); return valid(value) ? value : "ru"; }
        catch { return fallback; }
    };
    const copy = {
        ru: ["Готовим страницу…", "Не удалось закончить подготовку страницы. Можно открыть исходную версию; сохранённые ответы останутся на месте.", "Показать исходную страницу"],
        en: ["Preparing your page…", "The page has not finished loading. You can open the original version; your saved answers will remain unchanged.", "Show the original page"],
        jp: ["ページを準備しています…", "ページの読み込みが完了していません。元の表示を開くこともできます。保存済みの回答は変更されません。", "元のページを表示"]
    };
    let desired = preferred("ru"), timer, observer, status, failed = false;
    function reveal() {
        clearTimeout(timer); observer?.disconnect();
        delete html.dataset.languagePending;
        status?.remove(); status = null;
    }
    function showStatus() {
        if (!document.body || !html.hasAttribute("data-language-pending")) return;
        if (!status) {
            status = document.createElement("section"); status.className = "language-startup";
            status.lang = desired === "jp" ? "ja" : desired;
            const text = document.createElement("p"); text.setAttribute("role", "status");
            const fallback = document.createElement("button"); fallback.type = "button";
            fallback.addEventListener("click", reveal);
            status.append(text, fallback); document.body.append(status);
        }
        const text = copy[desired];
        status.firstElementChild.textContent = text[failed ? 1 : 0];
        status.lastElementChild.textContent = text[2]; status.lastElementChild.hidden = !failed;
        observer?.disconnect();
    }
    function begin(language) {
        reveal(); desired = language; failed = false;
        html.dataset.languagePending = desired;
        // Body may not exist yet: expose a localized status even if a later
        // synchronous script stalls, rather than leaving an empty screen.
        observer = new MutationObserver(showStatus);
        observer.observe(html, { childList: true }); showStatus();
        timer = setTimeout(() => { failed = true; showStatus(); }, 8000);
    }
    window.addEventListener("jsg:language-ready", event => {
        if (!html.hasAttribute("data-language-pending")) return;
        const language = event.detail?.language;
        if (valid(language) && language === preferred(desired) && actual() === language) reveal();
    });
    window.addEventListener("pageshow", event => {
        if (!event.persisted) return;
        const language = preferred(desired);
        if (actual() !== language) begin(language); else reveal();
    });
    window.addEventListener("pagehide", () => clearTimeout(timer));
    if (desired !== "ru") begin(desired);
})();
