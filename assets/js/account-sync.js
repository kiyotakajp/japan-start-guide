(function () {
    let csrfToken = "";
    let limitNotice = null;
    const limitCopy = {
        ru: ["В аккаунте уже 500 сохранений. Удали ненужное, чтобы добавить новое. Текущие записи не изменены.", "Открыть сохранения", "Закрыть"],
        en: ["Your account has 500 saved items. Remove an unused item to add another. Existing items are unchanged.", "Open saved items", "Dismiss"],
        jp: ["保存項目が500件に達しています。不要な項目を削除してから追加してください。既存の項目は変更されていません。", "保存項目を開く", "閉じる"]
    };
    function showLimitNotice() {
        if (!limitNotice) {
            limitNotice = document.createElement("aside");
            limitNotice.className = "account-sync-notice";
            limitNotice.setAttribute("role", "alert");
        }
        // A modal dialog lives above the page's stacking contexts. Keep its
        // feedback in that same top layer, including for keyboard users.
        const dialog = document.querySelector("dialog[open]");
        if (limitNotice.parentElement !== (dialog || document.body)) {
            (dialog || document.body).append(limitNotice);
            if (dialog) dialog.addEventListener("close", () => {
                if (limitNotice?.parentElement === dialog) document.body.append(limitNotice);
            }, { once: true });
        }
        const copy = limitCopy[window.appI18n?.getLanguage()] || limitCopy.ru;
        const message = document.createElement("p"); message.textContent = copy[0];
        const link = document.createElement("a"); link.href = "account.html#saved"; link.textContent = copy[1];
        const close = document.createElement("button"); close.type = "button"; close.textContent = copy[2];
        close.addEventListener("click", () => { limitNotice.remove(); limitNotice = null; });
        limitNotice.replaceChildren(message, link, close);
    }
    window.addEventListener("languageChanged", () => { if (limitNotice) showLimitNotice(); });
    const sessionReady = fetch("/api/auth/me", {
        credentials: "same-origin",
        headers: { Accept: "application/json" }
    })
        .then(async (response) => {
            if (!response.ok) return false;
            const payload = await response.json();
            csrfToken = payload.csrfToken || "";
            return Boolean(csrfToken);
        })
        .catch(() => false);

    async function request(path, options) {
        if (!(await sessionReady)) return false;
        const response = await fetch(path, {
            ...options,
            credentials: "same-origin",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken,
                ...(options.headers || {})
            }
        });
        if (!response.ok) {
            const payload = await response.json().catch(() => ({}));
            if (payload.error?.code === "SAVED_LIMIT_REACHED") showLimitNotice();
        }
        return response.ok;
    }

    async function findPersonalRoute(goal) {
            if (!(await sessionReady)) return null;
            let cursor = null;
            const visited = new Set();
            do {
                const response = await fetch(`/api/saved-items${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`, { credentials: "same-origin", headers: { Accept: "application/json" } });
                if (!response.ok) throw new Error("Saved route unavailable");
                const payload = await response.json();
                const route = payload.savedItems?.find((item) => item.itemType === "route" && item.itemKey === `personal:${goal}`);
                if (route) return route;
                cursor = payload.nextCursor || null;
                if (visited.has(cursor)) break;
                visited.add(cursor);
            } while (cursor);
            return null;
    }
    window.JapanStartAccount = Object.freeze({
        ready: sessionReady,
        findPersonalRoute,
        async loadPersonalRoute(goal) { return (await findPersonalRoute(goal))?.metadata?.answers || null; },
        async saveConfirmedTrip(item, expectedRoute) {
            if (!(await sessionReady)) return {ok:false,code:"AUTH_REQUIRED"};
            const response = await fetch("/api/saved-items", {method:"POST",credentials:"same-origin",headers:{Accept:"application/json","Content-Type":"application/json","X-CSRF-Token":csrfToken},body:JSON.stringify({...item,expectedRoute})});
            const payload = await response.json().catch(() => ({}));
            return {ok:response.ok,code:payload.error?.code || ""};
        },
        saveItem(item) {
            return request("/api/saved-items", { method: "POST", body: JSON.stringify(item) });
        },
        saveChecklistItems(items) {
            return request("/api/checklist-items/import", { method: "POST", body: JSON.stringify({ items }) });
        },
        removeItem(itemType, itemKey) {
            const query = new URLSearchParams({ itemType, itemKey });
            return request(`/api/saved-items?${query}`, { method: "DELETE" });
        }
    });
})();
