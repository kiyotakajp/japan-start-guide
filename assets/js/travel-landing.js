/* Travel landing presentation only. The existing planner owns routes, maps and budget. */
(function () {
    "use strict";
    const root = document.querySelector(".travel-page .tl-landing");
    if (!root) return;
    const copy = {
        eyebrow: ["Путешествия по Японии", "Travel around Japan", "日本を旅しよう"],
        title: ["Спланируй свою Японию", "Plan your own Japan", "あなただけの日本旅を"],
        intro: ["Выбери готовый маршрут или собери поездку сам. Карта, города и расчёт бюджета — в одном месте.", "Choose a ready-made route or create your own trip. Maps, cities and a budget estimate, all in one place.", "モデルコースを選んでも、自分で組み立てても。地図、街、予算の目安を一つの場所で。"],
        budgetAction: ["Рассчитать бюджет", "Estimate my budget", "予算を計算"],
        aside: ["Больше, чем просто путешествие", "More than just a trip", "旅の、その先へ"],
        stamp: ["Открывай. Исследуй. Вдохновляйся.", "Discover. Explore. Be inspired.", "見つける。巡る。心が動く。"],
        planning: ["Планирование поездки", "Plan your journey", "旅の計画"],
        cities: ["Города", "Cities", "街"], seasons: ["Сезоны", "Seasons", "季節"],
        pins: ["Свои отметки", "Your places", "自分のスポット"], flexible: ["Гибкость", "Flexibility", "自由に計画"],
        routes: ["По дням", "Day by day", "日程別"], estimate: ["Примерный бюджет", "Budget estimate", "予算の目安"], tips: ["Советы", "Tips", "ヒント"],
        videoEyebrow: ["Видео и личный опыт", "Videos and real experiences", "動画と実体験"],
        videoTitle: ["Есть вопрос? Посмотри мои видеоответы", "Have a question? Watch my video answers", "気になることは、動画でも確認"],
        videoText: ["Поездки, расходы и жизнь в Японии — реальные выпуски Max in Japan, собранные по темам.", "Travel, costs and daily life in Japan — real Max in Japan episodes organised by topic. Videos are in Russian.", "旅行、費用、日本での暮らし。Max in Japanの実体験をテーマ別に紹介します。動画はロシア語です。"],
        videoCaption: ["Когда и куда ехать в Японию? · Max in Japan", "When and where to travel in Japan · Max in Japan", "日本旅行はいつ、どこへ？ · Max in Japan"],
        shortcuts: ["Полезное для поездки", "Travel tools", "旅に役立つツール"],
        flights: ["Перелёт и бюджет", "Flights and budget", "航空券と予算"],
        stay: ["Жильё и расходы", "Stays and costs", "宿泊と費用"],
        transport: ["Транспорт и маршруты", "Transport and routes", "交通とコース"],
        places: ["Города и места", "Cities and places", "街とスポット"],
        food: ["Еда и вечерние прогулки", "Food and evening walks", "グルメと夜の散歩"],
        services: ["Помощь с поездкой", "Help with your trip", "旅行のサポート"]
    };
    function translate() {
        const language = { ru: 0, en: 1, jp: 2 }[window.appI18n?.getLanguage()] ?? 0;
        root.querySelectorAll("[data-travel-copy]").forEach(node => {
            node.textContent = copy[node.dataset.travelCopy][language];
        });
        root.querySelectorAll("[data-travel-label]").forEach(node => {
            node.setAttribute("aria-label", copy[node.dataset.travelLabel][language]);
        });
    }
    function revealBuildLink() {
        if (location.hash === "#buildTripSection" && typeof window.activateTravelMode === "function") {
            window.activateTravelMode("build", { scroll: false });
        }
    }
    root.querySelectorAll("[data-travel-build-link]").forEach(link => link.addEventListener("click", () => {
        // Also works when the same anchor is clicked again after switching modes.
        if (typeof window.activateTravelMode === "function") window.activateTravelMode("build", { scroll: false });
    }));
    root.querySelectorAll('a[href="#readyRoutes"]').forEach(link => link.addEventListener("click", () => {
        if (typeof window.activateTravelMode === "function") window.activateTravelMode("routes", { scroll: false });
    }));
    window.addEventListener("hashchange", revealBuildLink);
    window.addEventListener("languageChanged", translate);
    const poster = root.querySelector("[data-travel-video-poster]");
    if (poster) {
        const fallback = () => {
            if (poster.src.endsWith("/maxresdefault.jpg")) poster.src = "https://i.ytimg.com/vi/L6GhfrR2G1A/hqdefault.jpg";
        };
        poster.addEventListener("error", fallback, { once: true });
        const checkPreview = () => {
            if (poster.naturalWidth > 0 && poster.naturalWidth <= 120) fallback();
        };
        poster.addEventListener("load", checkPreview, { once: true });
        if (poster.complete) {
            if (!poster.naturalWidth) fallback(); else checkPreview();
        }
    }
    translate();
    revealBuildLink();
})();
