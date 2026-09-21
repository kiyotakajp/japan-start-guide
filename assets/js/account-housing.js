/* Reuses the authenticated checklist API. Viewing a guide never creates tasks. */
(function () {
    "use strict";
    const copy = {
        ru: {
            route: "Для какого маршрута", general: "Общая подготовка", context: "Условия из сохранённого маршрута", empty: "Можно начать без маршрута. Для подсказок по городу и жилью сохрани персональный маршрут в аккаунт.", edit: "Открыть маршрут и расчёт", start: "Добавить шаги в мой план", added: "Шаги сохранены в аккаунте.", next: "Сейчас", all: "Все шаги", done: "Выполнено", complete: "Все шаги отмечены. Перед отъездом ещё раз сверь даты и подтверждения.", scope: "Отметки относятся к выбранному маршруту. После изменения города, жилья или дат проверь их заново. Эти задачи также доступны в разделе «Подготовка», где можно поставить свой срок.", saveError: "Не удалось сохранить. Проверь соединение и попробуй снова.", progress: "Подготовка жилья", compare: "Какой вариант жилья проверить", types: ["Общежитие", "Шэрхаус", "Квартира", "Другой вариант"],
            hints: ["Спроси у школы о наличии мест, сроке проживания, мебели, правилах и дате заселения. Место не гарантировано.", "Уточни, какие помещения общие, что входит в платёж, минимальный срок и правила выезда.", "Запроси полный список платежей, требования к документам и гаранту, условия продления и расторжения.", "Уточни срок проживания, комплектацию, условия оплаты и отмены непосредственно у владельца или оператора."],
            travelHint: "Для поездки сравни отель, хостел или апартаменты: итоговую цену, расположение, отмену и время заселения. Долгосрочная аренда не обязательна.",
            city: "Город", arrival: "Приезд", unknown: "Не указан", rent: "Аренда в сохранённом расчёте / месяц", setup: "Заселение и обустройство в расчёте", estimate: "Это введённые значения или ориентиры расчёта, не предложение жилья. После ответа арендодателя обнови бюджет в маршруте — не добавляй те же расходы повторно.", costs: "Что спросить о стоимости", costNote: "Попроси два итога: сколько заплатить до получения ключей и сколько платить каждый месяц. Отдельно уточни возвращаемые суммы и платежи при выезде.", costList: ["Аренда, обслуживание дома, коммунальные услуги и интернет", "Депозит, невозвратные сборы, комиссия, гарант и страховка — если применяются", "Мебель, техника, доставка, уборка и условия возврата депозита"],
            sources: "Инструкции и источники", guide: "Первые дни в Японии", videos: "Мои видео о Японии", official: "Официальный справочник по аренде · MLIT", student: "Жильё для студентов · JASSO", notice: "Это план подготовки, не бронирование и не подтверждение условий. Актуальные платежи, документы и сроки уточняй у школы или оператора жилья. Не загружай сюда паспорт или реквизиты.",
            steps: [
                ["Сравнить жильё и дорогу до учёбы или работы", "Составь 2–3 варианта. Проверь адрес кампуса или работы, время в пути, ближайшую станцию и магазины. Если учишься, сначала спроси школу о жилье."],
                ["Получить полный расчёт заселения", "Запроси письменную разбивку: до заселения, ежемесячно и при выезде. Уточни, какие услуги включены, и внеси подтверждённые суммы в свой бюджет."],
                ["Проверить условия до оплаты", "Сверь объект и получателя платежа с договором. Уточни документы, гаранта при необходимости, правила отмены, возвратов и минимальный срок. Если что-то непонятно, попроси объяснение до подписания."],
                ["Подтвердить заселение и первые ночи", "Получи подтверждение адреса, даты, времени и способа получения ключей, контакт на случай задержки. Если постоянное жильё ещё не готово, отдельно найди вариант на первые ночи."],
                ["Подготовить дорогу от аэропорта", "Сохрани адрес и маршрут офлайн, проверь последний транспорт, багаж и связь после прилёта. Держи запасной вариант на случай позднего прибытия."],
                ["Проверить жильё и организовать первые дни", "При заселении зафиксируй состояние комнаты и передай замечания оператору. Уточни коммунальные услуги, интернет и вывоз мусора. Для переезда проверь местные процедуры по своему статусу в муниципалитете."]
            ],
            travelFirst: ["Сравнить варианты проживания", "Сравни 2–3 варианта по полной цене за поездку, расположению и условиям отмены. Проверь время дороги до запланированных мест."], travelLast: ["Проверить жильё после заселения", "Проверь комнату, доступ, Wi-Fi и время выезда. О проблемах сообщи оператору; сохрани контакт на время поездки."]
        },
        en: {
            route: "Choose a route", general: "General preparation", context: "From your saved route", empty: "You can start without a route. Save a personal route to your account for city and housing context.", edit: "Open route and estimate", start: "Add steps to my plan", added: "Steps saved to your account.", next: "Up next", all: "All steps", done: "Done", complete: "All steps checked. Reconfirm dates and arrangements before departure.", scope: "Progress belongs to the selected route. Recheck it if your city, housing or dates change. These tasks also appear in Preparation, where you can set your own deadlines.", saveError: "Could not save. Check your connection and try again.", progress: "Housing preparation", compare: "Which accommodation to check", types: ["Dormitory", "Share house", "Apartment", "Other"],
            hints: ["Ask your school about availability, length of stay, furniture, rules and move-in dates. A place is not guaranteed.", "Check shared facilities, included charges, minimum stay and move-out rules.", "Request all charges, document and guarantor requirements, renewal and cancellation terms.", "Ask the owner or operator about duration, furnishings, payment and cancellation terms."],
            travelHint: "For a trip, compare hotels, hostels or apartments by total price, location, cancellation and check-in times. A long-term lease is not required.",
            city: "City", arrival: "Arrival", unknown: "Not specified", rent: "Rent in saved estimate / month", setup: "Move-in and setup in estimate", estimate: "These are entered amounts or planning assumptions, not a housing offer. Update your route budget after receiving a quote; do not count the same costs twice.", costs: "What to ask about costs", costNote: "Request two totals: payment before receiving keys and monthly payments. Ask separately about refundable amounts and move-out charges.", costList: ["Rent, building fees, utilities and internet", "Deposit, non-refundable fees, agency, guarantor and insurance charges, if applicable", "Furniture, appliances, delivery, cleaning and deposit return terms"],
            sources: "Guides and sources", guide: "First days in Japan", videos: "My videos about Japan", official: "Official rental guide · MLIT", student: "Student accommodation · JASSO", notice: "This is a preparation guide, not a booking or confirmation of terms. Verify current charges, documents and deadlines with the school or operator. Do not upload passports or payment details here.",
            steps: [
                ["Compare housing and the commute", "Shortlist 2–3 options. Check your campus or workplace address, journey time, nearest station and shops. If studying, ask your school about accommodation first."],
                ["Request the full move-in quote", "Ask for a written breakdown: before moving in, monthly and on leaving. Check included services and update your budget with confirmed amounts."],
                ["Check terms before paying", "Match the property and payment recipient to the contract. Check documents, guarantor if required, cancellation, refunds and minimum stay. Ask for clarification before signing."],
                ["Confirm check-in and your first nights", "Get the address, date, time, key collection instructions and a contact for delays. Arrange temporary accommodation if your longer-term home is not ready."],
                ["Plan the journey from the airport", "Save the address and route offline. Check last departures, luggage and connectivity on arrival. Have a backup for a late arrival."],
                ["Check the room and arrange your first days", "Record the room's condition and report issues to the operator. Check utilities, internet and waste collection. If moving, ask the municipality about procedures for your residence status."]
            ],
            travelFirst: ["Compare accommodation", "Compare 2–3 options by full-trip price, location and cancellation terms. Check travel time to the places you plan to visit."], travelLast: ["Check your accommodation on arrival", "Check the room, access, Wi-Fi and check-out time. Report problems to the operator and keep their contact during your stay."]
        },
        jp: {
            route: "ルートを選択", general: "共通の準備", context: "保存済みルートの条件", empty: "ルートなしでも始められます。都市・住居の情報を表示するには、パーソナルルートをアカウントに保存してください。", edit: "ルートと費用を開く", start: "準備ステップを追加", added: "アカウントに保存しました。", next: "次にすること", all: "すべてのステップ", done: "完了", complete: "すべて確認済みです。出発前に日程と手配内容をもう一度確認しましょう。", scope: "進捗は選択したルートごとに保存されます。都市・住居・日程が変わったら再確認してください。「準備」でも表示され、自分で期限を設定できます。", saveError: "保存できませんでした。接続を確認し、再試行してください。", progress: "住居の準備", compare: "住居の確認ポイント", types: ["寮", "シェアハウス", "アパート", "その他"],
            hints: ["学校に空室、入居期間、家具、規則、入居日を確認しましょう。入居は保証されません。", "共用設備、料金に含まれるもの、最低入居期間、退去条件を確認しましょう。", "全費用、必要書類、保証人、更新・解約条件を確認しましょう。", "期間、設備、支払い・キャンセル条件を所有者や運営者に確認しましょう。"],
            travelHint: "旅行ではホテル・ホステル・アパートを総額、立地、キャンセル条件、チェックイン時刻で比較しましょう。長期賃貸契約は必須ではありません。",
            city: "都市", arrival: "来日予定", unknown: "未設定", rent: "保存済み試算の月額家賃", setup: "試算の入居・生活準備費", estimate: "入力額または計画用の目安であり、物件の見積ではありません。正式な見積を受け取ったらルートの予算を更新し、同じ費用を二重計上しないでください。", costs: "費用について確認すること", costNote: "鍵を受け取るまでの支払総額と毎月の支払額を確認しましょう。返金される金額と退去時の費用も別途確認してください。", costList: ["家賃・管理費・光熱費・インターネット", "適用される敷金・礼金・仲介料・保証料・保険料", "家具・家電・配送・清掃・敷金返還条件"],
            sources: "ガイドと情報源", guide: "来日直後の手続き", videos: "日本についての動画", official: "国土交通省の部屋探しガイド", student: "留学生の住居 · JASSO", notice: "準備用のガイドであり、予約や条件の確約ではありません。最新の費用・必要書類・期限は学校や運営者に確認してください。パスポートや支払情報をここにアップロードしないでください。",
            steps: [
                ["住居と通学・通勤経路を比較", "候補を2〜3件選び、キャンパス・勤務先の住所、所要時間、最寄り駅や店を確認。留学なら、まず学校に住居を相談しましょう。"],
                ["入居費用の総額を確認", "入居前・毎月・退去時の費用を書面で確認しましょう。含まれるサービスを確認し、確定額で予算を更新してください。"],
                ["支払い前に条件を確認", "物件と振込先を契約書と照合。書類、必要な場合の保証人、解約・返金・最低入居期間を確認。不明点は署名前に説明を求めましょう。"],
                ["入居と最初の宿泊先を確定", "住所・日時・鍵の受取方法・遅延時の連絡先を確認。長期の住居が未準備なら、一時的な宿泊先を用意しましょう。"],
                ["空港からの移動を準備", "住所と経路をオフラインで保存。終電、荷物、到着後の通信を確認し、到着が遅れた場合の代案も用意しましょう。"],
                ["部屋の状態と最初の生活を確認", "入居時の状態を記録し、問題を運営者に伝えましょう。光熱費・ネット・ごみ収集を確認。移住の場合は在留資格に応じた手続きを自治体に確認してください。"]
            ],
            travelFirst: ["宿泊先を比較", "2〜3件を旅行全体の料金・立地・キャンセル条件で比較。訪問予定地までの移動時間も確認しましょう。"], travelLast: ["到着時に宿泊先を確認", "部屋・出入り方法・Wi-Fi・チェックアウト時刻を確認。問題は運営者に伝え、滞在中の連絡先を保存しましょう。"]
        }
    };
    copy.ru.scope = "Отметки относятся к выбранному маршруту. После изменения города, жилья или дат проверь их заново. Свой срок можно поставить в «Моих делах».";
    copy.en.scope = "Progress belongs to the selected route. Recheck it if your city, housing or dates change. Set your own deadlines in To-do.";
    copy.jp.scope = "選択したルートの進捗です。都市・住居・日程を変えたら再確認してください。「やること」で期限を設定できます。";
    let selected = "", busy = false;
    const el = (tag, value, cls) => { const e=document.createElement(tag); if(value!==undefined)e.textContent=value; if(cls)e.className=cls; return e; };
    const link = (label, href) => { const a=el("a",label,"planner-link");a.href=href;if(href.startsWith("https:")){a.target="_blank";a.rel="noopener noreferrer";}return a; };
    const routes = () => accountState.savedItems.filter(x=>x.itemType==="route" && ["study","work","move","travel"].includes(x.metadata?.goal) && x.itemKey===`personal:${x.metadata.goal}`);
    function model(route, language, tasks) {
        const c=copy[language]||copy.ru, a=route?.metadata?.answers||{}, s=a.studyPlan;
        const study=route?.metadata?.goal==="study" || ["work","move"].includes(route?.metadata?.goal)&&a.languagePath==="school";
        const state=study?s:null, scope=route?route.itemKey:"general";
        const work=route?.metadata?.goal==="work"&&!study&&a.workPlan&&window.JSGWorkBudget?JSGWorkBudget.normalize(a.workPlan,a):null;
        const steps=c.steps.map((row,i)=>({title:row[0],body:row[1],key:`${scope}:housing-v1:${i+1}`}));
        if(route?.metadata?.goal==="travel") { [steps[0].title,steps[0].body]=c.travelFirst;[steps[5].title,steps[5].body]=c.travelLast; }
        for(const step of steps)step.task=tasks.find(t=>t.category==="housing"&&t.itemKey===step.key);
        return {steps,state,work,city:work?work.city:state?.city||a.city,start:work?work.start:state?.start||a.targetDate,done:steps.filter(x=>x.task?.completed).length};
    }
    function render() {
        const host=document.getElementById("housingPreparation");if(!host)return;
        const expanded=host.querySelector("details[data-housing-all]")?.open;
        const focus=host.contains(document.activeElement)?document.activeElement.dataset.housingFocus:null;
        const c=copy[currentLanguage]||copy.ru, list=routes();
        if(!selected)selected=list[0]?.itemKey||"general";
        const route=list.find(x=>x.itemKey===selected);if(!route)selected="general";
        const m=model(route,currentLanguage,accountState.checklistItems);
        host.replaceChildren();
        const context=el("article",undefined,"account-panel planner-card housing-context");
        const cityImage=window.JSGAccountVisuals?.cityImage(m.city,"housing-city-image");
        if(cityImage)context.append(cityImage);
        const label=el("label",c.route,"account-field"),select=el("select");select.dataset.housingFocus="route";select.disabled=busy;
        for(const value of [{itemKey:"general",title:c.general},...list]){const option=el("option",value.title);option.value=value.itemKey;option.selected=value.itemKey===selected;select.append(option);}
        select.addEventListener("change",()=>{selected=select.value;render();});label.append(select);context.append(label);
        if(route){
            const facts=el("dl",undefined,"housing-facts");
            let date=c.unknown;if(/^20\d{2}-(0[1-9]|1[0-2])$/.test(m.start))date=new Intl.DateTimeFormat(accountLocale(),{year:"numeric",month:"long"}).format(new Date(`${m.start}-01T12:00:00`));
            const fact=(name,value)=>{const cell=el("div");cell.append(el("dt",name),el("dd",value));facts.append(cell);};
            fact(c.city,m.city&&m.city!=="any"?(window.JSGGuideCatalog?.cityLabel(m.city,currentLanguage)||m.city):c.unknown);fact(c.arrival,date);
            context.append(el("p",c.context,"planner-muted"),facts);
        }else context.append(el("p",c.empty,"planner-muted"));
        context.append(link(c.edit,route?`personal-route.html?saved=${route.metadata.goal}${m.state?"&edit=study":""}#result`:"personal-route.html"));host.append(context);
        if (window.JSGHousingGuide) {
            const guide = el("section"); host.append(guide);
            const school = window.JSGStudyPlan.schools(window.JSGGuideCatalog).find(item => item.id === m.state?.school);
            window.JSGHousingGuide.mount(guide, { city: m.city, months: m.work?.months??m.state?.months, housing: m.work?.housing??m.state?.housing, rent: m.work?.housingMode==="manual"?m.work.rent:m.state?.rent, school,
                language: currentLanguage, travel: route?.metadata?.goal === "travel",
                routeUrl: route ? `personal-route.html?saved=${route.metadata.goal}${m.state ? "&edit=study" : ""}#result` : "personal-route.html" });
        }
        const panel=el("article",undefined,"account-panel planner-card housing-next");
        panel.append(el("p",`${c.progress} · ${m.done} / ${m.steps.length}`,"planner-muted"));
        const progress=el("progress");progress.className="planner-progress";progress.max=m.steps.length;progress.value=m.done;progress.setAttribute("aria-label",c.progress);panel.append(progress);
        const rail=window.JSGAccountVisuals?.steps(m.steps.map(step=>Boolean(step.task?.completed)));if(rail)panel.append(rail);
        const next=m.steps.find(x=>!x.task?.completed);
        if(next){panel.append(el("span",c.next,"account-panel-kicker"),el("h2",next.title),el("p",next.body));}
        else panel.append(el("h2",c.complete));
        const missing=m.steps.filter(x=>!x.task);
        if(missing.length){const add=el("button",c.start,"btn btn-primary");add.type="button";add.disabled=busy;add.dataset.housingFocus="add";
            add.addEventListener("click",async()=>{
                if(busy)return;busy=true;render();
                try{
                    const items=missing.map(x=>({category:"housing",itemKey:x.key,title:`${route?.title||c.general}: ${x.title}`.slice(0,200),completed:false,dueDate:null}));
                    await accountApi("/api/checklist-items/import",{method:"POST",body:{items}});
                    accountState.checklistItems=(await accountApi("/api/checklist-items")).checklistItems;
                    renderChecklist();showAccountNotice(c.added);
                }catch(error){showAccountNotice(c.saveError,true);}finally{busy=false;render();host.querySelector('[data-housing-focus="next"]')?.focus();}
            });panel.append(add);
        }
        function toggle(step,main=false){
            const label=el("label",undefined,"housing-check"),input=el("input");input.type="checkbox";input.checked=Boolean(step.task?.completed);input.disabled=busy;input.dataset.housingFocus=main?"next":step.key;
            input.addEventListener("change",async()=>{if(busy)return;busy=true;const value=input.checked;render();await updateChecklistItem(step.task.id,{completed:value});busy=false;render();const target=host.querySelector(`[data-housing-focus="${main?"next":step.key}"]`);(target||host.querySelector("summary"))?.focus();});
            label.append(input,el("span",main?c.done:step.title));return label;
        }
        if(next?.task)panel.append(toggle(next,true));
        const all=el("details");all.dataset.housingAll="";all.open=Boolean(expanded);all.append(el("summary",c.all));
        for(const step of m.steps){const item=el("div",undefined,"housing-step");if(step.task)item.append(toggle(step));else item.append(el("h3",step.title));item.append(el("p",step.body,"planner-muted"));all.append(item);}
        panel.append(all,el("p",c.scope,"planner-scope"));host.append(panel);
        const tips=el("article",undefined,"account-panel planner-card housing-tips");tips.append(el("h2",c.compare));
        if(route?.metadata?.goal==="travel")tips.append(el("p",c.travelHint));
        else {const indices=m.state?[["dorm","share","apartment","other"].indexOf(m.state.housing)]:m.work?[1,2]:[0,1,2];for(const i of indices){if(i<0)continue;const d=el("details");d.append(el("summary",c.types[i]),el("p",c.hints[i]));tips.append(d);}}
        const costs=el("details");costs.append(el("summary",c.costs),el("p",c.costNote));const ul=el("ul");c.costList.forEach(v=>ul.append(el("li",v)));costs.append(ul);
        if(m.state){for(const [key,label] of [["rent",c.rent],["setup",c.setup]]){const amount=m.state[key];costs.append(el("p",`${label}: ${amount!==null&&amount!==""&&amount!==undefined&&Number.isFinite(Number(amount))&&Number(amount)>=0?formatMoney(Number(amount),"JPY"):c.unknown}`));}costs.append(el("p",c.estimate,"planner-scope"));}
        tips.append(costs);
        const sources=el("details");sources.append(el("summary",c.sources));const links=el("div",undefined,"housing-links");links.append(link(c.guide,"move.html#student-life"),link(c.videos,"videos.html#rent-apartment"),link(c.official,"https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000017.html"),link(c.student,"https://studyinjapan.go.jp/en/life/accomodation/"));sources.append(links);tips.append(sources,el("p",c.notice,"planner-scope"));host.append(tips);
        if(focus)Array.from(host.querySelectorAll("[data-housing-focus]")).find(x=>x.dataset.housingFocus===focus)?.focus();
    }
    window.addEventListener("languageChanged",()=>{if(accountState.user)render();});
    window.JSGAccountHousing=Object.freeze({render,model});
})();
