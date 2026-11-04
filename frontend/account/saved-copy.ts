import type {Language} from '../lib/preferences';
export const savedNoteCopy = {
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
    } as const;
export const savedSmallCopy={ru:{guides:'Памятки',guide:'Памятка',hsp:'Сохранённый расчёт HSP',updated:'Обновлено'},en:{guides:'Guides',guide:'Guide',hsp:'Saved HSP calculation',updated:'Updated'},jp:{guides:'ガイド',guide:'ガイド',hsp:'保存したHSP計算',updated:'更新日時'}} as const;
export type NoteCopy=typeof savedNoteCopy[Language];

