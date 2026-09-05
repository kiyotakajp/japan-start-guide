(function () {
    let csrfToken = "";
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
        return response.ok;
    }

    window.JapanStartAccount = Object.freeze({
        ready: sessionReady,
        async loadPersonalRoute(goal) {
            if (!(await sessionReady)) return null;
            const response = await fetch("/api/saved-items", { credentials: "same-origin", headers: { Accept: "application/json" } });
            if (!response.ok) throw new Error("Saved route unavailable");
            const payload = await response.json();
            return payload.savedItems?.find((item) => item.itemType === "route" && item.itemKey === `personal:${goal}`)?.metadata?.answers || null;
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
