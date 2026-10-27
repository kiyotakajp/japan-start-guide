/* Private admissions workflow: stages are self-reported, not school decisions. */
(() => {
    "use strict";
    const stages = Object.freeze(["choosing", "contacted", "conditions", "submitted", "response"]);
    const copy = {
        ru: {
            title:"Моё поступление", description:"От выбора школы до ответа на заявку — все твои поступления в одном месте.",
            hero:"От интереса — к поступлению", intro:"Отслеживай каждую школу отдельно. Маршрут, бюджет и прежние заметки не меняются.",
            disclaimer:"Это твои личные отметки, не подтверждение от школы. «Получил ответ» не означает зачисление. Даты, требования и результат уточняй у школы.",
            add:"Добавить школу", fromSaved:"Взять школу из маршрута или сохранений", choose:"Выбери школу", manual:"Добавить другую школу вручную", sourceHint:"Школа и город подставятся в черновик. Сохранение — только по кнопке; прежние заметки и статусы не переносятся.",
            loading:"Загружаем поступления…", loadError:"Не удалось загрузить поступления. Данные не удалены — попробуй ещё раз.", retry:"Попробовать снова", refresh:"Обновить список", empty:"Пока нет поступлений", emptyHint:"Добавь языковую школу, колледж или университет — из маршрута, сохранений или вручную.",
            schoolName:"Школа / колледж / университет", city:"Город / кампус", program:"Программа / набор", schoolUrl:"Сайт школы (HTTPS, необязательно)", official:"Открыть сайт школы ↗", stage:"Этап поступления",
            choosing:"Выбираю", contacted:"Написал в школу", conditions:"Получил условия", submitted:"Подал документы", response:"Получил ответ",
            deadlineDate:"Подтверждённый дедлайн школы", deadlineSource:"Откуда известен дедлайн", deadlineHint:"Не подставляем срок из даты приезда. Заполни только после проверки у школы; укажи страницу или дату письма. Если срок неизвестен — оставь пустым.",
            deadlineSourceHint:"Например: письмо приёмной комиссии от 25.10.2026", nextAction:"Мой следующий шаг", nextActionDate:"Когда сделать следующий шаг", notes:"Заметки", privacy:"Не вводи пароли, номера паспортов или банковские данные. Файлы документов сюда не загружаются. До сохранения черновик только в этой вкладке; сохранённые карточки доступны в аккаунте.",
            save:"Сохранить карточку", saving:"Сохраняем…", cancel:"Отменить", edit:"Изменить", remove:"Удалить", deleteConfirm:"Удалить только эту карточку поступления? Маршруты, сохранённая школа, заметки и задачи останутся.", discard:"Отменить несохранённые изменения в этой карточке?", newTitle:"Новое поступление", editTitle:"Изменить поступление", saved:"Карточка сохранена в аккаунте.", deleted:"Карточка поступления удалена. Остальные данные не изменены.",
            error:"Не удалось сохранить. Черновик остался на экране — проверь данные и попробуй снова.", conflict:"Карточка изменилась в другой вкладке или была удалена. Твой черновик сохранён на экране. Скопируй нужный текст, затем нажми «Загрузить сохранённую версию», чтобы продолжить. Автоматической перезаписи нет.", reload:"Загрузить сохранённую версию", reloadConfirm:"Загрузить список с сервера и отказаться от текущего черновика?", limit:"В аккаунте уже 100 поступлений. Удали ненужную карточку, чтобы добавить новую.",
            all:"Все этапы", search:"Найти школу, программу или заметку", noMatches:"По этим условиям ничего не найдено.", count:"Карточек: {count} / 100", ownStep:"Следующий шаг", suggestedStep:"Предлагаемый следующий шаг", noDeadline:"Дедлайн ещё не подтверждён", noDate:"Дата не назначена", past:"Срок прошёл — проверь у школы", today:"Сегодня", stepOverdue:"Дата твоего шага прошла", confirmedBy:"Источник: {source}", guide:"Гид по поступлению ↗", flow:"Этапы подготовки · JASSO ↗", noReminders:"Даты видны здесь. Email- и push-напоминания не отправляются.", updated:"Изменено: {date}",
            suggested:["Сравни требования и запроси условия у школы.","Уточни, когда ждать ответ, и проверь входящие.","Проверь документы, экзамены, оплату и подтверждённый срок подачи.","Уточни, что документы получены, и дальнейший порядок отбора.","Запиши результат и дальнейшие инструкции школы."],
        },
        en: {
            title:"My applications", description:"Track every school, from your shortlist to its response.", hero:"From interest to application", intro:"Track each institution separately. Your route, budget and existing notes stay unchanged.", disclaimer:"These are your own records, not school confirmations. “Response received” does not mean admission. Confirm dates, requirements and results with the institution.",
            add:"Add a school", fromSaved:"Use a school from a route or saved items", choose:"Choose a school", manual:"Add another school manually", sourceHint:"School and city fill a draft. Only Save writes a card; existing notes and statuses are not imported.", loading:"Loading applications…", loadError:"Applications could not be loaded. Nothing was deleted — try again.", retry:"Try again", refresh:"Refresh list", empty:"No applications yet", emptyHint:"Add a language school, college or university from a saved route, saved items or manually.",
            schoolName:"School / college / university", city:"City / campus", program:"Programme / intake", schoolUrl:"School website (HTTPS, optional)", official:"Open school website ↗", stage:"Application stage", choosing:"Choosing", contacted:"Contacted school", conditions:"Conditions received", submitted:"Documents submitted", response:"Response received",
            deadlineDate:"School-confirmed deadline", deadlineSource:"Where the deadline was confirmed", deadlineHint:"We do not infer deadlines from your arrival date. Enter only after checking with the school, with a page or email date. Leave unknown dates blank.", deadlineSourceHint:"For example: admissions email dated 25 October 2026", nextAction:"My next step", nextActionDate:"When to take my next step", notes:"Notes", privacy:"Do not enter passwords, passport numbers or bank details. No document uploads. Unsaved drafts stay in this tab; saved cards are available in your account.",
            save:"Save application", saving:"Saving…", cancel:"Cancel", edit:"Edit", remove:"Delete", deleteConfirm:"Delete only this application card? Your routes, saved school, notes and tasks will remain.", discard:"Discard unsaved changes to this card?", newTitle:"New application", editTitle:"Edit application", saved:"Application saved to your account.", deleted:"Application deleted. Other data is unchanged.", error:"Could not save. Your draft is still on screen — check the fields and try again.", conflict:"This card changed in another tab or was deleted. Your draft remains on screen. Copy any needed text, then choose “Load saved version” to continue. Nothing is overwritten automatically.", reload:"Load saved version", reloadConfirm:"Load the list from the server and discard the current draft?", limit:"You already have 100 applications. Remove an unused card to add another.",
            all:"All stages", search:"Find a school, programme or note", noMatches:"No applications match these filters.", count:"Applications: {count} / 100", ownStep:"Next step", suggestedStep:"Suggested next step", noDeadline:"Deadline not confirmed yet", noDate:"No date set", past:"Deadline passed — check with the school", today:"Today", stepOverdue:"Your next-step date has passed", confirmedBy:"Source: {source}", guide:"Admissions guide ↗", flow:"Preparation steps · JASSO ↗", noReminders:"Dates are displayed here. Email and push reminders are not sent.", updated:"Updated: {date}", suggested:["Compare requirements and request details from the school.","Check when to expect a response and watch your inbox.","Check documents, exams, payments and the confirmed application deadline.","Confirm receipt of your documents and the next selection steps.","Record the result and the school’s next instructions."],
        },
        jp: {
            title:"出願の進み具合", description:"学校選びから回答まで、学校ごとの進み具合を管理します。", hero:"興味を、次の一歩へ", intro:"学校ごとに記録します。既存のルート・予算・メモは変更しません。", disclaimer:"学校の確認情報ではなく、自分で付けた記録です。「回答あり」は合格を意味しません。日程・条件・結果は学校に確認してください。",
            add:"学校を追加", fromSaved:"保存ルート・保存項目から学校を選ぶ", choose:"学校を選択", manual:"別の学校を手入力", sourceHint:"学校と都市を下書きに反映します。保存ボタンでのみ登録し、既存のメモや進捗は引き継ぎません。", loading:"出願情報を読み込み中…", loadError:"読み込めませんでした。データは削除されていません。再試行してください。", retry:"再試行", refresh:"一覧を更新", empty:"出願の記録はまだありません", emptyHint:"保存ルート・保存項目または手入力で、日本語学校・専門学校・大学を追加してください。",
            schoolName:"学校・専門学校・大学", city:"都市・キャンパス", program:"課程・入学時期", schoolUrl:"学校のウェブサイト（HTTPS・任意）", official:"学校サイトを開く ↗", stage:"出願の段階", choosing:"検討中", contacted:"学校に連絡済み", conditions:"条件を確認済み", submitted:"書類を提出済み", response:"回答あり",
            deadlineDate:"学校に確認した出願期限", deadlineSource:"期限を確認した情報源", deadlineHint:"来日日から期限を自動計算しません。学校に確認し、ページ名やメールの日付を記録してください。不明な日付は空欄にします。", deadlineSourceHint:"例：2026年10月25日の入試担当メール", nextAction:"自分の次の行動", nextActionDate:"次の行動をする日", notes:"メモ", privacy:"パスワード・旅券番号・銀行情報は入力しないでください。書類のアップロードはありません。未保存の下書きはこのタブ内のみ、保存後はアカウントで利用できます。",
            save:"出願の記録を保存", saving:"保存中…", cancel:"キャンセル", edit:"編集", remove:"削除", deleteConfirm:"この出願カードのみ削除しますか？ルート・学校の保存・既存メモ・タスクは残ります。", discard:"このカードの未保存の変更を破棄しますか？", newTitle:"出願の記録を追加", editTitle:"出願の記録を編集", saved:"アカウントに保存しました。", deleted:"出願カードを削除しました。他のデータは変更していません。", error:"保存できませんでした。下書きは画面に残っています。入力を確認し、再試行してください。", conflict:"別のタブで変更されたか、削除されたカードです。下書きは画面に残っています。必要な内容をコピーし、「保存済みの内容を読み込む」で続けてください。自動上書きはしません。", reload:"保存済みの内容を読み込む", reloadConfirm:"一覧を読み直し、現在の下書きを破棄しますか？", limit:"出願の記録は100件までです。不要なカードを削除してから追加してください。",
            all:"すべての段階", search:"学校・課程・メモを検索", noMatches:"条件に一致する記録はありません。", count:"記録：{count} / 100", ownStep:"次の行動", suggestedStep:"次の行動のヒント", noDeadline:"期限は未確認", noDate:"日付は未設定", past:"期限を過ぎています。学校に確認", today:"今日", stepOverdue:"自分で設定した行動日を過ぎています", confirmedBy:"情報源：{source}", guide:"入学準備ガイド ↗", flow:"準備の流れ・JASSO ↗", noReminders:"日付はこの画面に表示します。メール・プッシュ通知は送信しません。", updated:"更新：{date}", suggested:["条件を比較し、学校に資料を請求しましょう。","返答の時期を確認し、受信メールを確認しましょう。","書類・試験・支払いと確認済みの出願期限を確認しましょう。","書類の到着と今後の選考手順を確認しましょう。","結果と学校からの次の案内を記録しましょう。"],
        }
    };
    const words = lang => copy[lang] || copy.ru;
    function https(value) {
        try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && url.href.length <= 2048 ? url.href : ""; }
        catch { return ""; }
    }
    const blank = () => ({schoolName:"",city:"",program:"",schoolUrl:"",stage:"choosing",deadlineDate:null,deadlineSource:"",nextAction:"",nextActionDate:null,notes:""});
    function suggestions(saved, catalog, schools) {
        const found = [], seen = new Set();
        const add = value => {
            if (!value.schoolName || seen.has(`${value.schoolName}\n${value.city}`)) return;
            seen.add(`${value.schoolName}\n${value.city}`); found.push({...blank(),...value,schoolUrl:https(value.schoolUrl)});
        };
        for (const item of saved) {
            for (const stage of window.JSGSchoolNeighborhood?.stages(item,catalog,schools) || []) add({schoolName:stage.name,city:stage.city,schoolUrl:stage.official});
            if (item.itemType === "school") add({schoolName:String(item.title || "").slice(0,180),city:String(item.metadata?.city || "").slice(0,120),schoolUrl:item.metadata?.url});
        }
        return found;
    }
    const match = (card, query, stage) => (!stage || card.details.stage === stage) &&
        [card.details.schoolName,card.details.city,card.details.program,card.details.notes,card.details.nextAction].join(" ").toLocaleLowerCase().replace(/ё/g,"е").includes(query.trim().toLocaleLowerCase().replace(/ё/g,"е"));
    window.JSGAdmissions = Object.freeze({stages,copy:words,https,blank,suggestions,match});
})();
