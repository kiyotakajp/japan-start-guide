export const landingCopy = {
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
  } as const;
export const landingDictionaryKeys = ['travelPlannerAria','uiTravelPlan','uiSaved','travelPlannerTitle','travelPlannerText','buildTripCardTitle','buildTripCardText','readyRoutesCardTitle','readyRoutesCardText','videoTravelOpen'] as const;
export type LandingDictionaryKey = typeof landingDictionaryKeys[number];
