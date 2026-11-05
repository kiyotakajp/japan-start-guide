(function (root) {
    "use strict";
    const copy = {
        ru: {
            title:"Мой путь к работе в Японии", tabs:["Направление", "Деньги на переезд", "Мой план"], next:"Дальше: расходы", finish:"Посмотреть и сохранить план", choose:"Уточнить", city:"Город работы", start:"Месяц переезда", months:"Запас на первые месяцы", housing:"Жильё", mode:"Как считать жильё", modes:{reference:"Ориентир из справочника",manual:"Мои суммы / условия работодателя"}, housingOptions:{apartment:"Квартира",share:"Шэрхаус",employer:"Жильё от работодателя"},
            amounts:"Уточнить суммы", housingAmounts:"Свои расходы на жильё", monthUnit:"мес.", unknown:"Уточнить", total:"Подготовить на переезд и первые месяцы", partial:"Известная часть — расчёт ещё неполный", perMonth:"в месяц", once:"один раз", funds:"Доступные средства, ¥", gap:"Не хватает до верхней границы", remaining:"Ещё уточнить", sources:"На чём основан расчёт", noExample:"Для этого города и типа жилья нет сопоставимого примера. Введи свои суммы — студенческое общежитие не подставляем вместо жилья работника.",
            labels:{rent:"Аренда",utilities:"Коммунальные и интернет",management:"Обслуживание дома",living:"Еда и повседневные расходы",transport:"Местный транспорт",insurance:"Страхование, пенсионные и налоговые платежи из своих средств",fees:"Заселение и обустройство",deposit:"Возвращаемый депозит",flight:"Перелёт и багаж",documents:"Документы, экзамены, переводы и прочая подготовка",reserve:"Непредвиденные расходы"},
            note:"На одного взрослого. Это сценарий расходов, а не прогноз зарплаты или гарантия визы. Запас на 3 месяца — начальная настройка, не требование для въезда. Будущий доход и обещанные компенсации не вычитаются. Для семьи нужен отдельный расчёт.",
            assumptions:"Аренда взята из конкретного примера справочника, не из средней цены всего города. Коммунальные и сборы — примерный сценарий сайта. Еда и быт: ¥45 000/мес.; транспорт: ¥10 000/мес.; непредвиденные расходы: ¥100 000. Это редактируемые допущения, не статистика расходов работников. Депозит включён как необходимые деньги при заселении; возврат не гарантирован. Первый месяц аренды не прибавляется повторно.",
            missingNote:"Перелёт, подготовка и обязательные платежи зависят от твоего случая. Укажи собственные расходы после подтверждённой оплаты работодателем; 0 — только если платить самому не нужно. Не считай удержания из зарплаты дважды. Учебный курс, если он нужен, здесь не посчитан.",
            saved:"Изменения пока в этом браузере. Нажми сохранение, чтобы перенести план в кабинет.", storage:"Черновик не сохранился в браузере. Не закрывай страницу до сохранения в кабинет.", saveDone:"Рабочий путь, расчёт и шесть шагов сохранены в кабинет.", invalid:"Исправь отмеченную сумму или дату.", preparation:"Шесть шагов подготовки", first:"С чего начать сейчас", details:"Поиск, договор и документы", edit:"Изменить расходы", profile:["Японский","Образование","Опыт"], beginner:"Опыт пока не указан или отсутствует. Сначала проверь требования конкретного пути и вакансий: одного названия профессии недостаточно.", experienced:"Собери подтверждения обязанностей и стажа. Стаж из анкеты помогает планированию, но не подтверждает соответствие визовым критериям.",
            tasks:["Подтвердить жильё и деньги до первой зарплаты", "Сверить оформление и даты переезда с работодателем", "Согласовать встречу, заселение и первые действия после приезда"], undecided:["Сравнить рабочие пути и выбрать подходящую деятельность", "Уточнить язык, квалификацию и нужные экзамены", "Найти работодателя и проверить условия найма"], baito:"Подработка не заменяет учебный план и не является самостоятельным основанием для переезда. Этот расчёт не включает оплату обучения.", study:"Перейти к учебному маршруту"
        },
        en: {
            title:"My path to working in Japan", tabs:["Work route","Moving costs","My plan"], next:"Next: costs", finish:"Review and save my plan", choose:"To confirm", city:"Work location", start:"Moving month", months:"Months of initial cash cover", housing:"Housing", mode:"Housing calculation", modes:{reference:"Catalogue reference scenario",manual:"My costs / employer terms"}, housingOptions:{apartment:"Apartment",share:"Share house",employer:"Employer housing"},
            amounts:"Refine amounts", housingAmounts:"Your housing costs", monthUnit:"months", unknown:"To confirm", total:"Cash for moving and initial months", partial:"Known costs — incomplete estimate", perMonth:"per month", once:"one-off", funds:"Available funds, ¥", gap:"Shortfall against the upper estimate", remaining:"Still to confirm", sources:"Estimate assumptions and sources", noExample:"No comparable example for this city and housing type. Enter your costs; student dorms are not substituted for worker housing.",
            labels:{rent:"Rent",utilities:"Utilities and internet",management:"Building management",living:"Food and daily expenses",transport:"Local transport",insurance:"Insurance, pension and taxes paid from your own funds",fees:"Move-in and furnishing",deposit:"Refundable deposit",flight:"Flight and baggage",documents:"Documents, tests, translations and other preparation",reserve:"Contingency"},
            note:"For one adult. A cash-planning scenario, not a salary forecast or visa guarantee. Three months is an editable starting assumption, not an entry requirement. Future income and promised reimbursements are not deducted. Families need a separate estimate.",
            assumptions:"Rent uses a specific catalogue example, not a city-wide average. Utilities and fees use site planning scenarios. Food and daily expenses: ¥45,000/month; transport: ¥10,000/month; contingency: ¥100,000. These are editable assumptions, not worker spending statistics. The deposit is cash needed at move-in; refund is not guaranteed. First-month rent is not added twice.",
            missingNote:"Flights, preparation and mandatory payments depend on your circumstances. Enter your own costs after confirmed employer payments; use 0 only if you pay nothing yourself. Do not count payroll deductions twice. Any tuition you need is excluded.",
            saved:"Changes are only in this browser. Save the plan to keep it in your account.", storage:"The browser draft could not be saved. Keep this page open until you save to your account.", saveDone:"Work route, estimate and six steps saved to your account.", invalid:"Correct the highlighted amount or date.", preparation:"Six preparation steps", first:"Start here", details:"Search, contract and documents", edit:"Edit costs", profile:["Japanese","Education","Experience"], beginner:"Experience is unspecified or absent. First check the selected route and actual vacancies: a job title alone is not enough.", experienced:"Collect evidence of your duties and experience. Your answer helps with planning, but does not establish visa eligibility.",
            tasks:["Confirm housing and cash until the first salary", "Agree immigration procedures and moving dates with the employer", "Arrange arrival, housing and the first local procedures"], undecided:["Compare work routes and choose the activities", "Check language, qualifications and required exams", "Find an employer and check the employment terms"], baito:"Part-time work does not replace a study plan and is not an independent relocation basis. This estimate excludes tuition.", study:"Open the study route"
        },
        jp: {
            title:"日本で働くためのプラン", tabs:["仕事のルート","来日資金","マイプラン"], next:"次へ：費用", finish:"プランを確認して保存", choose:"要確認", city:"勤務予定地", start:"来日予定月", months:"最初の生活資金の月数", housing:"住居", mode:"住居費の計算方法", modes:{reference:"資料に基づく概算",manual:"自分の金額・雇用主の条件"}, housingOptions:{apartment:"アパート",share:"シェアハウス",employer:"雇用主の住居"},
            amounts:"金額を調整", housingAmounts:"自分の住居費", monthUnit:"か月", unknown:"要確認", total:"来日と最初の生活に必要な資金", partial:"確認済みの部分・未入力費用あり", perMonth:"月額", once:"一回のみ", funds:"手元資金・円", gap:"概算上限までの不足額", remaining:"要確認の項目", sources:"計算の前提と出典", noExample:"この都市・住居種別に比較できる事例がありません。自分の金額を入力してください。学生寮の費用を就労者向け住居に代用しません。",
            labels:{rent:"家賃",utilities:"光熱費・インターネット",management:"管理費",living:"食費・日用品",transport:"近距離交通費",insurance:"手元資金から支払う保険・年金・税金",fees:"入居・家具等の初期費用",deposit:"返還対象の敷金",flight:"航空券・荷物",documents:"書類・試験・翻訳などの準備",reserve:"予備費"},
            note:"大人1人分。給与予測や在留資格の保証ではありません。3か月は変更可能な初期設定であり、入国要件ではありません。将来の給与や未確定の補助は差し引きません。家族分は別途計算が必要です。",
            assumptions:"家賃は資料の具体例であり、都市全体の平均ではありません。光熱費・諸費用はサイトの概算です。食費・日用品は月45,000円、交通費は月10,000円、予備費は100,000円。変更可能な仮定であり、労働者の支出統計ではありません。敷金は入居時の必要資金に含み、返還は保証しません。初月の家賃を二重加算しません。",
            missingNote:"航空券・準備費・公的負担は個別条件によります。雇用主が支払うことを確認した分を除き、自己負担を入力。自己負担がない場合のみ0としてください。給与天引きと二重に数えないでください。必要な学費は含みません。",
            saved:"変更はこのブラウザー内のみです。アカウントに保存してください。", storage:"ブラウザーに下書きを保存できません。アカウントへの保存までページを閉じないでください。", saveDone:"就労プラン・概算・6つのステップを保存しました。", invalid:"強調された金額・日付を修正してください。", preparation:"準備の6ステップ", first:"まず取り組むこと", details:"仕事探し・契約・書類", edit:"費用を変更", profile:["日本語","学歴","職歴"], beginner:"職歴が未設定またはありません。まず進路と求人の条件を確認しましょう。職名だけでは判断できません。", experienced:"業務内容・職歴の証明を準備しましょう。回答は計画用であり、在留資格への適合を証明しません。",
            tasks:["住居と初回給与までの資金を確認", "雇用主と在留手続き・来日日程を確認", "到着・入居・来日後の手続きを相談"], undecided:["就労ルートと活動内容を比較して選択", "日本語・資格・必要な試験を確認", "雇用主を探し労働条件を確認"], baito:"アルバイトは留学計画の代わりにも、単独の移住根拠にもなりません。この計算に学費は含まれません。", study:"留学ルートを開く"
        }
    };
    const node = (tag, value, cls) => {const el=document.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;};
    const money = (value, lang) => value === null ? copy[lang].unknown : new Intl.NumberFormat({ru:"ru-RU",en:"en-US",jp:"ja-JP"}[lang],{style:"currency",currency:"JPY",maximumFractionDigits:0}).format(value);
    const range = (low, high, lang) => low === high ? money(high,lang) : `${money(low,lang)} – ${money(high,lang)}`;
    function tasks(answers, lang) {
        const {workTarget:target,workSector}=root.JSGWorkGuide.normalize(answers);
        const initial=root.JSGWorkGuide.copy[lang].paths[target]?.[3] || copy[lang].undecided;
        return [...initial,...copy[lang].tasks].map((title,i)=>({category:"personal-route",itemKey:`personal-route:work:${target}${target==="ssw"?`:${workSector}`:""}:plan:v1:${i+1}`,title,completed:false,dueDate:null}));
    }
    function summary(host, data, lang) {
        const c=copy[lang], section=node("section",undefined,"work-plan-summary trip-estimate");
        section.append(node("h3",data.complete?c.total:c.partial),node("strong",range(data.totalLow,data.total,lang),"trip-total"),node("p",`${data.state.months??"—"} ${c.monthUnit} · ${c.note}`,"trip-note"));
        const dl=node("dl",undefined,"trip-breakdown");
        for(const row of data.lines){const item=node("div");item.append(node("dt",`${c.labels[row.key]}${row.recurring?` × ${data.state.months??"—"} ${c.monthUnit}`:""}`),node("dd",range(row.low,row.high,lang)));dl.append(item);}
        const breakdown=node("details");breakdown.append(node("summary",{ru:"Из чего складывается сумма",en:"Cost breakdown",jp:"費用の内訳"}[lang]),dl);section.append(breakdown);
        if(data.missing.length)section.append(node("p",`${c.remaining}: ${data.missing.map(key=>c.labels[key]).join(", ")}.`,"trip-note"));
        if(data.state.funds!==null)section.append(node("p",`${c.funds}: ${money(data.state.funds,lang)}`));
        if(data.gap!==null)section.append(node("p",`${c.gap}: ${money(data.gap,lang)}`));
        if(data.state.housingMode==="reference"&&!data.example)section.append(node("p",c.noExample,"trip-note"));
        const details=node("details");details.append(node("summary",c.sources),node("p",c.assumptions,"trip-note"),node("p",c.missingNote,"trip-note"));
        const list=node("ul");
        for(const source of data.sources){const item=node("li"),a=node("a",Array.isArray(source.name)?source.name[{ru:0,en:1,jp:2}[lang]]:source.name);a.href=source.url;a.target="_blank";a.rel="noopener noreferrer";item.append(a);if(source.checked)item.append(` · ${source.checked}`);list.append(item);}details.append(list);section.append(details);host.replaceChildren(section);
    }
    function mount(result, answers, lang, onChange, busy=()=>false, priorStep=0) {
        if(answers.goal!=="work"||answers.languagePath==="school")return null;
        const c=copy[lang], model=root.JSGWorkBudget, help=root.JSGWorkReadiness.copy[lang];
        let state=model.normalize(answers.workPlan,answers), step=[0,1,2].includes(priorStep)?priorStep:0;
        const section=node("section",undefined,"work-plan");section.id="work-plan";
        const header=node("div",undefined,"trip-heading"),image=node("img");image.alt="";image.width=1200;image.height=800;image.decoding="async";
        const intro=node("div"),title=node("h2",root.JSGWorkExplorer.pathLabel(answers.workTarget,lang));title.tabIndex=-1;
        const destination=node("p");intro.append(node("p",c.title,"trip-eyebrow"),title,destination);header.append(image,intro);section.append(header);
        const nav=node("nav",undefined,"trip-tabs");nav.setAttribute("aria-label",c.title);
        const tabs=c.tabs.map((label,i)=>{const b=node("button",`${i+1}. ${label}`);b.type="button";b.addEventListener("click",()=>go(i));nav.append(b);return b;});section.append(nav);
        const screens=c.tabs.map(()=>node("div",undefined,"work-plan-screen"));screens.forEach(el=>section.append(el));
        const compact = root.JSGRouteLanguages.resultCopy[lang], brief = node('div'); screens[2].append(brief);
        root.JSGRouteLanguages.guideLinks?.(screens[2], lang, "work");
        const profile=node("dl",undefined,"work-plan-profile");
        ["japanese","education","experience"].forEach((key,i)=>{const item=node("div"),select=document.querySelector(`#routeForm [name="${key}"]`);item.append(node("dt",c.profile[i]),node("dd",[...(select?.options||[])].find(option=>option.value===answers[key])?.textContent||c.unknown));profile.append(item);});
        const profileDetails=node("details",undefined,"work-plan-fold");profileDetails.append(node("summary",help.answers),profile);screens[0].append(profileDetails);
        const readinessHost=node("section");screens[0].append(readinessHost);
        const readiness=root.JSGWorkReadiness.mount(readinessHost,answers,lang,openHelp,{result,busy});
        const advice=result.querySelector(".route-path-advice"),languageDetails=node("details",undefined,"work-plan-fold");
        languageDetails.append(node("summary",help.language));languageDetails.hidden=!advice||advice.hidden;if(advice)languageDetails.append(advice);screens[0].append(languageDetails);
        const guide=result.querySelector(".work-guide"),guideDetails=node("details",undefined,"work-plan-fold");guideDetails.append(node("summary",help.guide));guideDetails.open=answers.workTarget==="undecided";if(guide)guideDetails.append(guide);screens[0].append(guideDetails);
        // Keep existing cautions visible even when the long reference is collapsed.
        if(guide){const cautions=guide.querySelectorAll(".work-requirements .work-caution");for(const caution of cautions)screens[0].insertBefore(caution.cloneNode(true),guideDetails);}
        const regionHost=node("div");screens[0].insertBefore(regionHost,profileDetails);
        const goButton=(parent,label,to)=>{const b=node("button",label,"btn btn-primary");b.type="button";b.addEventListener("click",()=>go(to));parent.append(b);return b;};
        goButton(screens[0],c.next,1);
        const costs=node("div",undefined,"work-plan-costs");screens[1].append(costs);
        const form=node("form",undefined,"trip-form");form.noValidate=true;form.addEventListener("submit",e=>{e.preventDefault();go(2);});
        const fields=node("fieldset");fields.append(node("legend",c.tabs[1]));const grid=node("div",undefined,"trip-fields");fields.append(grid);form.append(fields);costs.append(form);
        const controls={};
        function field(key,label,type,choices,parent=grid){const wrap=node("label",undefined,"trip-field");wrap.append(node("span",label));const el=node(type==="select"?"select":"input");el.name=key;el.id=`work-plan-${key}`;
            if(type==="select")for(const [value,text] of choices){const o=node("option",text);o.value=value;el.append(o);}
            else{el.type=type;if(type==="number"){el.min="0";el.max="100000000";el.step="1";el.inputMode="numeric";}}
            el.value=state[key]??"";controls[key]=el;wrap.append(el);parent.append(wrap);return wrap;}
        field("city",c.city,"select",[["",c.choose],...root.JSGHousingData.cities.map(city=>[city,root.JSGGuideCatalog.cityLabel(city,lang)||city])]);
        field("start",c.start,"month");controls.start.min="2000-01";controls.start.max="2099-12";
        field("months",c.months,"select",Array.from({length:12},(_,i)=>[i+1,`${i+1} ${c.monthUnit}`]));
        field("housing",c.housing,"select",Object.entries(c.housingOptions));field("housingMode",c.mode,"select",Object.entries(c.modes));
        const manual=node("div",undefined,"trip-fields trip-wide");grid.append(manual);
        for(const key of model.housingKeys)field(key,`${c.labels[key]} · ${["fees","deposit"].includes(key)?c.once:c.perMonth}, ¥`,"number",null,manual);
        for(const key of ["flight","documents","insurance"])field(key,`${c.labels[key]} · ${key==="insurance"?c.perMonth:c.once}, ¥`,"number");
        grid.append(node("p",c.missingNote,"trip-note trip-wide"));
        const advanced=node("details",undefined,"trip-options");advanced.append(node("summary",c.amounts));const more=node("div",undefined,"trip-fields");advanced.append(more);fields.append(advanced);
        for(const key of ["living","transport","reserve"])field(key,`${c.labels[key]} · ${key==="reserve"?c.once:c.perMonth}, ¥`,"number",null,more);
        field("funds",c.funds,"number",null,more);more.append(node("p",c.assumptions,"trip-note trip-wide"));
        const finish=node("button",c.finish,"btn btn-primary");finish.type="submit";fields.append(finish);
        const estimate=node("div");costs.append(estimate);
        const first=node("div",undefined,"work-plan-next");first.append(node("h3",help.next),node("strong",readiness.first.title),node("p",readiness.first.body));
        const nextLink=node("button",help.open,"btn btn-secondary");nextLink.type="button";nextLink.dataset.workFirst=readiness.first.target;nextLink.addEventListener("click",()=>openHelp(readiness.first.target));first.append(nextLink);
        const firstDetails=node('details',undefined,'result-details');firstDetails.append(node('summary',help.next),first);screens[2].append(firstDetails);
        if(answers.workTarget==="baito"){const warn=node("p",c.baito,"trip-note"),a=node("a",c.study,"btn btn-secondary");a.href="move.html#study";screens[2].append(warn,a);}
        const finalEstimate=node("div"), costDetails=node('details',undefined,'result-details');costDetails.append(node('summary',compact.costDetails),finalEstimate);screens[2].append(costDetails);goButton(costDetails,c.edit,1);
        const taskDetails=node('details',undefined,'result-details');taskDetails.append(node('summary',c.preparation));const taskList=node("ol");tasks(answers,lang).forEach(task=>taskList.append(node("li",task.title)));taskDetails.append(taskList);screens[2].append(taskDetails);
        const resources=node("div");screens[2].append(resources);
        for(const id of ["work-search","work-documents","work-offer","work-more"]) {const el=guide?.querySelector(`#${id}`);if(el)resources.append(el);}
        guide?.querySelector(".work-steps")?.remove();
        const actions=result.querySelector(".route-result-actions");screens[2].append(actions);
        brief.after(actions);
        result.prepend(section);for(const child of result.children)if(child!==section)child.hidden=true;
        const saveFeedback=root.JSGRouteLanguages.routeSaveFeedback(result);
        const alert=node("p",undefined,"trip-error");alert.setAttribute("role","alert");alert.hidden=true;section.insertBefore(alert,screens[0]);
        function openHelp(target){
            if(busy())return;
            let element;
            if(target==="search"||target==="documents"){
                go(2);if(step!==2)return;element=resources.querySelector(target==="search"?"#work-search":"#work-documents");
            }else{
                go(0);if(target==="language"&&!languageDetails.hidden){languageDetails.open=true;element=languageDetails;}
                else {guideDetails.open=true;element=target==="field"?guide?.querySelector("[data-work-sector]"):guide?.querySelector("#work-requirements");}
            }
            if(!element)return;if(element.tagName==="DETAILS")element.open=true;
            const focus=element.tagName==="DETAILS"?element.querySelector("summary"):element;focus.tabIndex=focus.tabIndex<0?-1:focus.tabIndex;focus.focus({preventScroll:true});element.scrollIntoView({block:"center",behavior:"auto"});
        }
        function valid(){const bad=[...form.elements].find(el=>el.tagName==="INPUT"&&!el.disabled&&!el.validity.valid);if(bad){go(1,false);advanced.open ||= advanced.contains(bad);bad.focus();bad.reportValidity();saveFeedback.notice(c.invalid);alert.textContent=c.invalid;alert.hidden=false;return false;}alert.hidden=true;return true;}
        function go(value,validate=true){if(busy()||value===2&&validate&&!valid())return;step=[0,1,2].includes(value)?value:0;render();if(validate){title.focus({preventScroll:true});section.scrollIntoView({block:"start",behavior:"auto"});}}
        function render(){section.dataset.workStep=String(step);screens.forEach((screen,i)=>screen.hidden=i!==step);tabs.forEach((b,i)=>{b.setAttribute("aria-current",i===step?"step":"false");b.disabled=busy();});fields.disabled=busy();
            root.JSGRouteLanguages.workRegions(regionHost,{
                language:lang,value:state.regions,city:state.city,profile:answers,disabled:busy(),
                rents:root.JSGHousingData.cities.flatMap(city=>root.JSGHousingData.get(city).examples).filter(item=>item.type==="apartment"&&item.high!==null).map(item=>({...item,area:item.area[{ru:0,en:1,jp:2}[lang]]})),
                onChange:value=>{if(busy())return;state=model.normalize({...state,regions:value},answers);render();onChange(state,c.saved,c.storage);},
                onPick:(region,preferences)=>{if(busy())return;const next={...state,city:region.city,regions:preferences};if(next.city!==state.city)for(const key of model.housingKeys)next[key]=null;state=model.normalize(next,answers);for(const [key,control]of Object.entries(controls))control.value=state[key]??"";render();onChange(state,c.saved,c.storage);}
            });
            const city=root.JSGGuideCatalog.cityLabel(state.city,lang)||c.unknown;
            destination.textContent=`${city} · ${state.start?new Intl.DateTimeFormat({ru:"ru-RU",en:"en-US",jp:"ja-JP"}[lang],{year:"numeric",month:"long"}).format(new Date(`${state.start}-01T12:00:00`)):c.choose}`;
            root.JSGRouteLanguages.workGuideSearchCity(guide,state.city?root.JSGWorkGuide.copy[lang].city.replace("{city}",city):root.JSGWorkGuide.copy[lang].anyCity);
            manual.hidden=state.housingMode!=="manual";model.housingKeys.forEach(key=>controls[key].disabled=manual.hidden);controls.housingMode.disabled=state.housing==="employer";
            const src=root.JSGRouteOverview?.cityImage(state.city);image.hidden=!src;if(src)image.src=src;
            const data=model.calculate(state);summary(estimate,data,lang);summary(finalEstimate,data,lang);
            // The unknown amount itself leads to the field that can resolve it.
            for(const host of [estimate,finalEstimate]){
                const missing=[...(!state.city?["city"]:[]),...data.missing.map(key=>model.housingKeys.includes(key)&&state.housingMode==="reference"?"housingMode":key)];
                if(missing.length){const buttons=node("div",undefined,"trip-refinements");buttons.setAttribute("aria-label",help.costs);
                    for(const key of new Set(missing)){if(!controls[key])continue;const b=node("button",`${help.revise}: ${c.labels[key]||c[key]||c.mode}`,"btn btn-secondary");b.type="button";b.dataset.workRefine=key;b.addEventListener("click",()=>{if(busy())return;go(1,false);advanced.open ||= advanced.contains(controls[key]);controls[key].focus();controls[key].scrollIntoView({block:"center",behavior:"auto"});});buttons.append(b);}host.append(buttons);}
            }
            root.JSGRouteLanguages.summary(brief, {
                language:lang, paths:[{title:[root.JSGWorkExplorer.pathLabel(answers.workTarget,lang),root.JSGRouteLanguages.workLabel(state.regions,lang)].filter(Boolean).join(" · "),context:destination.textContent}],
                costs:[{label:`${data.complete?c.total:c.partial} · ${state.months??'—'} ${c.monthUnit}`,value:range(data.totalLow,data.total,lang)}],
                note:c.note,
                pending:[...(!state.city?[compact.city]:[]),...(!state.start?[compact.date]:[]),...data.missing.map(key=>c.labels[key]),...readiness.items.map(item=>item.title)],
                next:{label:readiness.first.title,description:readiness.first.body,run:()=>nextLink.click()},busy:busy(),
            });
            root.JSGRouteLanguages.updateWorkReadiness(readinessHost);
            section.querySelectorAll("button").forEach(button=>{if(!button.closest(".route-result-actions,[data-work-readiness-root]"))button.disabled=busy();});}
        form.addEventListener("change",event=>{if(busy()||!event.target.name)return;const el=event.target;if(!el.validity.valid){el.setAttribute("aria-invalid","true");estimate.replaceChildren(node("p",c.invalid,"trip-error"));alert.textContent=c.invalid;alert.hidden=false;return;}el.removeAttribute("aria-invalid");alert.hidden=true;
            let next={...state,[el.name]:el.value};
            // Changing the housing context must not reuse a quote for another city/type.
            if(["city","housing"].includes(el.name)){for(const key of model.housingKeys)next[key]=null;if(el.name==="housing")next.housingMode=next.housing==="employer"?"manual":"reference";}
            state=model.normalize(next,answers);for(const [key,control] of Object.entries(controls))control.value=state[key]??"";render();onChange(state,c.saved,c.storage);});
        render();return {state:()=>({...state}),update:render,go,valid,title:()=>[root.JSGWorkExplorer.pathLabel(answers.workTarget,lang),root.JSGRouteLanguages.workLabel(state.regions,lang),root.JSGGuideCatalog.cityLabel(state.city,lang)||c.choose].filter(Boolean).join(" · "),tasks:()=>tasks(answers,lang)};
    }
    root.JSGWorkPlan=Object.freeze({copy,tasks,summary,mount});
})(window);
