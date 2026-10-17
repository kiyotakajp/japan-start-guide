/* Explicit calculator -> account save. Opening the page never writes account data. */
(function () {
    "use strict";
    const root = document.getElementById("tripBudgetCalculator"), account = window.JapanStartAccount;
    if (!root || !account || !window.JSGTravelCalculator || !window.JSGTripPlan) return;
    const copy = {
        ru: {save:"Сохранить поездку в кабинет", busy:"Проверяю и сохраняю…", hint:"Даты, маршрут, люди и расчёт будут доступны с другого устройства. Накопления и операции не меняются.", review:"Сохранить поездку?", replace:"Обновить поездку в кабинете?", previous:"Сейчас в кабинете", next:"Новый расчёт", confirm:"Сохранить поездку", update:"Да, обновить поездку", cancel:"Отмена", warning:"Предыдущие параметры поездки будут заменены. Заметки, накопления, денежные операции и отметки дел сохранятся.", example:"Даты не выбраны: сохраняется пример, а не подтверждённая поездка. Даты можно уточнить в кабинете.", login:"Войди в кабинет и вернись к расчёту. После входа нажми сохранение ещё раз.", loginLink:"Войти и вернуться к расчёту →", failed:"Не удалось подтвердить сохранение. Параметры остались на странице — попробуй ещё раз.", conflict:"Поездка в кабинете изменилась в другой вкладке или на другом устройстве. Ничего не заменено. Нажми сохранение ещё раз, чтобы сравнить актуальные данные.", limit:"В кабинете достигнут лимит сохранений. Освободи место и повтори попытку.", invalid:"Исправь выделенные поля перед сохранением.", done:"Поездка и шаги подготовки сохранены в кабинете.", changed:"Параметры изменены. Сохрани новый расчёт, чтобы обновить кабинет.", older:"В кабинете сохранён предыдущий расчёт. Новые изменения на странице ещё не сохранены.", partial:"Поездка сохранена, но шаги подготовки добавить не удалось. Повтори добавление шагов; расчёт повторно не заменяется.", retry:"Добавить шаги подготовки", open:"Открыть поездку в кабинете →", days:"дн.", people:"чел.", custom:"Моя поездка", before:"Данные в кабинете не удалось прочитать. Для защиты старой поездки сохранение остановлено."},
        en: {save:"Save trip to my account",busy:"Checking and saving…",hint:"Access dates, route, travelers and estimate on another device. Savings and transactions stay unchanged.",review:"Save this trip?",replace:"Update the trip in your account?",previous:"Currently in your account",next:"New estimate",confirm:"Save trip",update:"Yes, update trip",cancel:"Cancel",warning:"Previous trip settings will be replaced. Notes, savings, transactions and completed tasks will be kept.",example:"No dates selected: this saves an example, not a confirmed trip. Set dates in your account later.",login:"Sign in and return to this estimate. Press save again after signing in.",loginLink:"Sign in and return to the estimate →",failed:"Could not confirm the save. Your inputs remain on this page — try again.",conflict:"The account trip changed in another tab or device. Nothing was replaced. Press save again to review the latest version.",limit:"Your account has reached its saved-item limit. Free up space and try again.",invalid:"Correct the highlighted fields before saving.",done:"Trip and preparation steps saved to your account.",changed:"Settings changed. Save the new estimate to update your account.",older:"The previous estimate was saved. Your newer changes on this page are not saved yet.",partial:"The trip was saved, but preparation steps could not be added. Retry adding steps without replacing the estimate again.",retry:"Add preparation steps",open:"Open the trip in my account →",days:"days",people:"travelers",custom:"My trip",before:"Could not read the account trip. Saving stopped to protect your existing plan."},
        jp: {save:"旅行をマイページに保存",busy:"確認・保存中…",hint:"日程・ルート・人数・概算を他の端末から確認できます。貯蓄や収支記録は変更しません。",review:"この旅行を保存しますか？",replace:"保存済みの旅行を更新しますか？",previous:"現在の保存内容",next:"新しい概算",confirm:"旅行を保存",update:"旅行を更新する",cancel:"キャンセル",warning:"以前の旅行条件を置き換えます。メモ・貯蓄・収支記録・タスクの完了状態は保持します。",example:"日付未選択のため、確定日程ではなく計算例として保存します。日付は後でマイページから変更できます。",login:"ログイン後、この計算に戻ります。もう一度保存を押してください。",loginLink:"ログインして計算に戻る →",failed:"保存を確認できませんでした。入力内容はこのページに残っています。再試行してください。",conflict:"別の画面や端末で旅行が変更されました。置き換えていません。もう一度保存を押して最新の内容をご確認ください。",limit:"保存上限に達しました。不要な項目を整理して再試行してください。",invalid:"保存前に強調表示された入力欄を修正してください。",done:"旅行と準備タスクを保存しました。",changed:"条件を変更しました。新しい概算を保存するとマイページに反映されます。",older:"以前の概算を保存しました。この画面での新しい変更は未保存です。",partial:"旅行は保存しましたが、準備タスクを追加できませんでした。概算を再度置き換えずにタスクの追加を再試行できます。",retry:"準備タスクを追加",open:"マイページで旅行を見る →",days:"日",people:"人",custom:"自分の旅行",before:"保存済みの旅行を読み込めませんでした。以前のプランを保護するため保存を中止しました。"}
    };
    const lang = () => window.appI18n?.getLanguage() || "ru";
    const c = () => copy[lang()] || copy.ru;
    const el = (tag, text, cls) => {const e=document.createElement(tag); if(text)e.textContent=text;if(cls)e.className=cls;return e;};
    const panel=el("section",null,"tb-account-save"), button=el("button",null,"btn btn-primary"), note=el("p"), status=el("p"), link=el("a");
    panel.setAttribute("aria-label",c().save); button.type="button";button.id="tripSaveAccountBtn";status.role="status";status.setAttribute("aria-live","polite");link.hidden=true;
    panel.append(button,note,status,link); root.querySelector(".tb-exchange").after(panel);
    let busy=false, message="", savedFingerprint="", retryTasks=null, linkKind="", dialogRender=null;
    const snapshot=()=>window.JSGTravelCalculator.snapshot();
    const fingerprint=trip=>trip ? JSON.stringify(trip.state) : "";
    const money=trip=>trip?.total == null ? "—" : new Intl.NumberFormat(lang()==="jp"?"ja-JP":lang()==="en"?"en-US":"ru-RU",{style:"currency",currency:"JPY",maximumFractionDigits:0}).format(trip.totalLow)+" – "+new Intl.NumberFormat(lang()==="jp"?"ja-JP":lang()==="en"?"en-US":"ru-RU",{style:"currency",currency:"JPY",maximumFractionDigits:0}).format(trip.total);
    function describe(trip) {
        if(!trip)return "—";
        return [trip.route?.title[lang()] || c().custom, trip.state.start && trip.state.end ? trip.state.start+" → "+trip.state.end : c().example, trip.days+" "+c().days+" · "+trip.travelers+" "+c().people, money(trip)].join("\n");
    }
    function render() {
        button.textContent=busy?c().busy:retryTasks?c().retry:c().save;
        button.disabled=busy || !!savedFingerprint && savedFingerprint===fingerprint(snapshot()) && !retryTasks;
        note.textContent=c().hint;status.textContent=message?c()[message]:"";
        link.hidden=!linkKind;link.href=linkKind==="login"?"account.html?continue=trip":"account.html?route=travel#overview";link.textContent=linkKind==="login"?c().loginLink:c().open;
        panel.setAttribute("aria-label",c().save);dialogRender?.();
    }
    function review(trip,previous) {
        return new Promise(resolve=>{
            const dialog=el("dialog",null,"trip-save-dialog"), title=el("h2"), warning=el("p"), comparison=el("div",null,"trip-save-comparison"), old=el("section"), next=el("section"), oldTitle=el("h3"), newTitle=el("h3"), oldText=el("p"), newText=el("p"), actions=el("div",null,"trip-save-actions"), cancel=el("button",null,"btn btn-secondary"), confirm=el("button",null,"btn btn-primary");
            title.id="tripSaveDialogTitle";dialog.setAttribute("aria-labelledby",title.id);cancel.type=confirm.type="button";
            old.append(oldTitle,oldText);next.append(newTitle,newText);comparison.append(old,next);actions.append(cancel,confirm);dialog.append(title,warning,comparison,actions);root.append(dialog);
            const paint=()=>{title.textContent=previous?c().replace:c().review;warning.textContent=previous?c().warning:c().hint;old.hidden=!previous;oldTitle.textContent=c().previous;newTitle.textContent=c().next;oldText.textContent=previous?.title+"\n"+(previous?.metadata?.answers?.tripPlan?describe(JSGTripBudget.calculate(previous.metadata.answers.tripPlan)):"");newText.textContent=describe(trip);cancel.textContent=c().cancel;confirm.textContent=previous?c().update:c().confirm;};
            let done=false; const finish=value=>{if(done)return;done=true;dialogRender=null;dialog.close();dialog.remove();resolve(value);};
            cancel.addEventListener("click",()=>finish(false));confirm.addEventListener("click",()=>finish(true));dialog.addEventListener("cancel",event=>{event.preventDefault();finish(false);});dialog.addEventListener("close",()=>finish(false));
            dialogRender=paint;paint();dialog.showModal();cancel.focus();
        });
    }
    function itemFor(trip,previous) {
        const prior=previous?.metadata?.answers || {}, state={...trip.state,funds:JSGTripBudget.normalize(prior.tripPlan).funds};
        const answers={...prior,goal:"travel",city:["tokyo","kyoto","osaka","fukuoka","sapporo","okinawa"].includes(state.city)?state.city:"any",
            companions:state.travelers===1?"solo":"unknown",travelStyle:["classic","culture","food","nature","any"].includes(prior.travelStyle)?prior.travelStyle:"any",
            budget:state.funds,budgetUnknown:state.funds===null,targetDate:state.start?state.start.slice(0,7):"",targetUnknown:!state.start,tripDays:trip.days,tripDaysUnknown:false,tripPlan:state};
        return {itemType:"route",itemKey:"personal:travel",title:c().custom+" · "+trip.days+" "+c().days+" · "+trip.travelers+" "+c().people,
            metadata:{goal:"travel",planKey:"travel",url:"personal-route.html?saved=travel#result",answers,generatedAt:new Date().toISOString(),source:"travel-calculator",recommendations:trip.route?[{id:trip.route.id,kind:"route"}]:[]}};
    }
    button.addEventListener("click",async()=>{
        if(busy)return;
        const trip=snapshot();
        if(!trip || trip.invalid.length || trip.total===null){message="invalid";render();root.querySelector('[aria-invalid="true"]')?.focus();return;}
        busy=true;message="";render();
        let routeWritten=false, tripPrint=fingerprint(trip);
        try {
            if(!await account.ready){message="login";linkKind="login";return;}
            if(!retryTasks) {
                let previous;
                try {previous=await account.findPersonalRoute("travel");}catch{message="before";return;}
                if(!await review(trip,previous))return;
                if(tripPrint!==fingerprint(snapshot())){message="changed";return;}
                const expected=previous?{id:previous.id,title:previous.title,metadata:previous.metadata}:null;
                const result=await account.saveConfirmedTrip(itemFor(trip,previous),expected);
                if(!result.ok){message=result.code==="SAVED_ROUTE_CONFLICT"?"conflict":result.code==="SAVED_LIMIT_REACHED"?"limit":result.code==="AUTH_REQUIRED"?"login":"failed";if(message==="login")linkKind="login";return;}
                routeWritten=true;retryTasks={items:JSGTripPlan.tasks(lang()),fingerprint:tripPrint};linkKind="account";
            }
            const pending=retryTasks;
            if(await account.saveChecklistItems(pending.items)){
                savedFingerprint=pending.fingerprint;retryTasks=null;message=savedFingerprint===fingerprint(snapshot())?"done":"older";
            } else message="partial";
        } catch {message=routeWritten || retryTasks ? "partial":"failed";}
        finally {busy=false;render();button.focus({preventScroll:true});}
    });
    window.addEventListener("jsg:trip-budget-updated",()=>{
        if(!busy && (savedFingerprint || retryTasks) && fingerprint(snapshot())!==(retryTasks?.fingerprint || savedFingerprint)){retryTasks=null;savedFingerprint="";message="changed";}
        render();
    });
    window.addEventListener("languageChanged",render);
    render();
})();
