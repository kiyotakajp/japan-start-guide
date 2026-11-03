(function () {
    "use strict";
    // The same locally hosted geography as the study map: no tile service or API key.
    const copy = {
        ru: { title: "Найди своё путешествие", intro: "Выбери маршрут — увидишь, куда ехать и в каком порядке.", all: "Все города", routes: "Маршруты", days: "дн.", stops: "остановок", journey: "Твоё путешествие", cities: "Города для поездки", cityHint: "Нажми на город, чтобы найти его на карте.", places: "Что посмотреть", focus: "Показать на карте", fit: "Вся Япония", budget: "Рассчитать поездку", details: "План по дням", note: "Обзорная карта, как в разделе учёбы. Линия показывает порядок городов, а не точный путь по дорогам или железной дороге. Для адресов и навигации используй подробную карту.", loading: "Загружаем карту…", error: "Не удалось загрузить подложку. Маршруты и список остановок доступны.", retry: "Повторить", selected: "Выбранный маршрут", categories: { all: "Все", classic: "Первый раз", culture: "Культура", food: "Еда", shopping: "Шопинг", nature: "Природа" } },
        en: { title: "Find your Japan trip", intro: "Choose a route to see where to go and in what order.", all: "All cities", routes: "Routes", days: "days", stops: "stops", journey: "Your journey", cities: "Cities to explore", cityHint: "Select a city to find it on the map.", places: "Things to see", focus: "Show on map", fit: "All Japan", budget: "Estimate trip cost", details: "Day-by-day plan", note: "An overview map, like the study map. Lines show the order of cities, not exact road or rail directions. Use a detailed map for addresses and navigation.", loading: "Loading map…", error: "The base map could not load. Routes and stops are still available.", retry: "Try again", selected: "Selected route", categories: { all: "All", classic: "First trip", culture: "Culture", food: "Food", shopping: "Shopping", nature: "Nature" } },
        jp: { title: "日本の旅を見つけよう", intro: "コースを選んで、訪れる都市と順番を確認しましょう。", all: "すべての都市", routes: "コース", days: "日間", stops: "都市", journey: "あなたの旅", cities: "旅先の都市", cityHint: "都市を押すと地図で位置を確認できます。", places: "観光スポット", focus: "地図で見る", fit: "日本全体", budget: "旅費を計算", details: "日ごとのプラン", note: "留学マップと同じ概要地図です。線は都市を訪れる順番を示し、道路や鉄道の正確な経路ではありません。住所検索や移動には詳細な地図を使ってください。", loading: "地図を読み込み中…", error: "背景地図を読み込めませんでした。コースと都市一覧は利用できます。", retry: "再試行", selected: "選択中のコース", categories: { all: "すべて", classic: "初めて", culture: "文化", food: "食べ物", shopping: "買い物", nature: "自然" } }
    };
    const names = {
        tokyo: ["Токио", "東京"], kyoto: ["Киото", "京都"], osaka: ["Осака", "大阪"], nara: ["Нара", "奈良"], kanazawa: ["Канадзава", "金沢"], hakone: ["Хаконе", "箱根"], hiroshima: ["Хиросима", "広島"], fukuoka: ["Фукуока", "福岡"], sapporo: ["Саппоро", "札幌"], okinawa: ["Окинава", "沖縄"]
    };
    const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

    function attach(map, api) {
        const choices = document.getElementById("travelMapChoices");
        const itinerary = document.getElementById("travelMapItinerary");
        const status = document.getElementById("travelMapStatus");
        const fit = document.getElementById("travelMapFit");
        const workspace = choices?.closest(".travel-map-workspace");
        if (!workspace || !itinerary || !status || !fit) return { render() {} };
        workspace.closest(".map-section").classList.add("has-travel-explorer");
        let lastKey = "", geography = null, loading = false, failed = false, disposed = false, firstVisible = true;
        let controller = null, focusedCity = "", feedback = null, requestTimeout = null;
        const language = () => copy[api.getState().language] ? api.getState().language : "ru";
        const c = () => copy[language()];
        const localized = value => typeof value === "string" ? value : value?.[language()] || value?.ru || "";
        const cityName = city => names[city.id]?.[language() === "jp" ? 1 : 0] && language() !== "en" ? names[city.id][language() === "jp" ? 1 : 0] : city.name;
        const cityIds = route => route.cityIds.filter(id => api.getState().cities.some(city => city.id === id));
        const stopCount = count => language() === "ru" ? `${count} ${{ one: "остановка", few: "остановки", many: "остановок", other: "остановки" }[new Intl.PluralRules("ru").select(count)]}` : `${count} ${c().stops}`;
        function placesMarkup(city) {
            const places = api.getPlaces?.(city.id) || [];
            const content = places.length ? `<ul>${places.map(place => `<li><strong>${esc(place.name)}</strong><p>${esc(localized(place.description))}</p></li>`).join("")}</ul>` : `<p>${esc(localized(city.description))}</p>`;
            return `<details class="tm-places"><summary data-tm-places="${esc(city.id)}">${c().places}</summary>${content}</details>`;
        }
        const motion = () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const fitJapan = () => { map.invalidateSize(); map.fitBounds([[25.8, 127], [45.5, 146]], { padding: [24, 34], animate: motion() }); };

        function landStyle(feature) {
            const dark = document.documentElement.dataset.theme === "dark";
            const japan = feature.properties?.name === "Japan";
            return { fillColor: dark ? "#384761" : "#fdfdff", color: dark ? "#6a7c9f" : "#aabbd5", weight: japan ? 1.1 : .55, opacity: japan ? .9 : .5, fillOpacity: japan ? 1 : .6, interactive: false };
        }
        function renderStatus() {
            if (disposed) return;
            const text = c(), sourceLabels = { ru: ["Источники карты", "Лицензия Leaflet"], en: ["Map sources", "Leaflet licence"], jp: ["地図の出典", "Leaflet のライセンス"] }[language()];
            const view = { language: language(), loading, failed, copy: { loading: text.loading, error: text.error, retry: text.retry,
                fit: text.fit, note: text.note, sources: sourceLabels[0], licence: sourceLabels[1] } };
            if (feedback) feedback.refresh(view);
            else feedback = window.JSGTravelView.mountMapFeedback(document.getElementById("customPlacesList"), {
                status, fit, note: document.getElementById("travelMapNote"), sources: document.getElementById("travelMapSourcesTitle"),
                licence: document.getElementById("travelMapLicence")
            }, view, { retry: loadGeography, fit: fitJapan });
        }
        async function loadGeography() {
            if (loading || disposed) return;
            loading = true; failed = false; renderStatus();
            controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000);
            requestTimeout = timeout;
            try {
                const response = await fetch("/map-assets/geography.json", { credentials: "same-origin", signal: controller.signal });
                if (!response.ok) throw new Error("Geography unavailable");
                const data = await response.json();
                if (data.type !== "FeatureCollection" || !data.features?.some(feature => feature.properties?.name === "Japan")) throw new Error("Invalid geography");
                if (disposed) return;
                geography = L.geoJSON(data, { style: landStyle, interactive: false }).addTo(map);
                geography.bringToBack();
            } catch {
                if (!disposed) failed = true;
            } finally {
                clearTimeout(timeout); loading = false;
                if (requestTimeout === timeout) requestTimeout = null;
                if (!disposed) renderStatus();
            }
        }
        function updateLabels() {
            const state = api.getState();
            const route = state.routes.find(item => item.id === state.activeRouteId);
            const active = new Set(route ? cityIds(route) : []);
            const boxes = [];
            for (const city of state.cities) {
                const marker = api.markers[city.id];
                if (!marker) continue;
                // The route has its own numbered markers; avoid duplicate keyboard stops.
                if (active.has(city.id)) { if (map.hasLayer(marker)) map.removeLayer(marker); continue; }
                if (!map.hasLayer(marker)) marker.addTo(map);
                marker.setOpacity(route ? .35 : 1);
                const point = map.latLngToContainerPoint([city.lat, city.lng]);
                const overlaps = boxes.some(box => Math.abs(box.x - point.x) < 90 && Math.abs(box.y - point.y) < 36);
                marker.closeTooltip();
                if (!route && !overlaps) { marker.openTooltip(); boxes.push(point); }
            }
        }
        function render() {
            if (disposed) return;
            const state = api.getState(), text = c();
            const key = JSON.stringify([state.activeRouteId, state.filter, language()]);
            if (key === lastKey) return;
            lastKey = key;
            const route = state.routes.find(item => item.id === state.activeRouteId);
            const routes = state.routes.filter(item => state.filter === "all" || item.category === state.filter);
            const focus = document.activeElement;
            const focusKey = workspace.contains(focus) ? ["data-tm-route", "data-tm-filter", "data-tm-action", "data-tm-city", "data-tm-places"].find(attr => focus.hasAttribute(attr)) : null;
            const focusValue = focusKey ? focus.getAttribute(focusKey) : "";
            const scroll = choices.querySelector(".tm-route-list")?.scrollTop || 0;
            choices.innerHTML = `<header class="tm-panel-head"><span class="tm-eyebrow">JAPAN · EXPLORE</span><h3 id="travelMapRoutesTitle">${text.title}</h3><p>${text.intro}</p></header>
                <div class="tm-filters" role="group" aria-label="${text.routes}">${Object.entries(text.categories).map(([id, label]) => `<button type="button" data-tm-filter="${id}" aria-pressed="${state.filter === id}">${label}</button>`).join("")}</div>
                <button type="button" class="tm-all" data-tm-action="all" aria-pressed="${!route}"><span aria-hidden="true">◎</span> ${text.all}<span class="tm-count">${state.cities.length}</span></button>
                <div class="tm-list-label">${text.routes}<span>${routes.length}</span></div>
                <div class="tm-route-list">${routes.map(item => `<button type="button" class="tm-route" data-tm-route="${esc(item.id)}" aria-pressed="${route?.id === item.id}"><span class="tm-route-icon" aria-hidden="true">${esc(item.icon || "↗")}</span><span><strong>${esc(localized(item.title))}</strong><small>${item.days} ${text.days} · ${stopCount(cityIds(item).length)}</small></span><span class="tm-route-arrow" aria-hidden="true">↗</span></button>`).join("")}</div>`;
            const stops = route ? cityIds(route).map(id => state.cities.find(city => city.id === id)) : state.cities;
            itinerary.innerHTML = `<header class="tm-panel-head"><span class="tm-eyebrow">${route ? text.journey : text.cities}</span><h3 id="travelMapStopsTitle">${route ? esc(localized(route.title)) : text.all}</h3><p>${route ? `${route.days} ${text.days} · ${stopCount(stops.length)}` : text.cityHint}</p></header>
                ${route ? `<p class="tm-summary">${esc(localized(route.summary))}</p><div class="tm-actions"><button type="button" data-tm-action="budget">${text.budget} ↗</button><button type="button" data-tm-action="details">${text.details} ↓</button></div>` : ""}
                <ol class="tm-stops">${stops.map((city, index) => `<li data-tm-stop="${esc(city.id)}"><button type="button" class="tm-stop" data-tm-city="${esc(city.id)}" aria-label="${text.focus}: ${esc(cityName(city))}"><span class="tm-photo"><img src="${esc(city.image)}" alt="" loading="lazy" decoding="async">${route ? `<b>${index + 1}</b>` : ""}</span><span><strong>${esc(cityName(city))}</strong><small>${esc((city.tags?.[language()] || city.tags?.ru || []).join(" · "))}</small></span><span aria-hidden="true">↗</span></button>${placesMarkup(city)}</li>`).join("")}</ol>`;
            choices.querySelector(".tm-route-list").scrollTop = scroll;
            if (focusKey) [...workspace.querySelectorAll(`[${focusKey}]`)].find(node => node.getAttribute(focusKey) === focusValue)?.focus({ preventScroll: true });
            for (const city of state.cities) {
                const marker = api.markers[city.id];
                if (!marker) continue;
                const label = document.createElement("span"); label.textContent = cityName(city);
                if (marker.getTooltip()) marker.setTooltipContent(label);
                else marker.bindTooltip(label, { permanent: true, direction: "top", offset: [0, -8], className: "tm-city-label" });
            }
            updateLabels(); renderStatus();
        }
        function handleClick(event) {
            const button = event.target.closest("button");
            if (!button || !workspace.contains(button)) return;
            if (button.dataset.tmRoute) api.chooseRoute(button.dataset.tmRoute);
            else if (button.dataset.tmFilter) api.chooseFilter(button.dataset.tmFilter);
            else if (button.dataset.tmCity) {
                const city = api.getState().cities.find(item => item.id === button.dataset.tmCity);
                if (!city) return;
                focusedCity = city.id;
                workspace.querySelectorAll("[data-tm-stop]").forEach(row => row.classList.toggle("is-focused", row.dataset.tmStop === focusedCity));
                map.setView([city.lat, city.lng], 8, { animate: motion() });
                if (map.hasLayer(api.markers[city.id])) api.markers[city.id].openPopup();
                // On a phone the map is above the stop list, so bring it back into view.
                if (window.matchMedia?.("(max-width: 760px)").matches) map.getContainer().scrollIntoView({ behavior: motion() ? "smooth" : "auto", block: "center" });
            } else if (button.dataset.tmAction === "all") {
                api.clearRoute(); api.chooseFilter("all"); fitJapan();
            } else if (button.dataset.tmAction === "budget") {
                api.showBudget?.(api.getState().activeRouteId);
            } else if (button.dataset.tmAction === "details") api.showRouteDetails?.(api.getState().activeRouteId);
        }
        function resize() {
            if (disposed || !workspace.getBoundingClientRect().width) return;
            map.invalidateSize();
            if (firstVisible) { firstVisible = false; if (!api.getState().activeRouteId) fitJapan(); }
        }
        const observer = new MutationObserver(() => { if (!disposed) geography?.setStyle(landStyle); });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        const resizeObserver = window.ResizeObserver ? new ResizeObserver(resize) : null;
        resizeObserver?.observe(map.getContainer());
        window.addEventListener("resize", resize);
        map.on("zoomend moveend", updateLabels);
        workspace.addEventListener("click", handleClick);
        const hide = event => { if (!event.persisted) destroy(); };
        window.addEventListener("pagehide", hide);
        function destroy() {
            if (disposed) return;
            disposed = true; controller?.abort(); observer.disconnect(); resizeObserver?.disconnect();
            if (requestTimeout !== null) clearTimeout(requestTimeout);
            requestTimeout = null; window.removeEventListener("pagehide", hide); map.off("unload", destroy);
            window.removeEventListener("resize", resize); map.off("zoomend moveend", updateLabels);
            workspace.removeEventListener("click", handleClick); feedback?.retire();
        }
        map.on("unload", destroy);
        render(); resize(); loadGeography();
        return { render, destroy };
    }
    window.JSGTravelMap = Object.freeze({ attach });
}());
