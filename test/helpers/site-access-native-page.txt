// Static shell only: no account data, email address, requested URL or token is interpolated.
export const privateAccessPage = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><title>Технические работы — Japan Start Guide</title>
<link rel="stylesheet" href="/assets/css/site-access.css"><script src="/assets/js/site-access.js" defer></script></head>
<body><main class="access-card">
<p class="brand">JAPAN START GUIDE</p>
<div class="access-symbol" aria-hidden="true">↗</div>
<p class="eyebrow">Вернёмся с обновлениями</p>
<h1>Технические работы</h1>
<p class="intro">Сейчас сайт закрыт на доработку. Спасибо за участие в тестировании: мы разбираем ваши замечания и делаем планирование поездки удобнее.</p>
<p class="note">Данные аккаунтов не удалены. О следующем открытии сообщим отдельно.</p>
<details id="ownerAccess"><summary>Вход владельца</summary>
<p class="form-hint">На время доработки доступ есть только у аккаунта владельца.</p>
<form id="accessLogin"><label>Email<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
<label>Пароль<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
<button type="submit">Войти на сайт</button><button type="button" class="text-button" id="showRecovery">Забыли пароль?</button></form>
<form id="accessRecovery" hidden><label>Email владельца<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
<button type="submit">Отправить ссылку</button><button type="button" class="text-button" data-show-login>Назад ко входу</button></form>
<form id="accessReset" hidden><label>Новый пароль<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>
<label>Повторите пароль<input name="passwordConfirm" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>
<p class="form-hint">От 12 символов. После смены пароля нужно войти заново.</p>
<button type="submit">Сохранить пароль</button><button type="button" class="text-button" data-show-login>Назад ко входу</button></form>
<p id="accessStatus" role="status" aria-live="polite"></p></details>
<noscript><p>Для входа владельца необходимо включить JavaScript.</p></noscript>
</main></body></html>`;
