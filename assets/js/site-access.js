(() => {
    "use strict";
    const login = document.getElementById("accessLogin");
    if (!login) return;
    const recovery = document.getElementById("accessRecovery"), reset = document.getElementById("accessReset");
    const status = document.getElementById("accessStatus"), details = document.getElementById("ownerAccess");
    let busy = false;
    function show(form) {
        for (const candidate of [login, recovery, reset]) candidate.hidden = candidate !== form;
        status.textContent = "";
        form.querySelector("input").focus();
    }
    async function submit(form, path, data, done) {
        if (busy) return;
        busy = true;
        const buttons = [...details.querySelectorAll("button")];
        buttons.forEach(button => { button.disabled = true; });
        status.textContent = "Подождите…";
        try {
            const response = await fetch(path, { method: "POST", credentials: "same-origin", cache: "no-store",
                headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
            const payload = await response.json().catch(() => ({}));
            if (!response.ok) {
                const code = payload.error?.code;
                status.textContent = response.status === 429 ? "Слишком много попыток. Попробуйте позже."
                    : code === "RESET_TOKEN_INVALID" ? "Ссылка недействительна или истекла. Запросите новую ссылку."
                    : code === "VALIDATION_ERROR" ? "Проверьте заполнение полей. Пароль должен содержать от 12 символов."
                    : [401,403].includes(response.status) ? "Не удалось войти. Проверьте данные аккаунта владельца."
                    : "Сейчас не удалось выполнить запрос. Попробуйте ещё раз.";
                return;
            }
            done(payload);
        } catch { status.textContent = "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз."; }
        finally { busy = false; buttons.forEach(button => { button.disabled = false; }); form.querySelectorAll('input[type="password"]').forEach(input => { input.value = ""; }); }
    }
    login.addEventListener("submit", event => {
        event.preventDefault();
        const fields = new FormData(login);
        submit(login, "/api/auth/login", { email: fields.get("email"), password: fields.get("password") }, () => { location.assign("/index.html"); });
    });
    recovery.addEventListener("submit", event => {
        event.preventDefault();
        submit(recovery, "/api/auth/password-reset/request", { email: new FormData(recovery).get("email") }, () => {
            status.textContent = "Если это подтверждённый аккаунт владельца, на почту придёт ссылка. Проверьте также папку «Спам».";
        });
    });
    reset.addEventListener("submit", event => {
        event.preventDefault();
        const fields = new FormData(reset), password = fields.get("password"), passwordConfirm = fields.get("passwordConfirm");
        if (password !== passwordConfirm) { status.textContent = "Пароли не совпадают."; return; }
        submit(reset, "/api/auth/password-reset/complete", { password, passwordConfirm }, () => {
            history.replaceState(null, "", "/account.html"); show(login); status.textContent = "Пароль изменён. Войдите с новым паролем.";
        });
    });
    document.getElementById("showRecovery").addEventListener("click", () => show(recovery));
    document.querySelectorAll("[data-show-login]").forEach(button => button.addEventListener("click", () => show(login)));
    const resetState = new URLSearchParams(location.search).get("reset");
    if (resetState) {
        details.open = true; show(resetState === "1" ? reset : recovery);
        if (resetState !== "1") status.textContent = "Ссылка недействительна или истекла. Запросите новую ссылку.";
    }
})();
