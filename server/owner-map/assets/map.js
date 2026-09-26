(function () {
    "use strict";
    const M = globalThis.JSGOpportunityMap;
    const $ = id => document.getElementById(id);
    const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
    const url = value => { try { const parsed = new URL(value); return parsed.protocol === "https:" ? parsed.href : ""; } catch { return ""; } };
    const stored = key => { try { return localStorage.getItem(key); } catch { return null; } };
    let language = ["ru", "en", "jp"].includes(stored("siteLanguage")) ? stored("siteLanguage") : "ru";
    const t = (key, values) => globalThis.JSGMapCopy(language, key, values);
    const name = city => city[language];
    const params = new URLSearchParams(location.search);
    let state = M.normalize({ path: params.get("path"), teaching: params.get("teaching"), region: params.get("region"), fields: params.getAll("field"), japanese: params.get("japanese") });
    let selected = M.cities.some(city => city.id === params.get("city")) ? params.get("city") : null;
    let results = [], map = null, markerLayer = null, landLayer = null, labelLayer = null, locked = false, mapPending = false;
    const items = M.schools(), programmes = globalThis.JSGEnglishPrograms.programmes;
    const compact = matchMedia("(max-width: 1199px)"), phone = matchMedia("(max-width: 720px)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const images = new Set(["sapporo", "tokyo", "kyoto", "osaka", "fukuoka", "okinawa", "nara", "kanazawa", "hiroshima"]);
    const photos = globalThis.JSGMapPhotos || {};
    const svg = path => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    const icons = {
        all: svg('<circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5Z"/>'),
        language: svg('<path d="M5 4h14v12H9l-4 4Z"/><path d="M8 8h8M8 12h5"/>'),
        university: svg('<path d="m2 9 10-5 10 5-10 5Zm4 2v6q6 5 12 0v-6M22 9v8"/>'),
        college: svg('<rect x="4" y="5" width="16" height="13" rx="2"/><path d="M9 21h6M12 18v3m-3-12-2 2 2 2m6-4 2 2-2 2"/>'),
        "study-work": svg('<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V3h8v4M3 12q9 6 18 0M12 12v4"/>')
    };
    icons["language-university"] = icons.university; icons["language-college"] = icons.college;
    const building = svg('<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-5h6v5M8 11h1m6 0h1M11 8h2"/>');
    function saveUrl() {
        const q = new URLSearchParams();
        for (const key of ["path", "teaching", "region", "japanese"]) if (state[key] !== M.defaults[key]) q.set(key, state[key]);
        state.fields.forEach(field => q.append("field", field));
        if (selected) q.set("city", selected);
        history.replaceState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}`);
    }
    function updateCopy() {
        document.documentElement.lang = language === "jp" ? "ja" : language;
        document.title = `${t("title")} · Japan Start Guide`;
        document.querySelectorAll("[data-copy]").forEach(element => { element.textContent = t(element.dataset.copy); });
        document.querySelectorAll("[data-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.language === language)));
        $("mapTheme").setAttribute("aria-label", t("theme"));
        $("closeFilters").setAttribute("aria-label", t("close"));
        $("opportunityMap").setAttribute("aria-label", t("mapAria"));
        $("regionSelect").innerHTML = ["any", "north", "kanto", "chubu", "kansai", "west", "south"].map(v => `<option value="${v}">${esc(t(v))}</option>`).join("");
        $("japaneseSelect").innerHTML = ["unknown", "none", "n5", "n3", "n2"].map(v => `<option value="${v}">${esc(t(v))}</option>`).join("");
        $("photoCredits").innerHTML = M.cities.filter(city=>photos[city.id]).map(city=>`<li><strong>${esc(name(city))}</strong> · ${photoCredit(city)}</li>`).join("");
    }
    function controls() {
        const focus = document.activeElement?.dataset;
        const directOpen = document.querySelector("#directPaths")?.open || ["university","college"].includes(state.path);
        const pathHtml = path => {
            const n = M.explore({ ...state, path }, items, programmes).filter(r => r.matches).length;
            return `<button type="button" class="om-path" data-path="${path}" aria-pressed="${state.path === path}"><span class="om-path-icon">${icons[path]}</span><span class="om-path-title">${esc(t(path))}</span><small>${n}</small></button>`;
        };
        $("pathChoices").innerHTML = M.paths.slice(0,5).map(pathHtml).join("") + `<details id="directPaths" class="om-direct"${directOpen ? " open" : ""}><summary>${esc(t("directPaths"))}</summary>${M.paths.slice(5).map(pathHtml).join("")}</details>`;
        $("fieldChoices").innerHTML = Object.keys(M.fields).map(field => `<button type="button" class="om-chip" data-field="${field}" aria-pressed="${state.fields.includes(field)}">${esc(t(field))}</button>`).join("");
        for (const field of ["teaching", "region", "japanese"]) $("mapForm").elements[field].value = state[field];
        $("teachingHint").textContent = state.teaching === "english" ? t("englishHint") : state.fields.length ? t("generalFieldHint") : "";
        if (focus?.path) document.querySelector(`[data-path="${focus.path}"]`)?.focus({ preventScroll: true });
        if (focus?.field) document.querySelector(`[data-field="${focus.field}"]`)?.focus({ preventScroll: true });
    }
    function counts(row) {
        return [["language","schoolsLabel"],["university","universitiesLabel"],["college","collegesLabel"]].map(([type,label]) => `<span>${esc(t(label))}: <b>${row.counts[type]}</b></span>`).join("");
    }
    function thumbnail(city, cover = false) {
        const photo = photos[city.id];
        const src = photo && /^\/owner\/map-assets\/cities\/[a-z]+\.jpg$/.test(photo.src) ? photo.src : images.has(city.id) ? `/assets/images/travel/${city.id}-card.webp` : null;
        if (src) {
            const img = `<img class="${cover ? "om-detail-cover" : "om-city-thumb"}" src="${esc(src)}" alt="${cover ? esc(name(city)) : ""}" loading="lazy" decoding="async" width="${cover ? 400 : 90}" height="${cover ? 150 : 80}">`;
            return cover && photo ? `<figure class="om-city-photo">${img}<figcaption class="om-photo-credit">${esc(t("photo"))}: ${photoCredit(city)}</figcaption></figure>` : img;
        }
        return cover ? "" : `<span class="om-city-illustration" aria-hidden="true">${building}<span>${esc(city.jp)}</span></span>`;
    }
    function photoCredit(city) {
        const p = photos[city.id]; if (!p) return "";
        return `<a href="${esc(url(p.source))}" target="_blank" rel="noopener noreferrer">${esc(p.author)}</a> · <a href="${esc(url(p.licenseUrl))}" target="_blank" rel="noopener noreferrer">${esc(p.license)}</a>`;
    }
    function activeFilters() {
        const active = [];
        if (state.path !== "all") active.push(["path", state.path, t(state.path)]);
        if (state.teaching !== "any") active.push(["teaching", state.teaching, t("teachingEnglish")]);
        if (state.region !== "any") active.push(["region", state.region, t(state.region)]);
        if (state.japanese !== "unknown") active.push(["japanese", state.japanese, t(state.japanese)]);
        state.fields.forEach(field => active.push(["field", field, t(field)]));
        $("activeFilters").innerHTML = active.map(([key,value,label]) => `<button type="button" data-remove="${key}" data-value="${value}" aria-label="${esc(t("remove") + ": " + label)}">${esc(label)} <span aria-hidden="true">×</span></button>`).join("");
    }
    function renderList() {
        const count = row => row.stageItems.flat().length;
        const matches = results.filter(row => row.matches).sort((a,b) => count(b)-count(a) || name(a.city).localeCompare(name(b.city), language === "jp" ? "ja" : language));
        $("resultCount").textContent = matches.length;
        $("mobileCount").textContent = `(${matches.length})`;
        $("filterResultCount").textContent = matches.length;
        $("resultSummary").textContent = t("summary", { n: matches.length, total: results.length });
        $("cityList").innerHTML = matches.length ? matches.map(row => `<button type="button" class="om-city-row" data-city="${row.city.id}" aria-label="${esc(t("openCity") + ": " + name(row.city))}">${thumbnail(row.city)}<span><span class="om-city-name">${esc(name(row.city))}</span><span class="om-city-region">${esc(t(row.city.region))}</span><span class="om-city-counts">${counts(row)}</span></span><span class="om-city-arrow" aria-hidden="true">↗</span></button>`).join("") : `<div class="om-empty">${icons.all}<h3>${esc(t("emptyTitle"))}</h3><p>${esc(t("emptyText"))}</p><button type="button" class="om-reset" data-reset>${esc(t("reset"))}</button></div>`;
        activeFilters();
        renderDetails();
    }
    function schoolHtml(item, city) {
        const fee = M.fee(item, city);
        const money = n => `¥${new Intl.NumberFormat(language === "ru" ? "ru-RU" : language === "jp" ? "ja-JP" : "en-US").format(n)}`;
        const price = fee ? `<p class="om-small">${esc(t("feeLabel"))}</p><p class="om-fee">${esc(money(fee.low))}${fee.high !== fee.low ? "–" + esc(money(fee.high)) : ""}</p><p>${esc(t("feeHint"))}</p><p>${esc(t("feePeriod"))}</p>${fee.insurance ? `<p>${esc(t("feeInsurance"))}</p>` : ""}` : `<p class="om-fee">${esc(t("feeUnknown"))}</p>`;
        const source = url(JSGGuideCatalog.campusUrl(item.school, city.key));
        const feeSource = url(fee?.items[0]?.source?.url || fee?.items[0]?.source);
        return `<article class="om-school"><span class="om-school-name">${esc(JSGGuideCatalog.campusName(item.school, city.key))}</span>${(item.english || []).map(p => `<div class="om-programme"><strong>${esc(p.name)}</strong><p>${esc(p.summary[language])}</p><a href="${esc(url(p.admissions))}" target="_blank" rel="noopener noreferrer">${esc(t("programme"))}</a></div>`).join("")}${price}<div class="om-school-links"><a href="/move.html?school=${item.id}#study">${esc(t("details"))}</a>${source ? `<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">${esc(t("source"))}</a>` : ""}${feeSource ? `<a href="${esc(feeSource)}" target="_blank" rel="noopener noreferrer">${esc(t("feesSource"))}</a>` : ""}</div></article>`;
    }
    function renderDetails() {
        const row = results.find(row => row.city.id === selected);
        $("cityDetails").hidden = !row; $("cityList").hidden = !!row;
        if (!row) { $("cityDetails").replaceChildren(); return; }
        const chain = M.stages(state).length > 1;
        const warnings = [];
        if (row.city.area) warnings.push(t("areaNote"));
        if (chain) warnings.push(t("chainAdvice"));
        if (state.path === "study-work") warnings.push(t("workAdvice"));
        if (state.japanese !== "unknown") warnings.push(t("languageAdvice"));
        if (state.teaching === "english") warnings.push(t("englishAdvice"));
        const stages = row.stageItems.map((schools, index) => {
            if (!schools.length) return "";
            const heading = chain ? t(index ? "secondStage" : "firstStage") : t("options");
            return `<section class="om-stage"><h4>${esc(heading)} · ${schools.length}</h4>${schools.slice(0,2).map(item => schoolHtml(item, row.city)).join("")}${schools.length > 2 ? `<details class="om-stage-more"><summary>${esc(t("moreSchools"))} (+${schools.length - 2})</summary>${schools.slice(2).map(item => schoolHtml(item,row.city)).join("")}</details>` : ""}</section>`;
        }).join("");
        $("cityDetails").innerHTML = `<button type="button" class="om-back" data-back>${esc(t("back"))}</button>${thumbnail(row.city,true)}<h3 tabindex="-1" id="cityDetailTitle">${esc(name(row.city))}</h3><p class="om-small">${esc(t(row.city.region))}</p>${row.matches ? `<p class="om-match-note"><span class="om-live-dot"></span>${esc(t(chain ? "chainMatch" : "oneMatch"))}</p>` : `<div class="om-advice"><strong>${esc(t("whyNot"))}</strong>${row.failures.map(key => `<p>${esc(t(key))}</p>`).join("")}<button type="button" class="om-reset" data-reset>${esc(t("reset"))}</button></div>`}${row.matches ? `<div class="om-detail-cta"><a class="om-primary" href="${esc(M.routeUrl(row.city,state))}">${esc(t("build"))}</a></div><p class="om-small">${esc(t("buildHint"))}</p>` : ""}${stages}${warnings.length ? `<div class="om-advice"><strong>${esc(t("adviceTitle"))}</strong>${warnings.map(w => `<p>${esc(w)}</p>`).join("")}</div>` : ""}`;
    }
    function appendLanguageSources() {
        if (state.japanese === "unknown") return;
        const note = $("cityDetails").lastElementChild;
        if (!note?.classList.contains("om-advice")) return;
        for (const [kind,key] of [["universities","universitiesLabel"],["vocational-schools","collegesLabel"]]) {
            const link = document.createElement("a");
            link.href = `https://www.studyinjapan.go.jp/en/planning/learn-about-schools/${kind}/`;
            link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = `JASSO · ${t(key)} ↗`; note.append(link);
        }
    }
    function setView(view) {
        $("workspace").dataset.view = view === "list" ? "list" : "map";
        document.querySelectorAll("button[data-view]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.view === $("workspace").dataset.view)));
        requestAnimationFrame(() => map?.invalidateSize({ pan: false }));
    }
    function selectCity(id) {
        if (locked || !results.some(row => row.city.id === id)) return;
        selected = id; renderDetails(); appendLanguageSources(); renderMarkers(); saveUrl();
        if (phone.matches) setView("list");
        $("cityDetails").scrollTop = 0;
        $("cityDetailTitle")?.focus({ preventScroll: !phone.matches });
    }
    function render() {
        if (locked) return;
        results = M.explore(state, items, programmes);
        controls(); renderList(); appendLanguageSources(); renderMarkers(); saveUrl();
    }
    function landStyle(feature) {
        const css = getComputedStyle(document.body), japan = feature.properties.name === "Japan";
        return { fillColor: css.getPropertyValue(japan ? "--om-land" : "--ui-soft").trim(), fillOpacity: japan ? 1 : .6,
            color: css.getPropertyValue("--om-coast").trim(), weight: japan ? 1.1 : .55, opacity: japan ? .9 : .5 };
    }
    function mapLabels() {
        if (!map) return;
        labelLayer.clearLayers();
        const labels = language === "ru" ? ["Японское море", "Тихий океан", "Хоккайдо", "Кюсю"] : language === "en" ? ["Sea of Japan", "Pacific Ocean", "Hokkaido", "Kyushu"] : ["日本海", "太平洋", "北海道", "九州"];
        [[39,134],[31.4,141.7],[44.9,140.4],[31.6,129]].forEach((point,i) => L.marker(point, { interactive: false, keyboard: false, icon: L.divIcon({className:"om-place-label",html:esc(labels[i]),iconSize:[110,20]}) }).addTo(labelLayer));
    }
    function renderMarkers() {
        if (!map || !markerLayer || locked) return;
        markerLayer.clearLayers();
        // Merge screen-overlapping points into an honest expandable cluster.
        // Every location remains in the list; coordinates are never moved to fit labels.
        const priorities = ["tokyo","kyoto","fukuoka","sapporo","sendai","nagoya"];
        const priority = row => priorities.includes(row.city.id) ? priorities.indexOf(row.city.id) : 20;
        const pending = results.slice().sort((a,b) => priority(a)-priority(b)), groups = [];
        while (pending.length) {
            const group = [pending.shift()];
            const point = map.latLngToLayerPoint([group[0].city.lat, group[0].city.lng]);
            for (let i = pending.length - 1; i >= 0; i--) {
                if (point.distanceTo(map.latLngToLayerPoint([pending[i].city.lat,pending[i].city.lng])) < 29) group.push(...pending.splice(i,1));
            }
            groups.push(group);
        }
        for (const group of groups) {
            const n = group.filter(row => row.matches).length, hasData = group.some(row => row.available.length), chosen = group.some(row => row.city.id === selected);
            const position = [group.reduce((sum,r) => sum+r.city.lat,0)/group.length, group.reduce((sum,r) => sum+r.city.lng,0)/group.length];
            const label = group.map(row => name(row.city)).join(" · ");
            const status = t(n ? "legendMatch" : hasData ? "legendOther" : "legendEmpty");
            const marker = L.marker(position, { keyboard: true, title: `${label} — ${status}${group.length > 1 ? ` (${n}/${group.length})` : ""}`, alt: label,
                icon: L.divIcon({className:`om-marker ${n ? "is-match" : hasData ? "is-other" : "is-empty"}${chosen ? " is-selected" : ""}${group.length > 1 ? " is-cluster" : ""}`, html:group.length > 1 ? `<span class="om-cluster-core">${n}<small>/${group.length}</small></span>` : '<span class="om-marker-core"></span>',iconSize:[40,40],iconAnchor:[20,20]}), zIndexOffset:chosen ? 1000 : n ? 500 : 0 }).addTo(markerLayer);
            const element = marker.getElement();
            if (element) { element.setAttribute("role","button"); element.setAttribute("aria-label",marker.options.title); element.dataset.mapCity = group.length === 1 ? group[0].city.id : "cluster"; }
            marker.on("click", () => group.length === 1 ? selectCity(group[0].city.id) : map.fitBounds(group.map(row => [row.city.lat,row.city.lng]),{padding:[65,65],maxZoom:10,animate:!reduce.matches}));
            element?.addEventListener("keydown", event => { if (event.key === " ") { event.preventDefault(); marker.fire("click"); } });
            if (group.length === 1 && (group[0].city.major || map.getZoom() >= 7 || chosen)) marker.bindTooltip(esc(name(group[0].city)),{permanent:true,direction:group[0].city.id === "kyoto" ? "top" : "right",offset:[8,0],className:"om-city-label"});
            else if (group.length > 1) {
                const left = ["kyoto","fukuoka"].includes(group[0].city.id);
                marker.bindTooltip(`${esc(name(group[0].city))} +${group.length-1}`,{permanent:true,direction:left?"left":"right",offset:[left?-8:8,group[0].city.id==="kyoto"?-10:group[0].city.id==="hiroshima"?10:0],className:"om-city-label"});
            }
        }
    }
    async function startMap() {
        if (mapPending || locked) return;
        mapPending = true; $("mapError").hidden = true;
        try {
            if (!globalThis.L) throw new Error("Map library unavailable");
            if (!map) {
                map = L.map("opportunityMap", {zoomControl:false,minZoom:4,maxZoom:10,zoomSnap:.25,scrollWheelZoom:false,maxBounds:[[20,117],[50,154]],maxBoundsViscosity:.8,zoomAnimation:!reduce.matches,fadeAnimation:!reduce.matches,markerZoomAnimation:!reduce.matches});
                L.control.zoom({position:"bottomright"}).addTo(map);
                map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com" target="_blank" rel="noopener noreferrer">Natural Earth</a>');
                markerLayer = L.layerGroup().addTo(map); labelLayer = L.layerGroup().addTo(map);
                map.fitBounds([[25.7,127],[45.3,145]],{padding:[22,50],animate:false});
                map.on("zoomend moveend", renderMarkers);
                new ResizeObserver(() => map?.invalidateSize({pan:false})).observe($("opportunityMap"));
            }
            const response = await fetch("/owner/map-assets/geography.json",{credentials:"same-origin",cache:"no-store"});
            if (!response.ok) throw new Error("Map data unavailable");
            const data = await response.json();
            if (locked) return;
            if (data.type !== "FeatureCollection") throw new Error("Invalid map data");
            if (landLayer) map.removeLayer(landLayer);
            landLayer = L.geoJSON(data,{interactive:false,style:landStyle}).addTo(map);
            landLayer.bringToBack(); mapLabels(); renderMarkers();
        } catch { $("mapError").hidden = false; }
        finally { mapPending = false; }
    }
    function reset() { state = M.normalize(); selected = null; render(); }
    $("mapForm").addEventListener("submit", event => event.preventDefault());
    $("mapForm").addEventListener("reset", event => { event.preventDefault(); reset(); });
    $("mapForm").addEventListener("click", event => {
        const path = event.target.closest("[data-path]"), field = event.target.closest("[data-field]");
        if (path) state.path = path.dataset.path;
        else if (field) state.fields = state.fields.includes(field.dataset.field) ? state.fields.filter(f => f !== field.dataset.field) : [...state.fields,field.dataset.field];
        else return;
        render();
    });
    $("mapForm").addEventListener("change", event => {
        if (!["teaching","region","japanese"].includes(event.target.name)) return;
        state = M.normalize({...state,[event.target.name]:event.target.value}); render();
    });
    document.addEventListener("click", event => {
        const city = event.target.closest("[data-city]"), remove = event.target.closest("[data-remove]");
        if (city) selectCity(city.dataset.city);
        if (event.target.closest("[data-back]")) { const previous = selected; selected = null; renderList(); renderMarkers(); saveUrl(); document.querySelector(`[data-city="${previous}"]`)?.focus({preventScroll:true}); }
        if (event.target.closest("[data-reset]")) reset();
        if (remove) {
            const key = remove.dataset.remove;
            if (key === "field") state.fields = state.fields.filter(f => f !== remove.dataset.value);
            else if (Object.hasOwn(M.defaults,key)) state[key] = M.defaults[key];
            render(); $("resultsTitle").setAttribute("tabindex","-1"); $("resultsTitle").focus({preventScroll:true});
        }
        const lang = event.target.closest("[data-language]");
        if (lang) { language = lang.dataset.language; try { localStorage.setItem("siteLanguage",language); } catch {} updateCopy(); render(); mapLabels(); }
        const view = event.target.closest("button[data-view]"); if (view) setView(view.dataset.view);
    });
    $("mapTheme").addEventListener("click", () => {
        const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = theme; try { localStorage.setItem("siteTheme",theme); } catch {}
        landLayer?.setStyle(landStyle);
    });
    const panel = $("filtersPanel");
    function syncPanel() { if (panel.open) panel.close(); if (!compact.matches) panel.open = true; }
    function closePanel() { if (compact.matches && panel.open) { panel.close(); $("openFilters").focus({preventScroll:true}); } }
    $("openFilters").addEventListener("click", () => { if (!panel.open) { panel.showModal(); $("closeFilters").focus({preventScroll:true}); } });
    $("closeFilters").addEventListener("click",closePanel);
    $("applyMobileFilters").addEventListener("click", () => {
        closePanel(); if (phone.matches) setView("list");
        $("resultsTitle").setAttribute("tabindex","-1"); $("resultsTitle").focus({preventScroll:!phone.matches});
    });
    compact.addEventListener("change",syncPanel);
    $("fitMap").addEventListener("click", () => map?.fitBounds([[25.7,127],[45.3,145]],{padding:[22,50],animate:!reduce.matches}));
    $("retryMap").addEventListener("click",startMap);
    async function checkAccess() {
        try {
            const response = await fetch("/api/owner-tools",{credentials:"same-origin",cache:"no-store"});
            const payload = await response.json();
            if ((response.status === 401 || response.status === 403 || response.status === 503) || response.ok && !payload.tools?.some(tool => tool.id === "opportunity-map")) {
                locked = true; map?.remove(); map = null;
                $("mapMain").hidden = true; if (panel.open) panel.close();
                $("mapSessionNotice").innerHTML = `<p>${esc(t("expired"))}</p><a href="/account.html">${esc(t("cabinet"))}</a>`; $("mapSessionNotice").hidden = false;
            }
        } catch { /* A temporary network failure never grants new server access. */ }
    }
    window.addEventListener("pageshow",checkAccess);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkAccess(); });
    setInterval(checkAccess,60000);
    updateCopy(); syncPanel(); render(); startMap();
})();
