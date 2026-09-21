/* Private annotations: explicit saving, account-scoped drafts, safe text rendering. */
(function () {
    "use strict";
    const copy = {
        ru: {
            edit: "Моя заметка и статус", status: "Моя отметка", note: "Личная заметка", placeholder: "Что понравилось? Что нужно уточнить?",
            hint: "Видно только в твоём аккаунте. Отметка не подтверждает поступление или бронирование.",
            saved: "Сохранено", exploring: "Изучаю", contacted: "Связался", replied: "Получил ответ", chosen: "Выбрал",
            save: "Сохранить", saving: "Сохраняю…", done: "Сохранено в аккаунте", draft: "Есть несохранённые изменения", cancel: "Отменить изменения",
            failed: "Не удалось сохранить. Текст остался здесь — попробуй ещё раз.", missing: "Это сохранение уже удалено. Скопируй нужный текст перед обновлением страницы.",
            conflict: "Запись изменена в другой вкладке. Выбери, какой текст оставить; без твоего решения ничего не перезапишется.",
            latest: "Сохранённая версия", useLatest: "Взять сохранённую", useMine: "Оставить мой вариант", empty: "Без заметки",
            leave: "Есть несохранённая заметка. Выйти из аккаунта и потерять изменения?"
        },
        en: {
            edit: "My note and status", status: "My status", note: "Personal note", placeholder: "What do you like? What should you ask about?",
            hint: "Only visible in your account. A status does not confirm admission or a booking.",
            saved: "Saved", exploring: "Exploring", contacted: "Contacted", replied: "Reply received", chosen: "Chosen",
            save: "Save", saving: "Saving…", done: "Saved to your account", draft: "Unsaved changes", cancel: "Discard changes",
            failed: "Could not save. Your text is still here — please try again.", missing: "This item was deleted. Copy your text before reloading the page.",
            conflict: "This note changed in another tab. Choose which version to keep; nothing will be overwritten without your decision.",
            latest: "Saved version", useLatest: "Use saved version", useMine: "Keep my version", empty: "No note",
            leave: "You have an unsaved note. Sign out and discard the changes?"
        },
        jp: {
            edit: "自分のメモ・状況", status: "自分の状況", note: "個人メモ", placeholder: "気になる点や確認したいことを書いてみましょう。",
            hint: "自分のアカウントにだけ表示されます。状況の変更は入学や予約の確定を意味しません。",
            saved: "保存済み", exploring: "検討中", contacted: "問い合わせ済み", replied: "返信あり", chosen: "選択済み",
            save: "保存する", saving: "保存中…", done: "アカウントに保存しました", draft: "未保存の変更があります", cancel: "変更を取り消す",
            failed: "保存できませんでした。入力内容は残っています。もう一度お試しください。", missing: "この項目は削除されています。再読み込みする前にメモをコピーしてください。",
            conflict: "別のタブで更新されました。残したい内容を選んでください。選択するまで上書きされません。",
            latest: "保存されている内容", useLatest: "保存済みの内容を使う", useMine: "自分の入力を残す", empty: "メモなし",
            leave: "未保存のメモがあります。変更を破棄してログアウトしますか？"
        }
    };
    const statuses = ["saved", "exploring", "contacted", "replied", "chosen"];
    const drafts = new Map();
    let owner = null;
    const t = (key) => (copy[currentLanguage] || copy.ru)[key];
    const snapshot = (item) => ({ note: item.personalNote || "", status: statuses.includes(item.progressStatus) ? item.progressStatus : "saved", version: item.noteVersion || 0 });
    const dirty = (draft) => draft.note !== draft.base.note || draft.status !== draft.base.status;
    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    function sync(userId, items = []) {
        if (owner !== userId) { drafts.clear(); owner = userId; }
        const ids = new Set(items.map((item) => item.id));
        for (const id of drafts.keys()) if (!ids.has(id)) drafts.delete(id);
    }
    function reset() { drafts.clear(); owner = null; }
    function hasUnsaved() { return [...drafts.values()].some((draft) => dirty(draft) || draft.busy); }
    window.addEventListener("beforeunload", (event) => {
        if (!hasUnsaved()) return;
        event.preventDefault();
        event.returnValue = "";
    });

    function append(host, saved) {
        let draft = drafts.get(saved.id);
        if (!draft) {
            const base = snapshot(saved);
            draft = { base, note: base.note, status: base.status, open: false, busy: false };
            drafts.set(saved.id, draft);
        } else if (!dirty(draft) && !draft.busy && !draft.conflict) {
            draft.base = snapshot(saved);
            draft.note = draft.base.note;
            draft.status = draft.base.status;
        }
        const details = el("details", "saved-notes");
        details.dataset.savedNoteId = saved.id;
        details.open = draft.open;
        const summary = el("summary", "saved-notes-summary");
        const caption = el("span", "", t("edit"));
        const badge = el("span", "saved-notes-badge");
        summary.append(caption, badge);
        const form = el("form", "saved-notes-form");
        form.setAttribute("aria-label", `${t("edit")}: ${saved.title}`);
        const hint = el("p", "saved-notes-hint", t("hint"));
        hint.id = `saved-note-hint-${saved.id}`;
        const statusLabel = el("label", "account-field");
        const select = el("select");
        select.name = "progressStatus";
        for (const status of statuses) {
            if (saved.itemType === "video" && ["contacted", "replied"].includes(status) && status !== draft.status) continue;
            const option = el("option", "", t(status));
            option.value = status;
            select.append(option);
        }
        select.value = draft.status;
        statusLabel.append(el("span", "", t("status")), select);
        const noteLabel = el("label", "account-field");
        const textarea = el("textarea");
        textarea.name = "personalNote";
        textarea.rows = 4;
        textarea.maxLength = 2000;
        textarea.placeholder = t("placeholder");
        textarea.value = draft.note;
        textarea.setAttribute("aria-describedby", hint.id);
        noteLabel.append(el("span", "", t("note")), textarea);
        const counter = el("span", "saved-notes-counter");
        const feedback = el("p", "saved-notes-feedback");
        feedback.setAttribute("role", "status");
        const conflict = el("div", "saved-notes-conflict");
        const actions = el("div", "saved-notes-actions");
        const save = el("button", "btn btn-primary", t("save"));
        save.type = "submit";
        const cancel = el("button", "btn btn-outline", t("cancel"));
        cancel.type = "button";
        actions.append(save, cancel);
        form.append(hint, statusLabel, noteLabel, counter, feedback, conflict, actions);
        details.append(summary, form);
        host.append(details);

        function refresh() {
            badge.textContent = t(draft.base.status);
            badge.dataset.status = draft.base.status;
            badge.hidden = draft.base.status === "saved";
            counter.textContent = `${draft.note.length} / 2000`;
            feedback.textContent = draft.error ? t(draft.error) : draft.busy ? t("saving") : dirty(draft) ? t("draft") : draft.done ? t("done") : "";
            feedback.hidden = !feedback.textContent;
            feedback.setAttribute("role", draft.error ? "alert" : "status");
            form.setAttribute("aria-busy", String(draft.busy));
            select.disabled = textarea.disabled = draft.busy;
            save.disabled = draft.busy || !dirty(draft) || Boolean(draft.conflict) || draft.error === "missing";
            save.textContent = t(draft.busy ? "saving" : "save");
            cancel.disabled = draft.busy;
            cancel.hidden = !dirty(draft) || Boolean(draft.conflict);
            conflict.replaceChildren();
            conflict.hidden = !draft.conflict;
            if (draft.conflict) {
                const latest = snapshot(draft.conflict);
                const message = el("p", "", t("conflict"));
                message.setAttribute("role", "alert");
                conflict.append(message, el("strong", "", `${t("latest")} · ${t(latest.status)}`), el("p", "saved-notes-latest", latest.note || t("empty")));
                const choices = el("div", "saved-notes-actions");
                for (const [key, keepMine] of [["useLatest", false], ["useMine", true]]) {
                    const button = el("button", "btn btn-outline", t(key));
                    button.type = "button";
                    button.addEventListener("click", () => {
                        draft.base = latest;
                        if (!keepMine) { draft.note = latest.note; draft.status = latest.status; }
                        Object.assign(saved, draft.conflict);
                        draft.conflict = null;
                        draft.error = null;
                        textarea.value = draft.note;
                        select.value = draft.status;
                        refresh();
                        (keepMine ? save : textarea).focus();
                    });
                    choices.append(button);
                }
                conflict.append(choices);
            }
        }
        details.addEventListener("toggle", () => { draft.open = details.open; });
        const change = () => {
            draft.note = textarea.value;
            draft.status = select.value;
            draft.done = false;
            if (draft.error !== "missing") draft.error = null;
            refresh();
        };
        textarea.addEventListener("input", change);
        select.addEventListener("change", change);
        cancel.addEventListener("click", () => {
            draft.note = draft.base.note;
            draft.status = draft.base.status;
            textarea.value = draft.note;
            select.value = draft.status;
            draft.error = null;
            refresh();
            textarea.focus();
        });
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (save.disabled || !form.reportValidity()) return;
            const savingOwner = owner;
            draft.open = true;
            draft.busy = true;
            draft.error = null;
            refresh();
            try {
                const payload = await accountApi(`/api/saved-items/${encodeURIComponent(saved.id)}`, {
                    method: "PATCH", body: { personalNote: draft.note, progressStatus: draft.status, noteVersion: draft.base.version }
                });
                if (owner !== savingOwner || drafts.get(saved.id) !== draft) return;
                const item = accountState.savedItems.find((item) => item.id === saved.id);
                if (item) Object.assign(item, payload.savedItem);
                draft.base = snapshot(payload.savedItem);
                draft.note = draft.base.note;
                draft.status = draft.base.status;
                draft.done = true;
            } catch (error) {
                if (owner !== savingOwner || drafts.get(saved.id) !== draft) return;
                if (error.code === "SAVED_ITEM_CONFLICT" && error.savedItem) draft.conflict = error.savedItem;
                else draft.error = error.status === 404 ? "missing" : "failed";
            } finally {
                draft.busy = false;
                if (owner === savingOwner && drafts.get(saved.id) === draft) {
                    renderSavedItems();
                    const reopened = [...document.querySelectorAll("[data-saved-note-id]")].find((node) => node.dataset.savedNoteId === saved.id);
                    if (reopened) reopened.querySelector(draft.done ? "summary" : "textarea").focus();
                }
            }
        });
        refresh();
    }
    window.JSGSavedNotes = { append, sync, reset, hasUnsaved, confirmLeave: () => !hasUnsaved() || window.confirm(t("leave")) };
})();
