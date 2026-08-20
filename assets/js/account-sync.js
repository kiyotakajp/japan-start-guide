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
        saveItem(item) {
            return request("/api/saved-items", { method: "POST", body: JSON.stringify(item) });
        },
        removeItem(itemType, itemKey) {
            const query = new URLSearchParams({ itemType, itemKey });
            return request(`/api/saved-items?${query}`, { method: "DELETE" });
        }
    });
})();
