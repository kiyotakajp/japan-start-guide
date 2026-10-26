/* On-demand map links. Address drafts are memory-only, scoped to owner/route/stage. */
(() => {
    "use strict";
    const copy = {
        ru: {
            title:"Район школы",description:"Знакомься с районом кампуса и планируй дорогу от жилья.",kicker:"ТВОЙ НОВЫЙ РАЙОН",hero:"Всё начинается с адреса школы",intro:"Школа и город уже взяты из твоего маршрута. Проверь кампус — и посмотри, что есть рядом.",
            route:"Сохранённый маршрут",stage:"Учебный этап",first:"Первая учёба",next:"Следующая учёба",empty:"В выбранном маршруте пока нет школы с выбранным городом. Выбери учебное заведение и сохрани маршрут в кабинет.",choose:"Открыть мой маршрут",campus:"Кампус / корпус",pick:"Уточни кампус",manualOption:"Другой корпус — ввести адрес",multi:"У школы несколько кампусов. Уточни свой в письме о зачислении: ближайший или главный корпус может не быть твоим.",missing:"Точного адреса этого кампуса в нашем справочнике пока нет. Открой официальный сайт школы и скопируй подтверждённый адрес.",
            manual:"Подтверждённый адрес кампуса",addressHint:"Полный адрес с городом и страной, без ссылки. Не вводи только название города.",schoolImport:"Взять адрес школы из «Я уже в Японии»",schoolImportHint:"Это ранее введённый тобой адрес. Проверь, что он относится к этому учебному этапу.",official:"Сайт школы ↗",source:"Адрес на сайте школы ↗",verified:"Сверено с источником: {date}",check:"Перед поездкой проверь адрес, нужный корпус и вход у школы. Данные могут измениться.",onMap:"Открыть кампус в Google Maps ↗",pending:"Сначала выбери корпус или введи подтверждённый адрес.",
            stations:"Как добраться по данным школы",stationHint:"Ориентиры школы, не полный список станций. Время пешком приблизительное; выход и маршрут нужно проверить.",minutes:"≈ {minutes} мин. пешком",stationSource:"Источник школы ↗",stationMap:"На карте ↗",noStations:"Для этого корпуса ещё нет проверенного списка станций. Найди их на карте или уточни дорогу у школы.",
            nearby:"Что рядом с кампусом?",nearbyHint:"Поиск откроется в Google Maps. Мы не проверяем наличие мест, часы работы, расстояние или доступность услуг — уточняй их в карточке места.",stationsCategory:"Станции",supermarket:"Супермаркеты",pharmacy:"Аптеки / дрогери",convenience:"Конбини",atm:"Банкоматы",post:"Почта",
            commute:"От жилья до учёбы",commuteHint:"Можно указать ближайшую станцию вместо домашнего адреса. Время, пересадки и стоимость покажет карта, а не расчёт сайта.",origin:"Адрес жилья или ближайшая станция",originPlaceholder:"Например: Shinsaibashi Station, Osaka, Japan",housingImport:"Взять адрес жилья из «Я уже в Японии»",mode:"Как добираться",transit:"Общественный транспорт",walking:"Пешком",bicycling:"Велосипед",directions:"Построить маршрут ↗",clear:"Очистить введённые адреса",privacy:"Введённые здесь адреса не сохраняются в аккаунт или память браузера и исчезнут после перезагрузки или выхода. Google Maps получит их только после твоего подтверждения. Геолокацию не запрашиваем.",
            consent:"Открыть Google Maps в новой вкладке и передать следующие данные?",from:"Откуда",to:"Куда / где искать",searchFor:"Что искать",cancelled:"Открытие карты отменено. Адреса не переданы.",opened:"Ссылка передана браузеру. Если новая вкладка не появилась, проверь блокировку всплывающих окон.",invalid:"Проверь полный адрес: от 6 до 400 символов, без ссылки, HTML и переносов строк. Длинный адрес можно заменить ближайшей станцией.",cleared:"Черновики адресов очищены. Ранее сохранённые данные в аккаунте не изменены.",privateSource:"Адрес, введённый тобой; школа его здесь не подтверждала."
        },
        en: {
            title:"School neighbourhood",description:"Explore your campus area and plan the journey from home.",kicker:"YOUR NEW NEIGHBOURHOOD",hero:"Start with your school’s address",intro:"Your school and city come from your saved route. Check the campus, then explore what is nearby.",
            route:"Saved route",stage:"Study stage",first:"First study stage",next:"Further study",empty:"This route has no school with a selected city yet. Choose a school and save the route to your account.",choose:"Open my route",campus:"Campus / building",pick:"Choose your campus",manualOption:"Another building — enter address",multi:"This school has several campuses. Check your admission letter: the nearest or main building may not be yours.",missing:"We do not have a verified address for this campus yet. Copy the confirmed address from the official school website.",
            manual:"Confirmed campus address",addressHint:"Full address including city and country, not a link. Do not enter just a city name.",schoolImport:"Use school address from “I’m in Japan”",schoolImportHint:"You entered this address previously. Check that it belongs to this study stage.",official:"School website ↗",source:"Address on the school website ↗",verified:"Source checked: {date}",check:"Before travelling, confirm the address, building and entrance with the school. Details may change.",onMap:"Open campus in Google Maps ↗",pending:"First choose a building or enter its confirmed address.",
            stations:"Access information from the school",stationHint:"School-provided suggestions, not a complete station list. Walking times are approximate; check the exit and route.",minutes:"≈ {minutes} min. walk",stationSource:"School source ↗",stationMap:"View on map ↗",noStations:"We do not have a verified station list for this building yet. Search on the map or ask the school for directions.",
            nearby:"What is near the campus?",nearbyHint:"Search opens in Google Maps. We do not verify places, opening hours, distances or service availability — check each listing.",stationsCategory:"Stations",supermarket:"Supermarkets",pharmacy:"Pharmacies / drugstores",convenience:"Convenience stores",atm:"ATMs",post:"Post offices",
            commute:"From home to school",commuteHint:"You can use your nearest station instead of your home address. Travel times, changes and fares come from the map, not the site’s budget.",origin:"Home address or nearest station",originPlaceholder:"For example: Shinsaibashi Station, Osaka, Japan",housingImport:"Use home address from “I’m in Japan”",mode:"Travel mode",transit:"Public transport",walking:"Walk",bicycling:"Cycle",directions:"Plan the journey ↗",clear:"Clear entered addresses",privacy:"Addresses entered here are not saved to your account or browser storage and disappear on reload or sign-out. Google Maps receives them only after your confirmation. We do not request geolocation.",
            consent:"Open Google Maps in a new tab and send the following details?",from:"From",to:"To / search area",searchFor:"Search for",cancelled:"Map opening cancelled. No addresses were sent.",opened:"The link was handed to your browser. If no tab appeared, check your pop-up settings.",invalid:"Check the full address: 6–400 characters, with no links, HTML or line breaks. You can replace a long address with a nearby station.",cleared:"Address drafts cleared. Previously saved account details are unchanged.",privateSource:"An address you entered; it has not been verified by the school here."
        },
        jp: {
            title:"学校の周辺",description:"キャンパスの周辺を調べて、住まいからの通学経路を確認しましょう。",kicker:"新しい街での暮らし",hero:"まずは学校の住所から",intro:"学校と都市は保存したルートから表示しています。キャンパスを確認して、周辺を調べましょう。",
            route:"保存したルート",stage:"留学の段階",first:"最初の留学",next:"進学先",empty:"このルートには都市を選択した学校がまだありません。学校を選び、ルートをアカウントに保存してください。",choose:"ルートを開く",campus:"キャンパス・校舎",pick:"キャンパスを選択",manualOption:"別の校舎・住所を入力",multi:"この学校には複数のキャンパスがあります。入学案内で自分の校舎を確認してください。最寄りの校舎や本校とは限りません。",missing:"このキャンパスの確認済み住所はまだありません。学校の公式サイトで確認した住所を入力してください。",
            manual:"確認したキャンパスの住所",addressHint:"都市・国を含む住所を入力してください。URLや都市名だけは入力しないでください。",schoolImport:"「日本に到着した」の学校住所を使う",schoolImportHint:"以前あなたが入力した住所です。この留学段階の住所か確認してください。",official:"学校の公式サイト ↗",source:"学校公式サイトの住所 ↗",verified:"確認日：{date}",check:"出発前に学校へ住所・校舎・入口を確認してください。情報は変更される場合があります。",onMap:"Google マップで校舎を見る ↗",pending:"校舎を選択するか、確認した住所を入力してください。",
            stations:"学校によるアクセス案内",stationHint:"学校が案内する目安であり、全駅の一覧ではありません。徒歩時間は概算です。出口と経路を確認してください。",minutes:"徒歩約{minutes}分",stationSource:"学校の情報源 ↗",stationMap:"地図で見る ↗",noStations:"この校舎の確認済み駅情報はまだありません。地図で探すか学校に確認してください。",
            nearby:"キャンパスの近くで探す",nearbyHint:"Google マップで検索します。施設の有無・営業時間・距離・サービスの提供状況は当サイトでは確認していません。各施設の情報をご確認ください。",stationsCategory:"駅",supermarket:"スーパー",pharmacy:"薬局・ドラッグストア",convenience:"コンビニ",atm:"ATM",post:"郵便局",
            commute:"住まいから学校へ",commuteHint:"自宅の住所ではなく最寄り駅でも検索できます。所要時間・乗換・運賃は地図で確認してください。当サイトの費用計算には追加されません。",origin:"住まいの住所・最寄り駅",originPlaceholder:"例：心斎橋駅、大阪、日本",housingImport:"「日本に到着した」の住まいの住所を使う",mode:"交通手段",transit:"公共交通機関",walking:"徒歩",bicycling:"自転車",directions:"経路を調べる ↗",clear:"入力した住所を消去",privacy:"ここで入力した住所はアカウントやブラウザの保存領域に保存されず、再読み込みやログアウトで消えます。確認後にのみ Google マップへ送信されます。位置情報の取得は行いません。",
            consent:"以下の情報を送信して、Google マップを新しいタブで開きますか？",from:"出発地",to:"目的地・検索地域",searchFor:"検索内容",cancelled:"地図を開く操作を取り消しました。住所は送信していません。",opened:"リンクをブラウザに渡しました。新しいタブが開かない場合はポップアップの設定を確認してください。",invalid:"住所は6〜400文字で、URL・HTML・改行を含めずに入力してください。長い住所は最寄り駅に置き換えられます。",cleared:"住所の下書きを消去しました。アカウントに保存済みの情報は変わりません。",privateSource:"あなたが入力した住所です。ここでは学校による確認は行っていません。"
        }
    };
    for (const [lang,c] of Object.entries(copy)) Object.assign(translations[lang],{viewNeighborhood:c.title,neighborhoodDescription:c.description});
    const drafts = new Map(), selections = new Map();
    let owner = null;
    const model = () => window.JSGSchoolNeighborhood;
    const words = () => copy[currentLanguage] || copy.ru;
    const node = (tag,text = "",className) => { const n=document.createElement(tag);n.textContent=text;if(className)n.className=className;return n; };
    const button = (label,key,action,className="btn btn-secondary") => { const n=node("button",label,className);n.type="button";n.dataset.neighborhoodFocus=key;n.addEventListener("click",action);return n; };
    function link(label,url) {
        const a=node("a",label,"neighborhood-link");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";return a;
    }
    function field(label,control) { const wrapper=node("label","","account-field");wrapper.append(node("span",label),control);return wrapper; }
    function select(key,items,value,action) {
        const n=document.createElement("select");n.dataset.neighborhoodFocus=key;
        for(const [id,label] of items) {const option=node("option",label);option.value=id;n.append(option);}
        n.value=value;n.addEventListener("change",()=>action(n.value));return n;
    }
    function stages(route) { return model().stages(route,JSGGuideCatalog,JSGStudyPlan.schools(JSGGuideCatalog)); }
    function reset() { owner=null;drafts.clear();selections.clear();document.getElementById("schoolNeighborhood")?.replaceChildren(); }
    function open() { setPlannerView("neighborhood",true); }
    function render() {
        const host=document.getElementById("schoolNeighborhood");
        if(!host) return;
        if(owner !== accountState.user?.id) {reset();owner=accountState.user?.id || null;}
        if(!owner) return;
        const prior=host.contains(document.activeElement) ? document.activeElement.dataset.neighborhoodFocus : null;
        const c=words(), context=window.JSGAccountRoute?.currentBudget(), route=context?.route, renderedOwner=owner;
        host.replaceChildren();
        const hero=node("header","","neighborhood-hero");hero.append(node("span",c.kicker,"neighborhood-kicker"),node("h2",c.hero),node("p",c.intro));host.append(hero);
        const routes=accountState.savedItems.filter(item=>item.itemType === "route" && ["study","work","move","travel"].includes(item.metadata?.goal) && item.itemKey === `personal:${item.metadata.goal}`);
        const schoolStages=stages(route);
        // Forget drafts for deleted routes or schools; never revive them if a route changes back later.
        const valid=new Set(routes.flatMap(item=>stages(item).map(stage=>`${item.id}|${stage.identity}`)));
        for(const key of drafts.keys()) if(!valid.has(key)) drafts.delete(key);
        for(const key of selections.keys()) if(!routes.some(item=>item.id === key)) selections.delete(key);
        const controls=node("div","","neighborhood-controls");
        if(routes.length > 1) controls.append(field(c.route,select("route",routes.map(item=>[item.id,window.JSGAccountRoute.displayTitle(item,currentLanguage)]),route?.id,id=>{
            const chosen=routes.find(item=>item.id === id);if(chosen) window.JSGAccountRoute.selectRoute(chosen.itemKey);
        })));
        if(!schoolStages.length) {
            if(controls.childElementCount) host.append(controls);
            const empty=node("section","","neighborhood-card");empty.append(node("p",c.empty));
            const a=node("a",c.choose,"btn btn-primary");a.href="personal-route.html";empty.append(a);host.append(empty);return;
        }
        const stage=schoolStages.find(item=>item.identity === selections.get(route.id)) || schoolStages[0];
        selections.set(route.id,stage.identity);
        const stageLabel=item=>`${item.key === "first" ? c.first : c.next} · ${item.name}`;
        if(schoolStages.length > 1) controls.append(field(c.stage,select("stage",schoolStages.map(item=>[item.identity,stageLabel(item)]),stage.identity,value=>{selections.set(route.id,value);render();})));
        if(controls.childElementCount) host.append(controls);
        const key=`${route.id}|${stage.identity}`;
        if(!drafts.has(key)) drafts.set(key,{campus:stage.campuses.length === 1 ? stage.campuses[0].id : stage.campuses.length ? "" : "manual",address:"",origin:"",mode:"transit"});
        const draft=drafts.get(key), selected=stage.campuses.find(item=>item.id === draft.campus);
        const destination=()=>model().address(draft.campus === "manual" ? draft.address : selected?.address);
        const campus=node("section","","neighborhood-card neighborhood-campus");campus.append(node("span",stage.key === "first" ? c.first : c.next,"neighborhood-kicker"),node("h3",stage.name));
        if(stage.official) campus.append(link(c.official,stage.official));
        const choices=[...(stage.campuses.length ? [["",c.pick],...stage.campuses.map(item=>[item.id,item.name])] : []),["manual",c.manualOption]];
        campus.append(field(c.campus,select("campus",choices,draft.campus,value=>{draft.campus=value;render();})));
        if(stage.campuses.length > 1) campus.append(node("p",c.multi,"neighborhood-muted"));
        if(!stage.campuses.length) campus.append(node("p",c.missing,"neighborhood-muted"));
        const gated=[];
        const update=()=>{for(const [control,isRoute] of gated) control.disabled=!(destination() && (!isRoute || model().address(draft.origin)));};
        const status=node("p","","neighborhood-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
        const announce=value=>{status.textContent=value;};
        function mapAction(kind,extra) {
            const current=()=>accountState.user?.id === renderedOwner && window.JSGAccountRoute?.currentBudget()?.route?.id === route.id && selections.get(route.id) === stage.identity && drafts.get(key) === draft;
            if(!current()) return;
            const address=destination(), start=kind === "directions" ? model().address(draft.origin) : "";
            const end=kind === "station" ? extra.query : address;
            const url=kind === "directions" ? model().directions(start,end,draft.mode) : model().search(end,kind === "nearby" ? extra : "");
            if(!url) {announce(c.invalid);return;}
            const details=[c.consent,start ? `${c.from}: ${start}` : "",`${c.to}: ${end}`,kind === "nearby" ? `${c.searchFor}: ${c[extra === "stations" ? "stationsCategory" : extra]}` : ""].filter(Boolean).join("\n\n");
            if(window.confirm(details) !== true) {announce(c.cancelled);return;}
            if(!current()) return;
            // The private URL exists in the DOM only after explicit confirmation and is removed immediately.
            const a=link("Google Maps",url);document.body.append(a);a.click();a.remove();announce(c.opened);
        }
        if(draft.campus === "manual") {
            const input=node("input");input.type="text";input.maxLength=400;input.value=draft.address;input.autocomplete="off";input.spellcheck=false;input.dataset.neighborhoodFocus="address";input.setAttribute("aria-describedby","neighborhoodAddressHint");
            input.addEventListener("input",()=>{draft.address=input.value;update();});campus.append(field(c.manual,input));
            const hint=node("p",c.addressHint,"neighborhood-muted");hint.id="neighborhoodAddressHint";campus.append(hint,node("p",c.privateSource,"neighborhood-muted"));
        }
        if(stage.key === "first" && model().address(route.arrivalState?.schoolAddress)) {
            campus.append(button(c.schoolImport,"import-school",()=>{draft.address=route.arrivalState.schoolAddress;draft.campus="manual";render();}),node("p",c.schoolImportHint,"neighborhood-muted"));
        }
        if(selected) {
            campus.append(node("p",selected.name,"neighborhood-campus-name"),node("p",selected.address,"neighborhood-address"));
            const source=node("div","","neighborhood-source");source.append(link(c.source,selected.source),node("small",c.verified.replace("{date}",selected.checked)));campus.append(source);
        } else if(draft.campus !== "manual") campus.append(node("p",c.pending,"neighborhood-muted"));
        campus.append(node("p",c.check,"neighborhood-muted"));
        const campusMap=button(c.onMap,"campus-map",()=>mapAction("campus"));gated.push([campusMap,false]);campus.append(campusMap);host.append(campus);
        const columns=node("div","","neighborhood-columns"), local=node("div","","neighborhood-local"), side=node("div","","neighborhood-side");columns.append(local,side);host.append(columns);
        const stations=node("section","","neighborhood-card");stations.append(node("h3",c.stations));
        if(selected?.stations.length) {
            stations.append(node("p",c.stationHint,"neighborhood-muted"));
            const list=node("ul","","neighborhood-stations");
            for(const station of selected.stations) {
                const li=node("li");li.append(node("strong",station.name),node("span",c.minutes.replace("{minutes}",new Intl.NumberFormat(currentLanguage === "jp" ? "ja" : currentLanguage).format(station.minutes))));
                const actions=node("div","","neighborhood-station-actions");actions.append(button(c.stationMap,`station-${station.query}`,()=>mapAction("station",station),"neighborhood-text-button"),link(c.stationSource,station.source));li.append(actions);list.append(li);
            }stations.append(list);
        } else stations.append(node("p",c.noStations,"neighborhood-muted"));
        local.append(stations);
        const nearby=node("section","","neighborhood-card");nearby.append(node("h3",c.nearby),node("p",c.nearbyHint,"neighborhood-muted"));
        const grid=node("div","","neighborhood-places");
        const marks={stations:"駅",supermarket:"食",pharmacy:"薬",convenience:"店",atm:"¥",post:"〒"};
        for(const category of Object.keys(model().categories)) {
            const b=button("",`nearby-${category}`,()=>mapAction("nearby",category),"neighborhood-place");
            const icon=node("span",marks[category],"neighborhood-place-icon");icon.setAttribute("aria-hidden","true");
            b.append(icon,node("span",c[category === "stations" ? "stationsCategory" : category]));gated.push([b,false]);grid.append(b);
        }nearby.append(grid);local.append(nearby);
        const commute=node("section","","neighborhood-card neighborhood-commute");commute.append(node("h3",c.commute),node("p",c.commuteHint,"neighborhood-muted"));
        const origin=node("input");origin.type="text";origin.maxLength=400;origin.value=draft.origin;origin.autocomplete="off";origin.spellcheck=false;origin.placeholder=c.originPlaceholder;origin.dataset.neighborhoodFocus="origin";
        origin.addEventListener("input",()=>{draft.origin=origin.value;update();});commute.append(field(c.origin,origin));
        if(model().address(route.arrivalState?.accommodationAddress)) commute.append(button(c.housingImport,"import-housing",()=>{draft.origin=route.arrivalState.accommodationAddress;render();}));
        commute.append(field(c.mode,select("mode",["transit","walking","bicycling"].map(item=>[item,c[item]]),draft.mode,value=>{draft.mode=value;})));
        const directions=button(c.directions,"directions",()=>mapAction("directions"),"btn btn-primary");gated.push([directions,true]);commute.append(directions);side.append(commute);
        const privacy=node("section","","neighborhood-card neighborhood-privacy");privacy.append(node("p",c.privacy),button(c.clear,"clear",()=>{drafts.clear();render();document.querySelector("#schoolNeighborhood .neighborhood-status").textContent=c.cleared;}));side.append(privacy);
        host.append(status);update();
        // Match using data, not a selector constructed from route/user input.
        if(prior) [...host.querySelectorAll("[data-neighborhood-focus]")].find(item=>item.dataset.neighborhoodFocus === prior)?.focus({preventScroll:true});
    }
    window.JSGAccountNeighborhood=Object.freeze({render,reset,open,label:()=>words().title});
})();
