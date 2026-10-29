let japanMap = null;
let isMapReady = false;
let isAddingCustomMarker = false;
let currentSeason = "all";
let selectedCityId = "";
let currentRouteFilter = "all";
let activeRouteId = "";
let currentTravelMode = "";
let cityPlaceLayer = null;
let routeMapLayer = null;
let travelMapExplorer = null;

const expandedRouteIds = new Set();

const mapMarkers = {};
const customMarkers = {};

function readTravelLocal(key, fallback, valid) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        return valid(value) ? value : fallback;
    } catch { return fallback; } // A failed read must not erase the original record.
}
const savedPlaceStatuses = readTravelLocal("japanPlaceStatuses", {}, value => value && typeof value === "object" && !Array.isArray(value));
const customPlaces = readTravelLocal("customJapanPlaces", [], Array.isArray).filter(place =>
    place && typeof place === "object" && typeof place.id === "string" && place.id.length > 0 &&
    Number.isFinite(place.lat) && Math.abs(place.lat) <= 90 && Number.isFinite(place.lng) && Math.abs(place.lng) <= 180);

const cities = [
    {
        id: "tokyo",
        name: "Tokyo",
        lat: 35.6812,
        lng: 139.7671,
        seasons: ["spring", "autumn", "winter"],
        image: "assets/images/travel/tokyo-card.webp",
        crowd: "high",
        rating: 5,
        tags: {
            ru: ["Город", "Еда", "Шопинг"],
            en: ["City", "Food", "Shopping"],
            jp: ["都会", "食べ物", "買い物"]
        },
        description: {
            ru: "Огромный город, где можно увидеть современную Японию: Shibuya, Shinjuku, Akihabara, еда, магазины, ночная жизнь и яркую атмосферу мегаполиса.",
            en: "A huge city where you can see modern Japan: Shibuya, Shinjuku, Akihabara, food, shopping, nightlife, and the energy of a true megacity.",
            jp: "渋谷、新宿、秋葉原、食べ物、買い物、夜の街など、現代の日本と大都市のエネルギーを楽しめる町です。"
        }
    },
    {
        id: "kyoto",
        name: "Kyoto",
        lat: 35.0116,
        lng: 135.7681,
        seasons: ["spring", "autumn", "winter"],
        image: "assets/images/travel/kyoto-card.webp",
        crowd: "high",
        rating: 5,
        tags: {
            ru: ["Храмы", "Классика", "Культура"],
            en: ["Temples", "Classic", "Culture"],
            jp: ["お寺", "定番", "文化"]
        },
        description: {
            ru: "Классическая Япония: храмы, старые улицы, бамбуковый лес, чайные районы и сильная атмосфера традиционной культуры и спокойствия.",
            en: "Classic Japan: temples, old streets, bamboo forest, tea districts, and a deep sense of traditional culture and calm atmosphere.",
            jp: "お寺、古い町並み、竹林、お茶のエリアなど、日本らしい文化と落ち着いた雰囲気を感じられる都市です。"
        }
    },
    {
        id: "osaka",
        name: "Osaka",
        lat: 34.6937,
        lng: 135.5023,
        seasons: ["spring", "summer", "autumn", "winter"],
        image: "assets/images/travel/osaka-card.webp",
        crowd: "high",
        rating: 5,
        tags: {
            ru: ["Еда", "Развлечения", "Город"],
            en: ["Food", "Entertainment", "City"],
            jp: ["食べ物", "遊び", "都会"]
        },
        description: {
            ru: "Город еды, Dotonbori, ярких улиц и активной атмосферы. Хорошо подходит для первой поездки вместе с Kyoto и Nara.",
            en: "A city of food, Dotonbori, bright streets, and lively atmosphere. Great for a first trip together with Kyoto and Nara.",
            jp: "食べ物、道頓堀、にぎやかな街の雰囲気を楽しめます。初めての旅行でも、京都や奈良と一緒に回りやすいです。"
        }
    },
    {
        id: "nara",
        name: "Nara",
        lat: 34.6851,
        lng: 135.8050,
        seasons: ["spring", "autumn"],
        image: "assets/images/travel/nara-card.webp",
        crowd: "medium",
        rating: 4,
        tags: {
            ru: ["Олени", "История", "Дэй-трип"],
            en: ["Deer", "History", "Day trip"],
            jp: ["鹿", "歴史", "日帰り"]
        },
        description: {
            ru: "Спокойный город рядом с Kyoto и Osaka: олени, древние храмы, парк и атмосфера старой столицы.",
            en: "A calm city near Kyoto and Osaka: deer, ancient temples, park, and old capital atmosphere.",
            jp: "京都や大阪から近い落ち着いた町です。鹿、古いお寺、公園、古都の雰囲気があります。"
        }
    },
    {
        id: "kanazawa",
        name: "Kanazawa",
        lat: 36.5613,
        lng: 136.6562,
        seasons: ["spring", "autumn", "winter"],
        image: "assets/images/travel/kanazawa-card.webp",
        crowd: "medium",
        rating: 5,
        tags: {
            ru: ["Сад", "Самураи", "Спокойнее Kyoto"],
            en: ["Garden", "Samurai", "Calmer Kyoto"],
            jp: ["庭園", "侍", "落ち着いた京都"]
        },
        description: {
            ru: "Сады, старые районы, самурайская атмосфера и более спокойная альтернатива Kyoto.",
            en: "Gardens, old districts, samurai atmosphere, and a calmer alternative to Kyoto.",
            jp: "庭園、古い町並み、侍の雰囲気があり、京都より落ち着いて楽しめます。"
        }
    },
    {
        id: "hakone",
        name: "Hakone",
        lat: 35.2324,
        lng: 139.1069,
        seasons: ["spring", "autumn", "winter"],
        image: "assets/images/travel/hakone-card.webp",
        crowd: "medium",
        rating: 4,
        tags: {
            ru: ["Фудзи", "Онсэн", "Природа"],
            en: ["Mt. Fuji", "Onsen", "Nature"],
            jp: ["富士山", "温泉", "自然"]
        },
        description: {
            ru: "Популярная поездка из Tokyo: онсэны, озеро Ashi, горы и виды на Fuji в хорошую погоду.",
            en: "A popular trip from Tokyo: onsens, Lake Ashi, mountains, and Mt. Fuji views in good weather.",
            jp: "東京から行きやすい人気の場所です。温泉、芦ノ湖、山、天気が良ければ富士山を楽しめます。"
        }
    },
    {
        id: "hiroshima",
        name: "Hiroshima / Miyajima",
        lat: 34.3853,
        lng: 132.4553,
        seasons: ["spring", "autumn"],
        image: "assets/images/travel/hiroshima-card.webp",
        crowd: "medium",
        rating: 5,
        tags: {
            ru: ["История", "Миядзима", "Природа"],
            en: ["History", "Miyajima", "Nature"],
            jp: ["歴史", "宮島", "自然"]
        },
        description: {
            ru: "Сильное сочетание истории Hiroshima и красивой природы Miyajima с воротами Itsukushima.",
            en: "A strong combination of Hiroshima history and Miyajima nature with the Itsukushima torii gate.",
            jp: "広島の歴史と、宮島の自然や厳島神社の鳥居を一緒に楽しめます。"
        }
    },
    {
        id: "sapporo",
        name: "Sapporo / Hokkaido",
        lat: 43.0618,
        lng: 141.3545,
        seasons: ["summer", "winter"],
        image: "assets/images/travel/sapporo-card.webp",
        crowd: "medium",
        rating: 5,
        tags: {
            ru: ["Снег", "Еда", "Лето"],
            en: ["Snow", "Food", "Summer"],
            jp: ["雪", "食べ物", "夏"]
        },
        description: {
            ru: "Зимой — снег и фестивали, летом — прохладнее, чем в Kyoto или Tokyo. Хорошая база для Hokkaido.",
            en: "Snow and festivals in winter, cooler weather in summer. A good base for Hokkaido.",
            jp: "冬は雪と祭り、夏は京都や東京より涼しいです。北海道旅行の拠点としておすすめです。"
        }
    },
    {
        id: "okinawa",
        name: "Okinawa",
        lat: 26.2124,
        lng: 127.6809,
        seasons: ["spring", "summer", "winter"],
        image: "assets/images/travel/okinawa-card.webp",
        crowd: "medium",
        rating: 4,
        tags: {
            ru: ["Море", "Пляжи", "Острова"],
            en: ["Sea", "Beaches", "Islands"],
            jp: ["海", "ビーチ", "島"]
        },
        description: {
            ru: "Море, пляжи, островная атмосфера и другой темп Японии. Важно смотреть сезон дождей и тайфуны.",
            en: "Sea, beaches, island atmosphere, and a different pace of Japan. Check rainy season and typhoons.",
            jp: "海、ビーチ、島の雰囲気、日本の中でも違う雰囲気を楽しめます。梅雨や台風に注意です。"
        }
    },
    {
        id: "fukuoka",
        name: "Fukuoka",
        lat: 33.5902,
        lng: 130.4017,
        seasons: ["spring", "autumn", "winter"],
        image: "assets/images/travel/fukuoka-card.webp",
        crowd: "medium",
        rating: 4,
        tags: {
            ru: ["Еда", "Кюсю", "Город"],
            en: ["Food", "Kyushu", "City"],
            jp: ["食べ物", "九州", "都会"]
        },
        description: {
            ru: "Рамэн, yatai-лавки, удобный город и хорошая база для путешествия по Kyushu.",
            en: "Ramen, yatai food stalls, a convenient city, and a good base for Kyushu travel.",
            jp: "ラーメン、屋台、便利な街、九州旅行の拠点としておすすめです。"
        }
    }
];



const { origins: tripFlightOrigins, arrivals: tripArrivalCities, styles: tripBudgetProfiles, housing: tripAccommodationProfiles, transport: tripTransportProfiles, cityMultipliers: tripArrivalCostMultipliers } = JSGTripRates;

const readyRoutes = JSGGuideCatalog.routes;


const routePlaceGuides = {
    "first-time-7": {
        ru: [
            "Shibuya и Shinjuku — неон, магазины, небоскрёбы и первое ощущение большого Tokyo.",
            "Asakusa и Akihabara — традиционный храм Senso-ji, сувениры, аниме, игры и техника.",
            "Fushimi Inari и Gion — красные ворота torii, старые улицы и атмосфера старого Kyoto.",
            "Arashiyama — бамбуковая роща, река и спокойная прогулка без ощущения мегаполиса.",
            "Dotonbori и Namba — вечерняя Osaka, яркие вывески, takoyaki, okonomiyaki и уличная еда."
        ],
        en: [
            "Shibuya and Shinjuku — neon, shops, skyscrapers, and the first big Tokyo feeling.",
            "Asakusa and Akihabara — Senso-ji Temple, souvenirs, anime, games, and electronics.",
            "Fushimi Inari and Gion — red torii gates, old streets, and traditional Kyoto atmosphere.",
            "Arashiyama — bamboo grove, river views, and a calmer walk away from the big city.",
            "Dotonbori and Namba — evening Osaka, bright signs, takoyaki, okonomiyaki, and street food."
        ],
        jp: [
            "ShibuyaとShinjuku — ネオン、店、高層ビルがあり、大都市Tokyoの雰囲気を感じられます。",
            "AsakusaとAkihabara — Senso-ji、お土産、アニメ、ゲーム、電気街を楽しめます。",
            "Fushimi InariとGion — 赤い鳥居、古い町並み、Kyotoらしい雰囲気を見られます。",
            "Arashiyama — 竹林、川、落ち着いた散歩を楽しめます。",
            "DotonboriとNamba — 夜のOsaka、派手な看板、たこ焼き、お好み焼き、食べ歩きのエリアです。"
        ]
    },
    "golden-10": {
        ru: [
            "Tokyo — современные районы, шопинг, аниме-точки и вечерний город.",
            "Hakone или Fuji area — озеро, онсэн, канатная дорога и шанс увидеть Fuji в ясную погоду.",
            "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion и старые улицы с традиционной атмосферой.",
            "Nara — Todai-ji, огромный Будда, парк и олени, которых можно увидеть прямо в городе.",
            "Osaka — Dotonbori, Namba и финал маршрута через еду, вывески и вечерние прогулки."
        ],
        en: [
            "Tokyo — modern districts, shopping, anime spots, and evening city life.",
            "Hakone or Fuji area — lake, onsen, ropeway, and a chance to see Mt. Fuji in clear weather.",
            "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion, and old streets with traditional atmosphere.",
            "Nara — Todai-ji, the Great Buddha, park areas, and deer walking through the city.",
            "Osaka — Dotonbori, Namba, and a final stop focused on food, bright signs, and evening walks."
        ],
        jp: [
            "Tokyo — 現代的な街、買い物、アニメスポット、夜の雰囲気を楽しめます。",
            "HakoneまたはFujiエリア — 湖、温泉、ロープウェイ、晴れた日の富士山を楽しめます。",
            "Kyoto — Fushimi Inari、Kiyomizu-dera、Gion、古い町並みを見られます。",
            "Nara — Todai-ji、大仏、公園、街の中で鹿を見ることができます。",
            "Osaka — Dotonbori、Namba、食べ物、派手な看板、夜の散歩で締めるルートです。"
        ]
    },
    "culture-kyoto-nara": {
        ru: [
            "Gion и Pontocho — старые улочки, фонари, чайные дома и вечерняя атмосфера Kyoto.",
            "Kiyomizu-dera, Sannenzaka и Ninenzaka — храм на холме и красивые традиционные улицы.",
            "Fushimi Inari — длинный путь через красные ворота torii и прогулка по горе.",
            "Arashiyama — бамбуковая роща, Tenryu-ji, мост Togetsukyo и спокойная природа.",
            "Nara — Todai-ji, Kasuga Taisha, Nara Park и олени как часть прогулки."
        ],
        en: [
            "Gion and Pontocho — old lanes, lanterns, tea houses, and evening Kyoto atmosphere.",
            "Kiyomizu-dera, Sannenzaka, and Ninenzaka — hilltop temple and beautiful traditional streets.",
            "Fushimi Inari — long path through red torii gates and a mountain walk.",
            "Arashiyama — bamboo grove, Tenryu-ji, Togetsukyo Bridge, and calmer nature.",
            "Nara — Todai-ji, Kasuga Taisha, Nara Park, and deer as part of the walk."
        ],
        jp: [
            "GionとPontocho — 古い路地、提灯、お茶屋、夜のKyotoらしい雰囲気があります。",
            "Kiyomizu-dera、Sannenzaka、Ninenzaka — 丘の上のお寺と伝統的な道を歩けます。",
            "Fushimi Inari — 赤い鳥居が続く道と山の散歩を楽しめます。",
            "Arashiyama — 竹林、Tenryu-ji、Togetsukyo Bridge、落ち着いた自然があります。",
            "Nara — Todai-ji、Kasuga Taisha、Nara Park、鹿を見ながら歩けます。"
        ]
    },
    "food-night": {
        ru: [
            "Dotonbori — главный вечерний район Osaka: вывески, толпа, takoyaki и okonomiyaki.",
            "Kuromon Market и Shinsekai — рынки, простая еда, kushikatsu и более локальная атмосфера.",
            "Nishiki Market — короткая гастрономическая прогулка в Kyoto: сладости, snacks, matcha и сувениры.",
            "Pontocho или Gion — узкие вечерние улицы Kyoto, рестораны и красивая атмосфера у реки.",
            "Tsukiji, Shinjuku и Omoide Yokocho — рыночная еда, izakaya и ночная сторона Tokyo."
        ],
        en: [
            "Dotonbori — Osaka's main evening area: bright signs, crowds, takoyaki, and okonomiyaki.",
            "Kuromon Market and Shinsekai — market food, kushikatsu, and a more local Osaka feel.",
            "Nishiki Market — a short Kyoto food walk with sweets, snacks, matcha, and souvenirs.",
            "Pontocho or Gion — narrow Kyoto evening streets, restaurants, and riverside atmosphere.",
            "Tsukiji, Shinjuku, and Omoide Yokocho — market food, izakaya, and Tokyo's night side."
        ],
        jp: [
            "Dotonbori — Osakaの夜を感じるエリア。看板、人混み、たこ焼き、お好み焼きがあります。",
            "Kuromon MarketとShinsekai — 市場の食べ物、串カツ、ローカルなOsakaの雰囲気があります。",
            "Nishiki Market — Kyotoで甘いもの、軽食、抹茶、お土産を楽しめる短い食べ歩きルートです。",
            "PontochoまたはGion — 狭い夜の道、レストラン、川沿いの雰囲気を楽しめます。",
            "Tsukiji、Shinjuku、Omoide Yokocho — 市場の食べ物、居酒屋、Tokyoの夜の雰囲気があります。"
        ]
    },
    "shopping-anime": {
        ru: [
            "Shibuya и Harajuku — мода, street fashion, торговые центры и молодёжная культура Tokyo.",
            "Akihabara — аниме, игры, техника, ретро-магазины и фигурки в одном районе.",
            "Ikebukuro и Nakano Broadway — магазины аниме, коллекционные товары и более спокойный поиск редкостей.",
            "Ginza или Omotesando — бренды, универмаги, красивые улицы и более дорогой шопинг.",
            "Nipponbashi / Den Den Town — версия Akihabara в Osaka: аниме, техника и магазины фигурок."
        ],
        en: [
            "Shibuya and Harajuku — fashion, street style, malls, and Tokyo youth culture.",
            "Akihabara — anime, games, electronics, retro shops, and figures in one district.",
            "Ikebukuro and Nakano Broadway — anime shops, collectibles, and a calmer search for rare items.",
            "Ginza or Omotesando — brands, department stores, stylish streets, and higher-end shopping.",
            "Nipponbashi / Den Den Town — Osaka's Akihabara-style area for anime, electronics, and figures."
        ],
        jp: [
            "ShibuyaとHarajuku — ファッション、ストリート系、商業施設、Tokyoの若者文化を感じられます。",
            "Akihabara — アニメ、ゲーム、電気製品、レトロ店、フィギュア店が集まるエリアです。",
            "IkebukuroとNakano Broadway — アニメショップ、コレクション商品、珍しい物探しに向いています。",
            "GinzaまたはOmotesando — ブランド、百貨店、きれいな通り、少し高めの買い物エリアです。",
            "Nipponbashi / Den Den Town — Osaka版Akihabaraのようなエリアで、アニメ、電気製品、フィギュアがあります。"
        ]
    },
    "fuji-onsen-nature": {
        ru: [
            "Tokyo — первые дни в городе: парки, современные районы и вечерние улицы без спешки.",
            "Hakone или Fuji area — онсэн, озеро Ashi, канатная дорога и виды на Fuji при хорошей погоде.",
            "Kyoto — Fushimi Inari, Kiyomizu-dera и Gion: классическая культурная часть маршрута.",
            "Arashiyama — бамбуковая роща, река, мост Togetsukyo и более спокойная природа Kyoto.",
            "Nara — парк, олени, Todai-ji и мягкий финал без перегруза большим городом."
        ],
        en: [
            "Tokyo — first city days with parks, modern districts, and evening streets without rushing.",
            "Hakone or Fuji area — onsen, Lake Ashi, ropeway, and Fuji views in clear weather.",
            "Kyoto — Fushimi Inari, Kiyomizu-dera, and Gion as the classic cultural part of the route.",
            "Arashiyama — bamboo grove, river, Togetsukyo Bridge, and calmer Kyoto nature.",
            "Nara — park, deer, Todai-ji, and a soft ending without big-city overload."
        ],
        jp: [
            "Tokyo — 最初は公園、現代的な街、夜の通りをゆっくり楽しめます。",
            "HakoneまたはFujiエリア — 温泉、芦ノ湖、ロープウェイ、晴れた日の富士山を楽しめます。",
            "Kyoto — Fushimi Inari、Kiyomizu-dera、Gionで定番の文化を見られます。",
            "Arashiyama — 竹林、川、Togetsukyo Bridge、落ち着いたKyotoの自然があります。",
            "Nara — 公園、鹿、Todai-jiで、大都市ではない穏やかな締め方ができます。"
        ]
    }
,
    "tokyo-hakone-slow": {
        ru: [
            "Tokyo — Shibuya, Shinjuku и Asakusa дают первое ощущение большого города, неона и традиционных улиц.",
            "Akihabara или Harajuku — можно выбрать между аниме/техникой и модой/street fashion.",
            "Hakone — озеро Ashi, канатная дорога, онсэн и спокойный день с шансом увидеть Fuji.",
            "Odawara — удобная точка пересадки между Tokyo и Hakone.",
            "Возвращение в Tokyo — хороший момент для последнего шопинга или кафе без спешки."
        ],
        en: [
            "Tokyo — Shibuya, Shinjuku, and Asakusa give the first big-city, neon, and traditional-street feeling.",
            "Akihabara or Harajuku — choose between anime/tech or fashion/street style.",
            "Hakone — Lake Ashi, ropeway, onsen, and a calm day with a chance to see Fuji.",
            "Odawara — a convenient transfer point between Tokyo and Hakone.",
            "Return to Tokyo — good for last shopping or cafés without rushing."
        ],
        jp: [
            "Tokyo — Shibuya、Shinjuku、Asakusaで大都市、ネオン、伝統的な道を感じられます。",
            "AkihabaraまたはHarajuku — アニメ・電気か、ファッション・ストリート系を選べます。",
            "Hakone — 芦ノ湖、ロープウェイ、温泉、Fujiが見えるチャンスがあります。",
            "Odawara — TokyoとHakoneの間の便利な乗り換えポイントです。",
            "Tokyoへ戻る — 最後の買い物やカフェをゆっくり楽しめます。"
        ]
    },
    "kansai-short-3": {
        ru: [
            "Kyoto — Fushimi Inari и Kiyomizu-dera дают классическую картинку старой Японии.",
            "Gion или Pontocho — вечерние улочки, фонари и рестораны в традиционной атмосфере.",
            "Nara — Todai-ji, большой Будда, парк и олени прямо рядом с прогулочным маршрутом.",
            "Osaka — Dotonbori и Namba дают яркий финал через еду, вывески и вечерний город.",
            "Osaka Castle — можно добавить, если хочется немного истории без длинной поездки."
        ],
        en: [
            "Kyoto — Fushimi Inari and Kiyomizu-dera give the classic old-Japan image.",
            "Gion or Pontocho — evening lanes, lanterns, and restaurants in a traditional mood.",
            "Nara — Todai-ji, the Great Buddha, park, and deer near the walking route.",
            "Osaka — Dotonbori and Namba give a bright finish with food, signs, and evening city life.",
            "Osaka Castle — easy to add if you want some history without a long trip."
        ],
        jp: [
            "Kyoto — Fushimi InariとKiyomizu-deraで古い日本らしい景色を見られます。",
            "GionまたはPontocho — 提灯、夜の路地、伝統的な雰囲気の店があります。",
            "Nara — Todai-ji、大仏、公園、散歩道の近くに鹿がいます。",
            "Osaka — DotonboriとNambaで食べ物、看板、夜の街を楽しめます。",
            "Osaka Castle — 長い移動なしで歴史を少し入れたい時に便利です。"
        ]
    },
    "kanazawa-crafts": {
        ru: [
            "Kanazawa — город садов, ремёсел, золота и более спокойной культурной атмосферы.",
            "Kenrokuen — один из самых красивых садов, хорошо подходит для медленной прогулки утром.",
            "Higashi Chaya — старый чайный район с деревянными домами и атмосферой geisha district.",
            "Nagamachi — самурайский квартал с узкими улицами и стенами старых резиденций.",
            "Kyoto — завершает маршрут храмами, Gion, Fushimi Inari и Arashiyama."
        ],
        en: [
            "Kanazawa — a city of gardens, crafts, gold leaf, and a calmer cultural atmosphere.",
            "Kenrokuen — one of the most beautiful gardens, good for a slow morning walk.",
            "Higashi Chaya — old tea district with wooden houses and geisha-district atmosphere.",
            "Nagamachi — samurai district with narrow lanes and old residence walls.",
            "Kyoto — finishes the route with temples, Gion, Fushimi Inari, and Arashiyama."
        ],
        jp: [
            "Kanazawa — 庭園、工芸、金箔、落ち着いた文化の雰囲気がある街です。",
            "Kenrokuen — 美しい庭園で、朝のゆっくりした散歩に向いています。",
            "Higashi Chaya — 木造の建物と茶屋街の雰囲気を楽しめます。",
            "Nagamachi — 狭い道と古い屋敷の壁が残る侍地区です。",
            "Kyoto — お寺、Gion、Fushimi Inari、Arashiyamaで締める流れです。"
        ]
    },
    "west-hiroshima-fukuoka": {
        ru: [
            "Osaka — начало через Dotonbori, Namba и уличную еду перед дорогой на запад.",
            "Hiroshima — Peace Memorial Park, городская история и местный okonomiyaki.",
            "Miyajima — остров, Itsukushima Shrine, красные ворота в воде и прогулка у моря.",
            "Fukuoka — Hakata ramen, yatai, Tenjin и более расслабленная атмосфера Kyushu.",
            "Ohori Park — спокойная прогулка после плотных городских дней."
        ],
        en: [
            "Osaka — start with Dotonbori, Namba, and street food before going west.",
            "Hiroshima — Peace Memorial Park, city history, and local okonomiyaki.",
            "Miyajima — island, Itsukushima Shrine, red gate in the water, and seaside walking.",
            "Fukuoka — Hakata ramen, yatai, Tenjin, and a more relaxed Kyushu atmosphere.",
            "Ohori Park — a calm walk after busy city days."
        ],
        jp: [
            "Osaka — 西へ行く前にDotonbori、Namba、食べ歩きを楽しめます。",
            "Hiroshima — Peace Memorial Park、街の歴史、広島のお好み焼きがあります。",
            "Miyajima — 島、Itsukushima Shrine、水に立つ赤い鳥居、海沿いの散歩を楽しめます。",
            "Fukuoka — Hakata ramen、屋台、Tenjin、ゆっくりしたKyushuの雰囲気があります。",
            "Ohori Park — 都会の日の後に落ち着いて散歩できます。"
        ]
    },
    "hokkaido-sapporo-snow": {
        ru: [
            "Sapporo — широкие улицы, Odori Park, Susukino и другая северная атмосфера Японии.",
            "Ramen и seafood — Hokkaido хорошо подходит для еды, особенно зимой и вечером.",
            "Otaru — канал, старые склады, стеклянные магазины и романтичная вечерняя прогулка.",
            "Сезонная природа — зимой снег, летом прохлада, осенью спокойные парки.",
            "New Chitose Airport — удобный вход и выход для короткой поездки на Hokkaido."
        ],
        en: [
            "Sapporo — wide streets, Odori Park, Susukino, and a different northern Japan mood.",
            "Ramen and seafood — Hokkaido is strong for food, especially in winter and evenings.",
            "Otaru — canal, old warehouses, glass shops, and a romantic evening walk.",
            "Seasonal nature — snow in winter, cooler weather in summer, calm parks in autumn.",
            "New Chitose Airport — convenient entry and exit for a short Hokkaido trip."
        ],
        jp: [
            "Sapporo — 広い道、Odori Park、Susukino、北の日本らしい雰囲気があります。",
            "Ramenと海鮮 — Hokkaidoは食べ物が強く、冬や夜に特に楽しめます。",
            "Otaru — 運河、古い倉庫、ガラス店、夜の散歩がきれいです。",
            "季節の自然 — 冬は雪、夏は涼しさ、秋は落ち着いた公園があります。",
            "New Chitose Airport — 短いHokkaido旅行の入口と出口として便利です。"
        ]
    },
    "okinawa-island-break": {
        ru: [
            "Naha — Kokusai-dori, местная еда, сувениры и первый вечер на острове.",
            "Shuri — история Ryukyu, культурная часть Okinawa и прогулка без городской спешки.",
            "Пляжи — море, закат, кафе и отдых от Tokyo/Kyoto/Osaka.",
            "Север Okinawa — больше природы, океанские виды и спокойный ритм острова.",
            "Okinawa food — goya champuru, soba, морепродукты и тропические вкусы."
        ],
        en: [
            "Naha — Kokusai-dori, local food, souvenirs, and the first island evening.",
            "Shuri — Ryukyu history, Okinawa culture, and a walk without city rush.",
            "Beaches — sea, sunset, cafés, and a break from Tokyo/Kyoto/Osaka.",
            "Northern Okinawa — more nature, ocean views, and slower island rhythm.",
            "Okinawa food — goya champuru, soba, seafood, and tropical flavors."
        ],
        jp: [
            "Naha — Kokusai-dori、地元の食べ物、お土産、島の最初の夜があります。",
            "Shuri — Ryukyuの歴史、Okinawa文化、都会の忙しさがない散歩を楽しめます。",
            "ビーチ — 海、夕日、カフェ、Tokyo/Kyoto/Osakaから離れた休み。",
            "Okinawa北部 — 自然、海の景色、ゆっくりした島の時間があります。",
            "Okinawa food — goya champuru、そば、海鮮、南国の味を楽しめます。"
        ]
    },
    "autumn-gardens": {
        ru: [
            "Kanazawa — Kenrokuen, старые районы и спокойная атмосфера сада и ремёсел.",
            "Kyoto — храмы, Arashiyama, Gion и улицы, которые особенно красивы весной и осенью.",
            "Philosopher's Path — спокойная прогулка у канала, особенно приятная в сезон.",
            "Nara — парк, олени, Todai-ji и мягкий переход от Kyoto к природе.",
            "Osaka или Kyoto в финале — можно выбрать еду и шопинг или ещё один спокойный храмовый день."
        ],
        en: [
            "Kanazawa — Kenrokuen, old districts, and a calm garden-and-crafts atmosphere.",
            "Kyoto — temples, Arashiyama, Gion, and streets that shine in spring and autumn.",
            "Philosopher's Path — calm canal walk, especially pleasant in season.",
            "Nara — park, deer, Todai-ji, and a soft transition from Kyoto to nature.",
            "Osaka or Kyoto finish — choose food/shopping or one more calm temple day."
        ],
        jp: [
            "Kanazawa — Kenrokuen、古い地区、庭園と工芸の落ち着いた雰囲気があります。",
            "Kyoto — お寺、Arashiyama、Gion、春と秋に特にきれいな道があります。",
            "Philosopher's Path — 季節に合う静かな川沿いの散歩道です。",
            "Nara — 公園、鹿、Todai-ji、Kyotoから自然へゆっくり移る感じがあります。",
            "最後はOsakaまたはKyoto — 食事と買い物か、もう一つ静かなお寺の日を選べます。"
        ]
    },
    "grand-japan-14": {
        ru: [
            "Tokyo — современная Япония: Shibuya, Shinjuku, Asakusa, Akihabara и вечерний город.",
            "Hakone/Fuji — природа, онсэн, озеро и шанс увидеть Fuji между Tokyo и Kansai.",
            "Kyoto и Nara — храмы, старые улицы, Arashiyama, Fushimi Inari, Todai-ji и олени.",
            "Osaka — еда, Dotonbori, Namba и яркий городской контраст после храмов.",
            "Hiroshima, Miyajima и Fukuoka — история, островное святилище, ramen, yatai и запад Японии."
        ],
        en: [
            "Tokyo — modern Japan: Shibuya, Shinjuku, Asakusa, Akihabara, and evening city life.",
            "Hakone/Fuji — nature, onsen, lake, and a chance to see Fuji between Tokyo and Kansai.",
            "Kyoto and Nara — temples, old streets, Arashiyama, Fushimi Inari, Todai-ji, and deer.",
            "Osaka — food, Dotonbori, Namba, and a bright city contrast after temples.",
            "Hiroshima, Miyajima, and Fukuoka — history, island shrine, ramen, yatai, and western Japan."
        ],
        jp: [
            "Tokyo — Shibuya、Shinjuku、Asakusa、Akihabara、夜の都会を楽しめます。",
            "Hakone/Fuji — Tokyoと関西の間で自然、温泉、湖、Fujiが見えるチャンスがあります。",
            "KyotoとNara — お寺、古い町並み、Arashiyama、Fushimi Inari、Todai-ji、鹿があります。",
            "Osaka — 食べ物、Dotonbori、Namba、お寺の後の明るい都会の対比を楽しめます。",
            "Hiroshima、Miyajima、Fukuoka — 歴史、島の神社、ramen、屋台、西日本を見られます。"
        ]
    }

};

function getRoutePlaceGuide(routeId) {
    return routePlaceGuides[routeId] || null;
}

const cityPlaces = {
    tokyo: [
        {
            name: "Shibuya",
            lat: 35.6595,
            lng: 139.7005,
            rating: 5,
            tags: {
                ru: ["Перекрёсток", "Город", "Ночь"],
                en: ["Crossing", "City", "Night"],
                jp: ["交差点", "都会", "夜"]
            },
            description: {
                ru: "Знаменитый перекрёсток, магазины, кафе и энергия большого города. Хорошо для первого впечатления от Tokyo.",
                en: "Famous crossing, shops, cafés, and big-city energy. Great for a first Tokyo impression.",
                jp: "有名なスクランブル交差点、店、カフェ、大都市の雰囲気を楽しめます。"
            }
        },
        {
            name: "Shinjuku",
            lat: 35.6896,
            lng: 139.7006,
            rating: 5,
            tags: {
                ru: ["Ночь", "Еда", "Небоскрёбы"],
                en: ["Night", "Food", "Skyscrapers"],
                jp: ["夜", "食べ物", "高層ビル"]
            },
            description: {
                ru: "Ночные улицы, небоскрёбы, рестораны и сильная городская атмосфера. Особенно красиво вечером.",
                en: "Night streets, skyscrapers, restaurants, and a strong urban atmosphere. Especially good in the evening.",
                jp: "夜の街、高層ビル、レストラン、都会の雰囲気を楽しめます。夜が特におすすめです。"
            }
        },
        {
            name: "Asakusa / Senso-ji",
            lat: 35.7148,
            lng: 139.7967,
            rating: 5,
            tags: {
                ru: ["Храм", "Традиции", "Сувениры"],
                en: ["Temple", "Tradition", "Souvenirs"],
                jp: ["お寺", "伝統", "お土産"]
            },
            description: {
                ru: "Senso-ji, Nakamise-dori и традиционная атмосфера Tokyo. Хорошо для первого дня.",
                en: "Senso-ji, Nakamise-dori, and traditional Tokyo atmosphere. Good for the first day.",
                jp: "浅草寺、仲見世通り、東京の伝統的な雰囲気を楽しめます。"
            }
        },
        {
            name: "Akihabara",
            lat: 35.6984,
            lng: 139.7730,
            rating: 4,
            tags: {
                ru: ["Аниме", "Игры", "Техника"],
                en: ["Anime", "Games", "Tech"],
                jp: ["アニメ", "ゲーム", "電気"]
            },
            description: {
                ru: "Район аниме, игр, техники и магазинов. Особенно интересно фанатам японской поп-культуры.",
                en: "Anime, games, electronics, and shops. Especially interesting for Japanese pop-culture fans.",
                jp: "アニメ、ゲーム、電気製品、店が多いエリアです。"
            }
        },
        {
            name: "Harajuku / Meiji Jingu",
            lat: 35.6764,
            lng: 139.6993,
            rating: 5,
            tags: {
                ru: ["Молодёжь", "Святилище", "Мода"],
                en: ["Youth culture", "Shrine", "Fashion"],
                jp: ["若者文化", "神社", "ファッション"]
            },
            description: {
                ru: "Контраст Tokyo: рядом шумная Takeshita Street, модный Omotesando и спокойный лес Meiji Jingu.",
                en: "A Tokyo contrast: busy Takeshita Street, stylish Omotesando, and the calm forest of Meiji Jingu.",
                jp: "竹下通り、表参道、明治神宮の森が近くにあり、東京の違う面を楽しめます。"
            }
        },
        {
            name: "Ueno Park / Ameyoko",
            lat: 35.7148,
            lng: 139.7745,
            rating: 4,
            tags: {
                ru: ["Парк", "Музеи", "Улица еды"],
                en: ["Park", "Museums", "Food street"],
                jp: ["公園", "博物館", "食べ歩き"]
            },
            description: {
                ru: "Парк, музеи, сакура весной и Ameyoko рядом. Хорошее место для прогулки и недорогой еды.",
                en: "Park, museums, cherry blossoms in spring, and Ameyoko nearby. Good for walking and cheap food.",
                jp: "公園、博物館、春の桜、アメ横を楽しめます。散歩と安い食べ物におすすめです。"
            }
        },
        {
            name: "Ginza / Tsukiji Outer Market",
            lat: 35.6696,
            lng: 139.7707,
            rating: 4,
            tags: {
                ru: ["Шопинг", "Еда", "Рынок"],
                en: ["Shopping", "Food", "Market"],
                jp: ["買い物", "食べ物", "市場"]
            },
            description: {
                ru: "Ginza — дорогой шопинг и красивые улицы, Tsukiji — еда, морепродукты и рынок.",
                en: "Ginza has luxury shopping and stylish streets; Tsukiji has food, seafood, and market atmosphere.",
                jp: "銀座は高級な買い物、築地は食べ物と市場の雰囲気を楽しめます。"
            }
        },
        {
            name: "Yanaka / Nezu",
            lat: 35.7241,
            lng: 139.7669,
            rating: 4,
            tags: {
                ru: ["Старый Tokyo", "Тихо", "Прогулка"],
                en: ["Old Tokyo", "Quiet", "Walk"],
                jp: ["古い東京", "静か", "散歩"]
            },
            description: {
                ru: "Более спокойный старый Tokyo: маленькие улицы, храмы, кошки, кафе и менее туристическая атмосфера.",
                en: "A calmer old Tokyo area: small streets, temples, cats, cafés, and a less touristy atmosphere.",
                jp: "古い東京の雰囲気がある静かなエリアです。小さい道、お寺、カフェがあります。"
            }
        },
        {
            name: "Roppongi / Tokyo City View",
            lat: 35.6605,
            lng: 139.7292,
            rating: 4,
            tags: {
                ru: ["Вид", "Ночь", "Музеи"],
                en: ["View", "Night", "Museums"],
                jp: ["景色", "夜", "美術館"]
            },
            description: {
                ru: "Ночные виды, музеи, рестораны и более взрослая городская атмосфера.",
                en: "Night views, museums, restaurants, and a more grown-up city atmosphere.",
                jp: "夜景、美術館、レストラン、大人っぽい都会の雰囲気を楽しめます。"
            }
        },
        {
            name: "Tokyo Skytree / Solamachi",
            lat: 35.7101,
            lng: 139.8107,
            rating: 4,
            tags: {
                ru: ["Башня", "Вид", "Магазины"],
                en: ["Tower", "View", "Shopping"],
                jp: ["タワー", "景色", "買い物"]
            },
            description: {
                ru: "Высокая башня, вид на Tokyo и большой торговый комплекс Solamachi.",
                en: "A tall tower, views over Tokyo, and the large Solamachi shopping complex.",
                jp: "高いタワー、東京の景色、大きな商業施設ソラマチを楽しめます。"
            }
        },
        {
            name: "Odaiba",
            lat: 35.6249,
            lng: 139.7756,
            rating: 4,
            tags: {
                ru: ["Залив", "Виды", "Развлечения"],
                en: ["Bay", "Views", "Entertainment"],
                jp: ["湾", "景色", "遊び"]
            },
            description: {
                ru: "Район у залива с видами, торговыми центрами и спокойной прогулкой вечером.",
                en: "A bay area with views, malls, and a calm evening walk.",
                jp: "湾の景色、ショッピングモール、夜の散歩を楽しめるエリアです。"
            }
        }
    ],

    kyoto: [
        {
            name: "Arashiyama",
            lat: 35.0094,
            lng: 135.6668,
            rating: 5,
            tags: {
                ru: ["Бамбук", "Река", "Классика"],
                en: ["Bamboo", "River", "Classic"],
                jp: ["竹林", "川", "定番"]
            },
            description: {
                ru: "Бамбуковый лес, мост Togetsukyo, река и прогулки. Очень красиво, но лучше приходить рано утром.",
                en: "Bamboo forest, Togetsukyo Bridge, river, and walks. Very beautiful, but better early in the morning.",
                jp: "竹林、渡月橋、川、散歩を楽しめます。とてもきれいですが、朝早く行くのがおすすめです。"
            }
        },
        {
            name: "Fushimi Inari Taisha",
            lat: 34.9671,
            lng: 135.7727,
            rating: 5,
            tags: {
                ru: ["Тории", "Хайкинг", "Фото"],
                en: ["Torii gates", "Hiking", "Photo"],
                jp: ["鳥居", "ハイキング", "写真"]
            },
            description: {
                ru: "Тысячи красных ворот torii и подъём на гору. Чем выше поднимаешься, тем меньше людей.",
                en: "Thousands of red torii gates and a mountain walk. The higher you go, the fewer people you meet.",
                jp: "赤い鳥居が続く有名な神社です。上に行くほど人が少なくなります。"
            }
        },
        {
            name: "Kiyomizu-dera",
            lat: 34.9949,
            lng: 135.7850,
            rating: 5,
            tags: {
                ru: ["Храм", "Виды", "Старые улицы"],
                en: ["Temple", "Views", "Old streets"],
                jp: ["お寺", "景色", "古い道"]
            },
            description: {
                ru: "Один из символов Kyoto. Красивые виды, храмовая атмосфера и улицы Sannenzaka/Ninenzaka рядом.",
                en: "One of Kyoto’s symbols. Beautiful views, temple atmosphere, and Sannenzaka/Ninenzaka nearby.",
                jp: "京都を代表するお寺です。景色がきれいで、近くに三年坂・二年坂があります。"
            }
        },
        {
            name: "Gion / Hanamikoji",
            lat: 35.0037,
            lng: 135.7750,
            rating: 4,
            tags: {
                ru: ["Старый район", "Вечер", "Атмосфера"],
                en: ["Old district", "Evening", "Atmosphere"],
                jp: ["古い町", "夜", "雰囲気"]
            },
            description: {
                ru: "Старые улицы, чайные дома и вечерняя атмосфера Kyoto. Хорошо для прогулки, но нужно уважать местные правила.",
                en: "Old streets, tea houses, and evening Kyoto atmosphere. Good for a walk, but respect local rules.",
                jp: "古い町並みと京都らしい夜の雰囲気があります。マナーを守って歩く場所です。"
            }
        },
        {
            name: "Kinkaku-ji",
            lat: 35.0394,
            lng: 135.7292,
            rating: 5,
            tags: {
                ru: ["Золотой храм", "Фото", "Классика"],
                en: ["Golden temple", "Photo", "Classic"],
                jp: ["金閣寺", "写真", "定番"]
            },
            description: {
                ru: "Знаменитый золотой храм. Место очень популярное, поэтому лучше идти утром или в будний день.",
                en: "The famous Golden Pavilion. Very popular, so morning or weekdays are better.",
                jp: "有名な金閣寺です。人気が高いので、朝や平日に行くのがおすすめです。"
            }
        },
        {
            name: "Ginkaku-ji / Philosopher's Path",
            lat: 35.0270,
            lng: 135.7982,
            rating: 5,
            tags: {
                ru: ["Прогулка", "Сакура", "Тихо"],
                en: ["Walk", "Sakura", "Quiet"],
                jp: ["散歩", "桜", "静か"]
            },
            description: {
                ru: "Красивый маршрут для спокойной прогулки, особенно весной во время сакуры.",
                en: "A beautiful walking route, especially in spring during cherry blossom season.",
                jp: "哲学の道と銀閣寺のエリアです。春の桜の時期に特にきれいです。"
            }
        },
        {
            name: "Nanzen-ji",
            lat: 35.0117,
            lng: 135.7937,
            rating: 4,
            tags: {
                ru: ["Храм", "Акведук", "Спокойно"],
                en: ["Temple", "Aqueduct", "Calm"],
                jp: ["お寺", "水路閣", "静か"]
            },
            description: {
                ru: "Храмовый комплекс с красивой атмосферой и старым кирпичным акведуком.",
                en: "A temple complex with a beautiful atmosphere and an old brick aqueduct.",
                jp: "静かな雰囲気とレンガの水路閣があるお寺です。"
            }
        },
        {
            name: "Nishiki Market",
            lat: 35.0050,
            lng: 135.7647,
            rating: 4,
            tags: {
                ru: ["Еда", "Рынок", "Центр"],
                en: ["Food", "Market", "Center"],
                jp: ["食べ物", "市場", "中心"]
            },
            description: {
                ru: "Крытый рынок в центре Kyoto. Хорошо для перекуса, сувениров и знакомства с местной едой.",
                en: "A covered market in central Kyoto. Good for snacks, souvenirs, and local food.",
                jp: "京都の中心にある市場です。食べ歩きやお土産におすすめです。"
            }
        },
        {
            name: "Kurama / Kibune",
            lat: 35.1176,
            lng: 135.7709,
            rating: 5,
            tags: {
                ru: ["Горы", "Хайкинг", "Тише"],
                en: ["Mountains", "Hiking", "Quieter"],
                jp: ["山", "ハイキング", "静か"]
            },
            description: {
                ru: "Горы к северу от Kyoto, храмы, лес и более спокойная атмосфера. Хорошо для хайкинга.",
                en: "Mountains north of Kyoto, temples, forest, and a calmer atmosphere. Good for hiking.",
                jp: "京都の北にある山のエリアです。お寺、森、ハイキングを楽しめます。"
            }
        },
        {
            name: "Ohara / Sanzen-in",
            lat: 35.1199,
            lng: 135.8349,
            rating: 5,
            tags: {
                ru: ["Тихо", "Сад", "Север Kyoto"],
                en: ["Quiet", "Garden", "North Kyoto"],
                jp: ["静か", "庭園", "京都北部"]
            },
            description: {
                ru: "Спокойный район за городом, сад Sanzen-in и очень мягкая атмосфера Kyoto без толп.",
                en: "A calm area outside the city center, Sanzen-in garden, and a soft Kyoto atmosphere without huge crowds.",
                jp: "市内中心部から少し離れた静かな場所です。三千院と庭園がきれいです。"
            }
        }
    ],

    osaka: [
        {
            name: "Dotonbori",
            lat: 34.6687,
            lng: 135.5019,
            rating: 5,
            tags: {
                ru: ["Еда", "Ночь", "Фото"],
                en: ["Food", "Night", "Photo"],
                jp: ["食べ物", "夜", "写真"]
            },
            description: {
                ru: "Самый узнаваемый район Osaka: вывески, еда, толпы и ночная атмосфера.",
                en: "Osaka’s most recognizable area: signs, food, crowds, and night atmosphere.",
                jp: "大阪らしい看板、食べ物、人の多さ、夜の雰囲気を楽しめます。"
            }
        },
        {
            name: "Osaka Castle",
            lat: 34.6873,
            lng: 135.5262,
            rating: 4,
            tags: {
                ru: ["Замок", "История", "Парк"],
                en: ["Castle", "History", "Park"],
                jp: ["城", "歴史", "公園"]
            },
            description: {
                ru: "Замок и большой парк вокруг. Хорошее место для прогулки и фото.",
                en: "A castle with a large park around it. Good for walking and photos.",
                jp: "大阪城と大きな公園があります。散歩や写真におすすめです。"
            }
        },
        {
            name: "Shinsekai",
            lat: 34.6525,
            lng: 135.5063,
            rating: 4,
            tags: {
                ru: ["Ретро", "Еда", "Tsutenkaku"],
                en: ["Retro", "Food", "Tsutenkaku"],
                jp: ["レトロ", "食べ物", "通天閣"]
            },
            description: {
                ru: "Ретро-район с Tsutenkaku, kushikatsu и очень осакской атмосферой.",
                en: "A retro area with Tsutenkaku, kushikatsu, and a very Osaka atmosphere.",
                jp: "通天閣、串カツ、レトロな大阪の雰囲気を楽しめます。"
            }
        },
        {
            name: "Universal Studios Japan",
            lat: 34.6654,
            lng: 135.4323,
            rating: 5,
            tags: {
                ru: ["Парк", "Развлечения", "Mario"],
                en: ["Theme park", "Fun", "Mario"],
                jp: ["テーマパーク", "遊び", "マリオ"]
            },
            description: {
                ru: "Большой парк развлечений. Лучше покупать билеты заранее и приходить рано.",
                en: "A major theme park. Better to buy tickets in advance and arrive early.",
                jp: "大きなテーマパークです。事前にチケットを買って、早めに行くのがおすすめです。"
            }
        },
        {
            name: "Umeda Sky Building",
            lat: 34.7054,
            lng: 135.4896,
            rating: 4,
            tags: {
                ru: ["Вид", "Небоскрёб", "Вечер"],
                en: ["View", "Skyscraper", "Evening"],
                jp: ["景色", "高層ビル", "夜"]
            },
            description: {
                ru: "Хорошая точка для вида на Osaka, особенно вечером или на закате.",
                en: "A good viewpoint over Osaka, especially in the evening or at sunset.",
                jp: "大阪の景色を楽しめる場所です。夕方や夜が特におすすめです。"
            }
        },
        {
            name: "Kuromon Market",
            lat: 34.6650,
            lng: 135.5063,
            rating: 4,
            tags: {
                ru: ["Еда", "Рынок", "Центр"],
                en: ["Food", "Market", "Center"],
                jp: ["食べ物", "市場", "中心"]
            },
            description: {
                ru: "Популярный рынок с едой и морепродуктами. Удобно рядом с Namba.",
                en: "A popular food market with seafood and snacks. Convenient near Namba.",
                jp: "食べ物と海鮮が多い市場です。なんばから行きやすいです。"
            }
        },
        {
            name: "Osaka Aquarium Kaiyukan",
            lat: 34.6545,
            lng: 135.4289,
            rating: 5,
            tags: {
                ru: ["Аквариум", "Семья", "Залив"],
                en: ["Aquarium", "Family", "Bay"],
                jp: ["水族館", "家族", "湾"]
            },
            description: {
                ru: "Один из самых известных аквариумов Японии. Хорошо подходит на дождливый день.",
                en: "One of Japan’s best-known aquariums. Good for a rainy day.",
                jp: "日本で有名な水族館の一つです。雨の日にもおすすめです。"
            }
        },
        {
            name: "Minoo Park",
            lat: 34.8483,
            lng: 135.4717,
            rating: 5,
            tags: {
                ru: ["Природа", "Водопад", "Осень"],
                en: ["Nature", "Waterfall", "Autumn"],
                jp: ["自然", "滝", "秋"]
            },
            description: {
                ru: "Лесной парк на севере Osaka с водопадом. Особенно красиво осенью.",
                en: "A forest park north of Osaka with a waterfall. Especially beautiful in autumn.",
                jp: "大阪北部の自然公園です。滝があり、秋に特にきれいです。"
            }
        }
    ],

    nara: [
        {
            name: "Nara Park",
            lat: 34.6850,
            lng: 135.8430,
            rating: 5,
            tags: {
                ru: ["Олени", "Парк", "Прогулка"],
                en: ["Deer", "Park", "Walk"],
                jp: ["鹿", "公園", "散歩"]
            },
            description: {
                ru: "Главное место для прогулки среди оленей. Красиво, спокойно и удобно для первого визита.",
                en: "The main place to walk among deer. Beautiful, calm, and easy for a first visit.",
                jp: "鹿と一緒に歩ける有名な公園です。初めての奈良におすすめです。"
            }
        },
        {
            name: "Todai-ji",
            lat: 34.6890,
            lng: 135.8398,
            rating: 5,
            tags: {
                ru: ["Храм", "Будда", "История"],
                en: ["Temple", "Buddha", "History"],
                jp: ["お寺", "大仏", "歴史"]
            },
            description: {
                ru: "Огромный храм с большой статуей Будды. Одно из самых сильных мест в Nara.",
                en: "A huge temple with a large Buddha statue. One of Nara’s strongest places.",
                jp: "大きな大仏がある有名なお寺です。奈良で特に印象に残る場所です。"
            }
        },
        {
            name: "Kasuga Taisha",
            lat: 34.6814,
            lng: 135.8486,
            rating: 4,
            tags: {
                ru: ["Фонари", "Святилище", "Лес"],
                en: ["Lanterns", "Shrine", "Forest"],
                jp: ["灯籠", "神社", "森"]
            },
            description: {
                ru: "Святилище с множеством каменных фонарей и лесной атмосферой.",
                en: "A shrine with many stone lanterns and a forest atmosphere.",
                jp: "たくさんの灯籠と森の雰囲気がある神社です。"
            }
        },
        {
            name: "Kofuku-ji",
            lat: 34.6820,
            lng: 135.8328,
            rating: 4,
            tags: {
                ru: ["Пагода", "Центр", "История"],
                en: ["Pagoda", "Center", "History"],
                jp: ["五重塔", "中心", "歴史"]
            },
            description: {
                ru: "Храмовый комплекс рядом с центром Nara. Хорошо заходит по пути к парку.",
                en: "A temple complex near central Nara. Easy to visit on the way to the park.",
                jp: "奈良中心部に近いお寺です。奈良公園へ行く途中に寄りやすいです。"
            }
        },
        {
            name: "Isuien Garden",
            lat: 34.6875,
            lng: 135.8377,
            rating: 4,
            tags: {
                ru: ["Сад", "Тихо", "Красиво"],
                en: ["Garden", "Quiet", "Beautiful"],
                jp: ["庭園", "静か", "きれい"]
            },
            description: {
                ru: "Красивый сад рядом с главными достопримечательностями. Хорошо для спокойной паузы.",
                en: "A beautiful garden near the main sights. Good for a calm break.",
                jp: "有名な観光地の近くにあるきれいな庭園です。静かに休めます。"
            }
        },
        {
            name: "Mount Wakakusa",
            lat: 34.6911,
            lng: 135.8544,
            rating: 5,
            tags: {
                ru: ["Вид", "Природа", "Закат"],
                en: ["View", "Nature", "Sunset"],
                jp: ["景色", "自然", "夕日"]
            },
            description: {
                ru: "Невысокая гора с видом на Nara. Хорошо для прогулки и заката.",
                en: "A low mountain with a view over Nara. Good for a walk and sunset.",
                jp: "奈良を見渡せる低い山です。散歩や夕日におすすめです。"
            }
        }
    ],

    kanazawa: [
        {
            name: "Kenrokuen",
            lat: 36.5621,
            lng: 136.6625,
            rating: 5,
            tags: {
                ru: ["Сад", "Сезоны", "Классика"],
                en: ["Garden", "Seasons", "Classic"],
                jp: ["庭園", "季節", "定番"]
            },
            description: {
                ru: "Один из самых известных садов Японии. Красив почти в любое время года.",
                en: "One of Japan’s most famous gardens. Beautiful in almost every season.",
                jp: "日本で有名な庭園の一つです。どの季節でもきれいです。"
            }
        },
        {
            name: "Higashi Chaya District",
            lat: 36.5721,
            lng: 136.6669,
            rating: 4,
            tags: {
                ru: ["Старый район", "Чайные дома", "Фото"],
                en: ["Old district", "Tea houses", "Photo"],
                jp: ["古い町", "茶屋", "写真"]
            },
            description: {
                ru: "Старый чайный район с красивыми улицами и спокойной атмосферой.",
                en: "An old tea district with beautiful streets and a calm atmosphere.",
                jp: "古い茶屋街で、きれいな町並みと落ち着いた雰囲気があります。"
            }
        },
        {
            name: "Nagamachi Samurai District",
            lat: 36.5651,
            lng: 136.6525,
            rating: 4,
            tags: {
                ru: ["Самураи", "История", "Прогулка"],
                en: ["Samurai", "History", "Walk"],
                jp: ["侍", "歴史", "散歩"]
            },
            description: {
                ru: "Район самурайских домов и узких улиц. Хорошо дополняет Kenrokuen.",
                en: "A district of samurai houses and narrow streets. A good addition to Kenrokuen.",
                jp: "侍の家と細い道があるエリアです。兼六園と一緒に行きやすいです。"
            }
        },
        {
            name: "21st Century Museum",
            lat: 36.5606,
            lng: 136.6582,
            rating: 4,
            tags: {
                ru: ["Музей", "Современное", "Дизайн"],
                en: ["Museum", "Modern", "Design"],
                jp: ["美術館", "現代", "デザイン"]
            },
            description: {
                ru: "Современный музей в центре Kanazawa. Хорошо сочетать с Kenrokuen и замком.",
                en: "A modern museum in central Kanazawa. Good to combine with Kenrokuen and the castle.",
                jp: "金沢中心部にある現代美術館です。兼六園や城公園と一緒に行きやすいです。"
            }
        },
        {
            name: "Omicho Market",
            lat: 36.5710,
            lng: 136.6557,
            rating: 4,
            tags: {
                ru: ["Рынок", "Морепродукты", "Еда"],
                en: ["Market", "Seafood", "Food"],
                jp: ["市場", "海鮮", "食べ物"]
            },
            description: {
                ru: "Рынок с морепродуктами и местной едой. Хорошо для обеда.",
                en: "A market with seafood and local food. Good for lunch.",
                jp: "海鮮と地元の食べ物が楽しめる市場です。昼ご飯におすすめです。"
            }
        },
        {
            name: "Kanazawa Castle Park",
            lat: 36.5663,
            lng: 136.6598,
            rating: 4,
            tags: {
                ru: ["Замок", "Парк", "Прогулка"],
                en: ["Castle", "Park", "Walk"],
                jp: ["城", "公園", "散歩"]
            },
            description: {
                ru: "Большой парк рядом с Kenrokuen. Удобная и красивая прогулка.",
                en: "A large park next to Kenrokuen. Convenient and beautiful for a walk.",
                jp: "兼六園の近くにある大きな公園です。散歩におすすめです。"
            }
        }
    ],

    hakone: [
        {
            name: "Lake Ashi",
            lat: 35.2056,
            lng: 139.0256,
            rating: 5,
            tags: {
                ru: ["Озеро", "Фудзи", "Виды"],
                en: ["Lake", "Mt. Fuji", "Views"],
                jp: ["湖", "富士山", "景色"]
            },
            description: {
                ru: "Озеро с видами на Fuji в ясную погоду. Хорошо сочетается с канатной дорогой.",
                en: "A lake with Mt. Fuji views in clear weather. Good with the ropeway route.",
                jp: "天気が良いと富士山が見える湖です。ロープウェイと一緒に楽しめます。"
            }
        },
        {
            name: "Hakone Ropeway",
            lat: 35.2467,
            lng: 139.0019,
            rating: 4,
            tags: {
                ru: ["Канатка", "Горы", "Виды"],
                en: ["Ropeway", "Mountains", "Views"],
                jp: ["ロープウェイ", "山", "景色"]
            },
            description: {
                ru: "Канатная дорога с горными видами и ощущением небольшой поездки-приключения.",
                en: "A ropeway with mountain views and a small adventure feeling.",
                jp: "山の景色を楽しめるロープウェイです。少し冒険感があります。"
            }
        },
        {
            name: "Hakone Onsen",
            lat: 35.2324,
            lng: 139.1069,
            rating: 5,
            tags: {
                ru: ["Онсэн", "Релакс", "Ночь"],
                en: ["Onsen", "Relax", "Stay"],
                jp: ["温泉", "リラックス", "宿泊"]
            },
            description: {
                ru: "Hakone — один из классических вариантов для ночёвки в рёкане и отдыха в онсэне.",
                en: "Hakone is a classic place for staying in a ryokan and relaxing in an onsen.",
                jp: "箱根は旅館に泊まって温泉でゆっくりする定番の場所です。"
            }
        },
        {
            name: "Owakudani",
            lat: 35.2443,
            lng: 139.0209,
            rating: 5,
            tags: {
                ru: ["Вулкан", "Виды", "Фудзи"],
                en: ["Volcanic", "Views", "Mt. Fuji"],
                jp: ["火山", "景色", "富士山"]
            },
            description: {
                ru: "Вулканическая зона с паром, запахом серы и видами на Fuji в хорошую погоду.",
                en: "A volcanic area with steam, sulfur smell, and Mt. Fuji views in good weather.",
                jp: "火山のエリアです。煙、硫黄の匂い、天気が良ければ富士山を楽しめます。"
            }
        },
        {
            name: "Hakone Open-Air Museum",
            lat: 35.2447,
            lng: 139.0526,
            rating: 4,
            tags: {
                ru: ["Музей", "Искусство", "Прогулка"],
                en: ["Museum", "Art", "Walk"],
                jp: ["美術館", "アート", "散歩"]
            },
            description: {
                ru: "Музей под открытым небом с искусством и красивым пространством для прогулки.",
                en: "An open-air museum with art and a beautiful space for walking.",
                jp: "屋外でアートを楽しめる美術館です。散歩にもおすすめです。"
            }
        },
        {
            name: "Hakone Shrine",
            lat: 35.2049,
            lng: 139.0256,
            rating: 4,
            tags: {
                ru: ["Святилище", "Озеро", "Тории"],
                en: ["Shrine", "Lake", "Torii"],
                jp: ["神社", "湖", "鳥居"]
            },
            description: {
                ru: "Святилище у озера Ashi с известными воротами torii у воды.",
                en: "A shrine by Lake Ashi with famous torii gates near the water.",
                jp: "芦ノ湖の近くにある神社です。湖の鳥居が有名です。"
            }
        }
    ],

    hiroshima: [
        {
            name: "Peace Memorial Park",
            lat: 34.3929,
            lng: 132.4524,
            rating: 5,
            tags: {
                ru: ["История", "Память", "Музей"],
                en: ["History", "Memory", "Museum"],
                jp: ["歴史", "平和", "資料館"]
            },
            description: {
                ru: "Важное историческое место. Лучше идти спокойно и выделить достаточно времени.",
                en: "An important historical place. Go calmly and give yourself enough time.",
                jp: "大切な歴史の場所です。落ち着いて、時間に余裕を持って行くのがおすすめです。"
            }
        },
        {
            name: "Miyajima / Itsukushima Shrine",
            lat: 34.2959,
            lng: 132.3198,
            rating: 5,
            tags: {
                ru: ["Остров", "Тории", "Олени"],
                en: ["Island", "Torii", "Deer"],
                jp: ["島", "鳥居", "鹿"]
            },
            description: {
                ru: "Остров с известными воротами torii в воде, оленями и красивыми видами.",
                en: "An island with the famous torii gate in the water, deer, and beautiful views.",
                jp: "海の中の鳥居、鹿、きれいな景色を楽しめる島です。"
            }
        },
        {
            name: "Hiroshima Castle",
            lat: 34.4027,
            lng: 132.4594,
            rating: 4,
            tags: {
                ru: ["Замок", "История", "Прогулка"],
                en: ["Castle", "History", "Walk"],
                jp: ["城", "歴史", "散歩"]
            },
            description: {
                ru: "Хорошее место для спокойной прогулки и дополнения к историческому маршруту.",
                en: "A good place for a calm walk and a nice addition to the historical route.",
                jp: "落ち着いて散歩できる場所で、歴史ルートに追加しやすいです。"
            }
        },
        {
            name: "Shukkeien Garden",
            lat: 34.4006,
            lng: 132.4679,
            rating: 4,
            tags: {
                ru: ["Сад", "Тихо", "Центр"],
                en: ["Garden", "Quiet", "Center"],
                jp: ["庭園", "静か", "中心"]
            },
            description: {
                ru: "Красивый сад недалеко от центра. Хорошо для спокойной паузы после исторических мест.",
                en: "A beautiful garden near the center. Good for a calm break after historical sites.",
                jp: "中心部に近いきれいな庭園です。歴史の場所を見た後の休憩におすすめです。"
            }
        },
        {
            name: "Okonomimura",
            lat: 34.3906,
            lng: 132.4620,
            rating: 4,
            tags: {
                ru: ["Еда", "Окономияки", "Вечер"],
                en: ["Food", "Okonomiyaki", "Evening"],
                jp: ["食べ物", "お好み焼き", "夜"]
            },
            description: {
                ru: "Место с большим выбором Hiroshima-style okonomiyaki. Хорошо для ужина.",
                en: "A place with many Hiroshima-style okonomiyaki shops. Good for dinner.",
                jp: "広島風お好み焼きの店が多い場所です。夕食におすすめです。"
            }
        },
        {
            name: "Mount Misen",
            lat: 34.2797,
            lng: 132.3190,
            rating: 5,
            tags: {
                ru: ["Гора", "Вид", "Миядзима"],
                en: ["Mountain", "View", "Miyajima"],
                jp: ["山", "景色", "宮島"]
            },
            description: {
                ru: "Гора на Miyajima с видами на море и острова. Можно подняться пешком или на канатке.",
                en: "A mountain on Miyajima with sea and island views. You can hike or use the ropeway.",
                jp: "宮島にある山です。海と島の景色を楽しめます。徒歩でもロープウェイでも行けます。"
            }
        }
    ],

    sapporo: [
        {
            name: "Sapporo Snow Festival / Odori",
            lat: 43.0607,
            lng: 141.3520,
            rating: 5,
            tags: {
                ru: ["Зима", "Снег", "Фестиваль"],
                en: ["Winter", "Snow", "Festival"],
                jp: ["冬", "雪", "祭り"]
            },
            description: {
                ru: "Один из главных зимних фестивалей Hokkaido. Лучше бронировать жильё заранее.",
                en: "One of Hokkaido’s main winter festivals. Better to book accommodation early.",
                jp: "北海道の有名な冬の祭りです。宿は早めに予約したほうがいいです。"
            }
        },
        {
            name: "Odori Park",
            lat: 43.0609,
            lng: 141.3509,
            rating: 4,
            tags: {
                ru: ["Парк", "Центр", "Фестиваль"],
                en: ["Park", "Center", "Festival"],
                jp: ["公園", "中心", "祭り"]
            },
            description: {
                ru: "Центральный парк Sapporo, где проходят фестивали и удобно гулять.",
                en: "A central park in Sapporo where festivals are held and walks are easy.",
                jp: "札幌の中心にある公園です。祭りも多く、散歩しやすい場所です。"
            }
        },
        {
            name: "Otaru",
            lat: 43.1907,
            lng: 140.9947,
            rating: 4,
            tags: {
                ru: ["Канал", "Дэй-трип", "Снег"],
                en: ["Canal", "Day trip", "Snow"],
                jp: ["運河", "日帰り", "雪"]
            },
            description: {
                ru: "Город рядом с Sapporo с каналом, стеклом, сладостями и красивой зимней атмосферой.",
                en: "A city near Sapporo with a canal, glass, sweets, and beautiful winter atmosphere.",
                jp: "札幌から行きやすい町です。運河、ガラス、スイーツ、冬の雰囲気がきれいです。"
            }
        },
        {
            name: "Sapporo Beer Museum",
            lat: 43.0714,
            lng: 141.3685,
            rating: 4,
            tags: {
                ru: ["Музей", "Еда", "Пиво"],
                en: ["Museum", "Food", "Beer"],
                jp: ["博物館", "食べ物", "ビール"]
            },
            description: {
                ru: "Музей пива и хорошее место, чтобы добавить немного местной атмосферы Sapporo.",
                en: "A beer museum and a good place to add some local Sapporo atmosphere.",
                jp: "ビールの博物館です。札幌らしい雰囲気を少し楽しめます。"
            }
        },
        {
            name: "Mount Moiwa",
            lat: 43.0225,
            lng: 141.3221,
            rating: 5,
            tags: {
                ru: ["Вид", "Ночь", "Гора"],
                en: ["View", "Night", "Mountain"],
                jp: ["景色", "夜", "山"]
            },
            description: {
                ru: "Одна из лучших точек для ночного вида на Sapporo. Хорошо вечером.",
                en: "One of the best viewpoints for Sapporo night views. Good in the evening.",
                jp: "札幌の夜景を楽しめる有名な場所です。夜におすすめです。"
            }
        },
        {
            name: "Moerenuma Park",
            lat: 43.1234,
            lng: 141.4305,
            rating: 4,
            tags: {
                ru: ["Парк", "Архитектура", "Простор"],
                en: ["Park", "Architecture", "Open space"],
                jp: ["公園", "建築", "広い"]
            },
            description: {
                ru: "Большой парк с необычной архитектурой и открытым пространством. Хорошо летом.",
                en: "A large park with unusual architecture and open space. Good in summer.",
                jp: "広くて建築的にも面白い公園です。夏におすすめです。"
            }
        }
    ],

    okinawa: [
        {
            name: "Kokusai-dori",
            lat: 26.2153,
            lng: 127.6840,
            rating: 4,
            tags: {
                ru: ["Еда", "Сувениры", "Наха"],
                en: ["Food", "Souvenirs", "Naha"],
                jp: ["食べ物", "お土産", "那覇"]
            },
            description: {
                ru: "Главная улица Naha с едой, сувенирами и туристической атмосферой.",
                en: "Naha’s main street with food, souvenirs, and tourist atmosphere.",
                jp: "那覇のメインストリートです。食べ物、お土産、観光の雰囲気があります。"
            }
        },
        {
            name: "Shurijo Castle area",
            lat: 26.2170,
            lng: 127.7190,
            rating: 4,
            tags: {
                ru: ["История", "Рюкю", "Культура"],
                en: ["History", "Ryukyu", "Culture"],
                jp: ["歴史", "琉球", "文化"]
            },
            description: {
                ru: "Место, где можно почувствовать историю и культуру Ryukyu.",
                en: "A place where you can feel Ryukyu history and culture.",
                jp: "琉球の歴史と文化を感じられる場所です。"
            }
        },
        {
            name: "Kerama Islands",
            lat: 26.2000,
            lng: 127.3333,
            rating: 5,
            tags: {
                ru: ["Море", "Снорклинг", "Острова"],
                en: ["Sea", "Snorkeling", "Islands"],
                jp: ["海", "シュノーケリング", "島"]
            },
            description: {
                ru: "Очень красивое море, острова и хороший вариант для снорклинга.",
                en: "Very beautiful sea, islands, and a good option for snorkeling.",
                jp: "とてもきれいな海と島があります。シュノーケリングにおすすめです。"
            }
        },
        {
            name: "Churaumi Aquarium",
            lat: 26.6942,
            lng: 127.8780,
            rating: 5,
            tags: {
                ru: ["Аквариум", "Семья", "Море"],
                en: ["Aquarium", "Family", "Sea"],
                jp: ["水族館", "家族", "海"]
            },
            description: {
                ru: "Один из самых известных аквариумов Японии. Хорошо совместить с севером Okinawa.",
                en: "One of Japan’s most famous aquariums. Good to combine with northern Okinawa.",
                jp: "日本で有名な水族館の一つです。沖縄北部と一緒に行きやすいです。"
            }
        },
        {
            name: "American Village",
            lat: 26.3168,
            lng: 127.7558,
            rating: 4,
            tags: {
                ru: ["Вечер", "Еда", "Фото"],
                en: ["Evening", "Food", "Photo"],
                jp: ["夜", "食べ物", "写真"]
            },
            description: {
                ru: "Яркий район с кафе, магазинами и вечерней атмосферой у моря.",
                en: "A colorful area with cafés, shops, and an evening seaside atmosphere.",
                jp: "カフェ、店、海の近くの夜の雰囲気を楽しめるエリアです。"
            }
        },
        {
            name: "Cape Manzamo",
            lat: 26.5041,
            lng: 127.8502,
            rating: 4,
            tags: {
                ru: ["Скалы", "Море", "Виды"],
                en: ["Cliffs", "Sea", "Views"],
                jp: ["崖", "海", "景色"]
            },
            description: {
                ru: "Красивые морские виды и скалы. Хорошая короткая остановка на маршруте по острову.",
                en: "Beautiful sea views and cliffs. A good short stop on an island route.",
                jp: "海と崖の景色がきれいです。島を回る途中に寄りやすい場所です。"
            }
        }
    ],

    fukuoka: [
        {
            name: "Hakata / Tenjin",
            lat: 33.5902,
            lng: 130.4017,
            rating: 4,
            tags: {
                ru: ["Еда", "Город", "Рамэн"],
                en: ["Food", "City", "Ramen"],
                jp: ["食べ物", "都会", "ラーメン"]
            },
            description: {
                ru: "Центральные районы Fukuoka: еда, магазины, ramen и удобная городская атмосфера.",
                en: "Central Fukuoka areas: food, shops, ramen, and convenient city atmosphere.",
                jp: "福岡の中心エリアです。食べ物、買い物、ラーメン、便利な街の雰囲気があります。"
            }
        },
        {
            name: "Yatai food stalls",
            lat: 33.5930,
            lng: 130.4060,
            rating: 5,
            tags: {
                ru: ["Еда", "Вечер", "Атмосфера"],
                en: ["Food", "Evening", "Atmosphere"],
                jp: ["食べ物", "夜", "雰囲気"]
            },
            description: {
                ru: "Уличные лавки yatai — одна из самых известных фишек Fukuoka.",
                en: "Yatai food stalls are one of Fukuoka’s most famous experiences.",
                jp: "屋台は福岡らしい有名な体験の一つです。"
            }
        },
        {
            name: "Dazaifu Tenmangu",
            lat: 33.5215,
            lng: 130.5348,
            rating: 4,
            tags: {
                ru: ["Святилище", "Дэй-трип", "История"],
                en: ["Shrine", "Day trip", "History"],
                jp: ["神社", "日帰り", "歴史"]
            },
            description: {
                ru: "Красивое святилище рядом с Fukuoka. Хорошо для короткой поездки.",
                en: "A beautiful shrine near Fukuoka. Good for a short trip.",
                jp: "福岡から行きやすいきれいな神社です。短い旅行におすすめです。"
            }
        },
        {
            name: "Ohori Park",
            lat: 33.5860,
            lng: 130.3762,
            rating: 4,
            tags: {
                ru: ["Парк", "Озеро", "Прогулка"],
                en: ["Park", "Lake", "Walk"],
                jp: ["公園", "湖", "散歩"]
            },
            description: {
                ru: "Большой парк с озером. Хорошо для спокойной прогулки в городе.",
                en: "A large park with a lake. Good for a calm walk in the city.",
                jp: "湖がある大きな公園です。街の中で落ち着いて散歩できます。"
            }
        },
        {
            name: "Fukuoka Tower / Momochi",
            lat: 33.5933,
            lng: 130.3515,
            rating: 4,
            tags: {
                ru: ["Башня", "Море", "Вид"],
                en: ["Tower", "Sea", "View"],
                jp: ["タワー", "海", "景色"]
            },
            description: {
                ru: "Район у моря с башней, пляжем и видом на город.",
                en: "A seaside area with a tower, beach, and city views.",
                jp: "海の近くにあるエリアです。タワー、ビーチ、街の景色を楽しめます。"
            }
        },
        {
            name: "Nanzoin",
            lat: 33.6156,
            lng: 130.5715,
            rating: 4,
            tags: {
                ru: ["Будда", "Тихо", "Дэй-трип"],
                en: ["Buddha", "Quiet", "Day trip"],
                jp: ["大仏", "静か", "日帰り"]
            },
            description: {
                ru: "Храм с большой лежащей статуей Будды. Интересная и более спокойная поездка из Fukuoka.",
                en: "A temple with a large reclining Buddha statue. An interesting and calmer trip from Fukuoka.",
                jp: "大きな涅槃像があるお寺です。福岡から行ける静かな場所です。"
            }
        }
    ]
};

function getLang() {
    return window.appI18n.getLanguage();
}

function t(key) {
    return window.appI18n.t(key);
}

function getCrowdText(crowd) {
    if (crowd === "high") {
        return t("crowdHigh");
    }

    if (crowd === "medium") {
        return t("crowdMedium");
    }

    return t("crowdLow");
}

function createCrowdIndicator(crowd) {
    const label = getCrowdText(crowd);
    const countMap = {
        high: 3,
        medium: 2,
        low: 1
    };
    const count = countMap[crowd] || 1;
    let people = "";

    for (let i = 0; i < count; i += 1) {
        people += '<span class="crowd-person" aria-hidden="true"></span>';
    }

    return `<span class="crowd crowd-icon ${crowd}" aria-label="${label}" title="${label}"><span class="crowd-people crowd-people-${count}" aria-hidden="true">${people}</span></span>`;
}

function createRating(rating) {
    return "★".repeat(rating) + "☆".repeat(5 - rating);
}



function getLocalizedValue(value) {
    const lang = getLang();

    if (!value) {
        return "";
    }

    return value[lang] || value.ru || "";
}

function getRouteCategoryLabel(category) {
    const labels = {
        classic: t("routeFilterClassic"),
        culture: t("routeFilterCulture"),
        food: t("routeFilterFood"),
        shopping: t("routeFilterShopping"),
        nature: t("routeFilterNature")
    };

    return labels[category] || t("routeFilterAll");
}

function getRouteById(routeId) {
    return readyRoutes.find(function (route) {
        return route.id === routeId;
    });
}

function getRouteCities(route) {
    return route.cityIds.map(function (cityId) {
        return getCityById(cityId);
    }).filter(Boolean);
}

function updateActiveRoutePanel() {
    travelMapExplorer?.render();
    const panel = document.getElementById("activeRouteMapPanel");
    const titleElement = document.getElementById("activeRouteMapTitle");
    const textElement = document.getElementById("activeRouteMapText");

    if (!panel || !titleElement || !textElement) {
        return;
    }

    const route = getRouteById(activeRouteId);

    if (!route) {
        panel.classList.add("hidden-content");
        titleElement.textContent = "";
        textElement.textContent = "";
        return;
    }

    panel.classList.remove("hidden-content");
    titleElement.textContent = getLocalizedValue(route.title);
    textElement.textContent = t("activeRouteText");
}

function createRouteNumberIcon(index) {
    return L.divIcon({
        className: "route-map-number-marker",
        html: `<span>${index + 1}</span>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
    });
}

function renderActiveRouteOnMap(shouldFitBounds) {
    if (!japanMap || !routeMapLayer) {
        updateActiveRoutePanel();
        return;
    }

    routeMapLayer.clearLayers();

    const route = getRouteById(activeRouteId);

    if (!route) {
        updateActiveRoutePanel();
        return;
    }

    const routeCities = getRouteCities(route);
    const coords = routeCities.map(function (city) {
        return [city.lat, city.lng];
    });

    if (coords.length < 1) {
        updateActiveRoutePanel();
        return;
    }

    if (coords.length > 1) {
        L.polyline(coords, {
            color: "#8076e8",
            weight: 4,
            opacity: 0.88,
            dashArray: "10 8",
            lineCap: "round",
            lineJoin: "round"
        }).addTo(routeMapLayer);
    }

    routeCities.forEach(function (city, index) {
        const cityLabel = routeCityNames[city.id]?.[["ru", "en", "jp"].indexOf(getLang())] || city.name;
        const marker = L.marker([city.lat, city.lng], {
            icon: createRouteNumberIcon(index),
            title: `${index + 1}. ${cityLabel}`,
            alt: `${index + 1}. ${cityLabel}`,
            zIndexOffset: 900
        });
        const tooltip = document.createElement("span");
        tooltip.textContent = cityLabel;
        marker.bindTooltip(tooltip, { permanent: japanMap.getZoom() >= 6, direction: city.id === "osaka" ? "left" : city.id === "nara" ? "bottom" : "top", offset: [0, -8], className: "tm-city-label" });

        marker.bindPopup(`
            <div class="map-popup route-map-popup">
                <span class="map-status">${t("activeRouteLabel")}</span>
                <h3>${index + 1}. ${city.name}</h3>
                <p>${city.description[getLang()]}</p>
                <button type="button" data-travel-action="select-city" data-city-id="${city.id}">${t("showPlacesBtn")}</button>
            </div>
        `);

        marker.addTo(routeMapLayer);
    });

    updateActiveRoutePanel();

    if (shouldFitBounds && coords.length > 1) {
        const bounds = L.latLngBounds(coords);
        japanMap.fitBounds(bounds, {
            padding: [36, 36],
            maxZoom: 7
        });
    } else if (shouldFitBounds && coords.length === 1) {
        japanMap.setView(coords[0], 10);
    }
}

function clearActiveRouteMap() {
    activeRouteId = "";

    if (routeMapLayer) {
        routeMapLayer.clearLayers();
    }

    updateActiveRoutePanel();
    renderReadyRoutes();
    initTripBudgetCalculator();
}

function activateRouteOnMap(routeId) {
    const route = getRouteById(routeId);

    if (!route) {
        return;
    }

    activateTravelMode("routes", {
        scroll: false
    });

    activeRouteId = routeId;
    const tripRouteSelect = document.getElementById("tripRouteSelect");
    if (tripRouteSelect) {
        tripRouteSelect.value = routeId;
        saveTripBudgetDraft();
        updateTripBudgetSummary();
    }
    renderActiveRouteOnMap(true);
    renderReadyRoutes();

    const mapSection = document.querySelector(".map-section");

    if (mapSection) {
        mapSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    if (japanMap) {
        setTimeout(function () {
            japanMap.invalidateSize();
            renderActiveRouteOnMap(true);
        }, 400);
    }
}

function getRouteBudgetPreview(budgetText) {
    if (!budgetText) {
        return { amount: "", note: "" };
    }

    const text = String(budgetText).trim();
    const amountMatch = text.match(/¥[\d,]+(?:[–〜-]¥?[\d,]+)?\+?/);
    const amount = amountMatch ? amountMatch[0].replace(/〜/g, "–") : text.split(/[.!。]/)[0].trim();
    const lang = getLang();
    const note = t("tripBudgetWithStayNote");

    return { amount: amount || text, note: amountMatch ? note : "" };
}


function formatYen(value) {
    const safeValue = Number.isFinite(Number(value)) ? Number(value) : 0;
    return "¥" + Math.round(safeValue).toLocaleString("en-US");
}

function formatYenRange(range) {
    if (!range || !Number.isFinite(range[0]) || !Number.isFinite(range[1])) {
        return "¥0 – ¥0";
    }

    if (Number(range[0]) === Number(range[1])) {
        return formatYen(range[0]);
    }

    return `${formatYen(range[0])} – ${formatYen(range[1])}`;
}

function getYenRangeMarkup(range) {
    if (!range || !Number.isFinite(range[0]) || !Number.isFinite(range[1])) {
        return '<span class="yen-range"><span class="yen-amount">¥0</span><span class="yen-separator">–</span><span class="yen-amount">¥0</span></span>';
    }

    const min = formatYen(range[0]);
    const max = formatYen(range[1]);

    if (Number(range[0]) === Number(range[1])) {
        return `<span class="yen-range yen-range-single"><span class="yen-amount">${min}</span></span>`;
    }

    return `<span class="yen-range"><span class="yen-amount">${min}</span><span class="yen-separator">–</span><span class="yen-amount">${max}</span></span>`;
}

function setYenRangeElement(element, range) {
    if (!element) {
        return;
    }

    element.innerHTML = getYenRangeMarkup(range);
}

function multiplyRange(range, multiplier) {
    return [Math.round(range[0] * multiplier), Math.round(range[1] * multiplier)];
}

function addRanges() {
    const total = [0, 0];
    Array.prototype.slice.call(arguments).forEach(function (range) {
        if (Array.isArray(range)) {
            total[0] += Number(range[0]) || 0;
            total[1] += Number(range[1]) || 0;
        }
    });
    return total;
}

function parseBudgetRange(text) {
    if (!text) {
        return [0, 0];
    }
    const normalized = String(text).replace(/〜/g, "–").replace(/-/g, "–");
    const match = normalized.match(/¥([\d,]+)\s*–\s*¥?([\d,]+)/);
    if (match) {
        return [Number(match[1].replace(/,/g, "")), Number(match[2].replace(/,/g, ""))];
    }
    const single = normalized.match(/¥([\d,]+)/);
    if (single) {
        const value = Number(single[1].replace(/,/g, ""));
        return [value, value];
    }
    return [0, 0];
}

function getTripDays() {
    const startInput = document.getElementById("tripStartDate");
    const endInput = document.getElementById("tripEndDate");
    if (!startInput || !endInput || !startInput.value || !endInput.value) {
        return 7;
    }
    const start = Date.parse(startInput.value + "T00:00:00Z");
    const end = Date.parse(endInput.value + "T00:00:00Z");
    // Arrival and departure are both trip days; UTC avoids daylight-saving drift.
    return Math.max(1, Math.round((end - start) / 86400000) + 1);
}

function getTripTravelers() {
    const input = document.getElementById("tripTravelers");
    const value = input ? Number(input.value) : 1;
    return Math.min(Math.max(value || 1, 1), 8);
}

function getTripStartDateValue() {
    const startInput = document.getElementById("tripStartDate");
    if (!startInput || !startInput.value) {
        return null;
    }
    const date = new Date(startInput.value + "T00:00:00");
    return Number.isNaN(date.getTime()) ? null : date;
}

function isMonthDayInRange(date, startMonth, startDay, endMonth, endDay) {
    if (!date) {
        return false;
    }
    const current = (date.getMonth() + 1) * 100 + date.getDate();
    const start = startMonth * 100 + startDay;
    const end = endMonth * 100 + endDay;

    if (start <= end) {
        return current >= start && current <= end;
    }

    return current >= start || current <= end;
}

function getTripDateMultiplier(kind) {
    const date = getTripStartDateValue();
    if (!date) {
        return 1;
    }

    let multiplier = 1;
    const month = date.getMonth() + 1;
    const dayOfWeek = date.getDay();

    // Пиковые периоды в Японии: Новый год, сакура, Golden Week, Obon, осенние листья.
    if (isMonthDayInRange(date, 12, 25, 1, 5)) {
        multiplier = 1.34;
    } else if (isMonthDayInRange(date, 3, 20, 4, 10)) {
        multiplier = 1.24;
    } else if (isMonthDayInRange(date, 4, 27, 5, 7)) {
        multiplier = 1.30;
    } else if (isMonthDayInRange(date, 8, 8, 8, 18)) {
        multiplier = 1.22;
    } else if (isMonthDayInRange(date, 11, 15, 12, 5)) {
        multiplier = 1.18;
    } else if (month === 7 || month === 8) {
        multiplier = 1.10;
    } else if (month === 1 || month === 2 || month === 6) {
        multiplier = 0.93;
    }

    // Пятница/суббота/воскресенье часто дороже по перелётам.
    if (kind === "flight" && (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0)) {
        multiplier += 0.04;
    }

    // Жильё реагирует на сезон сильнее, чем еда/быт, но мягче, чем авиабилеты.
    if (kind === "stay") {
        return 1 + (multiplier - 1) * 0.7;
    }

    return multiplier;
}

function getSelectedFlightRange() {
    const countrySelect = document.getElementById("tripOriginCountry");
    const citySelect = document.getElementById("tripOriginCity");
    const arrivalSelect = document.getElementById("tripArrivalCity");
    if (!countrySelect || !citySelect || !arrivalSelect) {
        return [0, 0];
    }
    const country = tripFlightOrigins[countrySelect.value] || tripFlightOrigins.russia;
    const city = country.cities[citySelect.value] || Object.values(country.cities)[0];
    const arrival = tripArrivalCities[arrivalSelect.value] || tripArrivalCities.tokyo;
    const routeRange = multiplyRange(city.base, arrival.multiplier);
    return multiplyRange(routeRange, getTripDateMultiplier("flight"));
}

function getSelectedTravelStyle() {
    const select = document.getElementById("tripTravelStyle");
    return select && tripBudgetProfiles[select.value] ? select.value : "standard";
}

function getSelectedAccommodation() {
    const select = document.getElementById("tripAccommodation");
    return select && tripAccommodationProfiles[select.value] ? select.value : "business";
}

function getSelectedTransportMode() {
    const select = document.getElementById("tripTransportMode");
    return select && tripTransportProfiles[select.value] ? select.value : "regional";
}

function getArrivalCostMultiplier() {
    const arrivalSelect = document.getElementById("tripArrivalCity");
    const arrival = arrivalSelect ? arrivalSelect.value : "tokyo";
    return tripArrivalCostMultipliers[arrival] || 1;
}

function getSelectedRouteDays() {
    const routeSelect = document.getElementById("tripRouteSelect");
    const selectedRoute = routeSelect && routeSelect.value !== "custom" ? getRouteById(routeSelect.value) : null;

    if (selectedRoute && Number(selectedRoute.days)) {
        return Number(selectedRoute.days);
    }

    return getTripDays();
}

function normalizeRange(range) {
    return [
        Math.max(0, Math.round(Number(range[0]) || 0)),
        Math.max(0, Math.round(Number(range[1]) || 0))
    ];
}

function getStayRange(days, travelers) {
    const nights = Math.max(days - 1, 0);
    const style = tripBudgetProfiles[getSelectedTravelStyle()];
    const accommodation = tripAccommodationProfiles[getSelectedAccommodation()];
    const multiplier = style.stayMultiplier * getArrivalCostMultiplier() * getTripDateMultiplier("stay");
    return normalizeRange([
        accommodation.stay[0] * nights * travelers * multiplier,
        accommodation.stay[1] * nights * travelers * multiplier
    ]);
}

function getFoodRange(days, travelers) {
    const style = tripBudgetProfiles[getSelectedTravelStyle()];
    const multiplier = getArrivalCostMultiplier();
    return normalizeRange([
        style.food[0] * days * travelers * multiplier,
        style.food[1] * days * travelers * multiplier
    ]);
}

function getTransportRange(days, travelers) {
    const transport = tripTransportProfiles[getSelectedTransportMode()];
    return normalizeRange([
        (transport.perDay[0] * days * travelers) + transport.fixed[0],
        (transport.perDay[1] * days * travelers) + transport.fixed[1]
    ]);
}

function getActivitiesRange(days, travelers) {
    const style = tripBudgetProfiles[getSelectedTravelStyle()];
    return normalizeRange([
        style.activities[0] * days * travelers,
        style.activities[1] * days * travelers
    ]);
}

function getExtrasRange(days, travelers) {
    const style = tripBudgetProfiles[getSelectedTravelStyle()];
    const base = [
        style.extras[0] * days * travelers,
        style.extras[1] * days * travelers
    ];

    // Страховка, eSIM/симка, мелкие комиссии. Чем длиннее поездка, тем меньше дневная цена.
    const fixed = travelers * 3500;
    return normalizeRange([base[0] + fixed, base[1] + fixed + travelers * 2500]);
}

function getSelectedRouteRange() {
    const days = getSelectedRouteDays();
    const travelers = getTripTravelers();
    const routeSelect = document.getElementById("tripRouteSelect");
    const selectedRoute = routeSelect && routeSelect.value !== "custom" ? getRouteById(routeSelect.value) : null;

    const calculatedRange = addRanges(
        getStayRange(days, travelers),
        getFoodRange(days, travelers),
        getTransportRange(days, travelers),
        getActivitiesRange(days, travelers),
        getExtrasRange(days, travelers)
    );

    if (!selectedRoute) {
        return calculatedRange;
    }

    const readyRouteBase = multiplyRange(parseBudgetRange(getLocalizedValue(selectedRoute.budget)), travelers);
    const transportMode = tripTransportProfiles[getSelectedTransportMode()];
    const style = tripBudgetProfiles[getSelectedTravelStyle()];
    const accommodation = tripAccommodationProfiles[getSelectedAccommodation()];
    const multiplier = ((style.stayMultiplier + accommodation.multiplier + transportMode.routeMultiplier) / 3) * getArrivalCostMultiplier() * getTripDateMultiplier("stay");

    const adjustedReadyRoute = normalizeRange([
        readyRouteBase[0] * multiplier,
        readyRouteBase[1] * multiplier
    ]);

    // Берём более реалистичный максимум между готовым маршрутом и детальным расчётом,
    // чтобы при дорогом жилье/транспорте бюджет не был занижен.
    return [
        Math.max(adjustedReadyRoute[0], calculatedRange[0]),
        Math.max(adjustedReadyRoute[1], calculatedRange[1])
    ];
}

function getSelectedReserveRange() {
    const reserveSelect = document.getElementById("tripReserveSelect");
    const value = reserveSelect ? Number(reserveSelect.value) || 0 : 0;
    const travelers = getTripTravelers();
    return [value * travelers, value * travelers];
}

function fillTripSelect(select, options) {
    if (!select) {
        return;
    }
    select.innerHTML = options.map(function (option) {
        return `<option value="${option.value}"${option.selected ? " selected" : ""}>${option.label}</option>`;
    }).join("");
}

function renderTripBudgetOptions() {
    const countrySelect = document.getElementById("tripOriginCountry");
    const citySelect = document.getElementById("tripOriginCity");
    const arrivalSelect = document.getElementById("tripArrivalCity");
    const routeSelect = document.getElementById("tripRouteSelect");
    if (!countrySelect || !citySelect || !arrivalSelect || !routeSelect) {
        return;
    }
    const currentCountry = countrySelect.value || "russia";
    fillTripSelect(countrySelect, Object.keys(tripFlightOrigins).map(function (key) {
        return { value: key, label: getLocalizedValue(tripFlightOrigins[key].label), selected: key === currentCountry };
    }));
    const country = tripFlightOrigins[countrySelect.value] || tripFlightOrigins.russia;
    const currentCity = citySelect.value && country.cities[citySelect.value] ? citySelect.value : Object.keys(country.cities)[0];
    fillTripSelect(citySelect, Object.keys(country.cities).map(function (key) {
        return { value: key, label: getLocalizedValue(country.cities[key].label), selected: key === currentCity };
    }));
    const currentArrival = arrivalSelect.value || "tokyo";
    fillTripSelect(arrivalSelect, Object.keys(tripArrivalCities).map(function (key) {
        return { value: key, label: getLocalizedValue(tripArrivalCities[key].label), selected: key === currentArrival };
    }));
    const currentRoute = routeSelect.value || "custom";
    const routeOptions = [{ value: "custom", label: t("tripRouteCustom"), selected: currentRoute === "custom" }].concat(readyRoutes.map(function (route) {
        return { value: route.id, label: `${t("tripRouteReadyPrefix")}: ${getLocalizedValue(route.title)}`, selected: route.id === currentRoute };
    }));
    fillTripSelect(routeSelect, routeOptions);
}

function renderTripBudgetTips(totalRange, days, travelers) {
    const tipsElement = document.getElementById("tripBudgetTips");

    if (!tipsElement) {
        return;
    }

    const perPersonMin = Math.round(totalRange[0] / travelers);
    const perPersonMax = Math.round(totalRange[1] / travelers);
    const perDayMin = Math.round(perPersonMin / Math.max(days, 1));
    const perDayMax = Math.round(perPersonMax / Math.max(days, 1));

    tipsElement.innerHTML = `
        <div>
            <span>${t("tripPerPersonLabel")}</span>
            <b id="tripPerPersonRange">${formatYenRange([perPersonMin, perPersonMax])}</b>
        </div>
        <div>
            <span>${t("tripPerDayLabel")}</span>
            <b id="tripPerDayRange">${formatYenRange([perDayMin, perDayMax])}</b>
        </div>
        <p>${t("tripBudgetTipText")}</p>
    `;
}

const tripValidationCopy = {
    ru: { dates: "Дата возвращения не может быть раньше даты вылета. Исправь даты для расчёта.", partial: "Укажи обе даты или очисти обе, чтобы посмотреть пример.", people: "Укажи целое число путешественников от 1 до 8.", example: "Даты не выбраны: пример на {days} дн.", mismatch: "По датам — {actual} дн., выбранный маршрут — {days} дн. Сейчас рассчитан маршрут: для расчёта всех дней выбери «Соберу сам по датам»." },
    en: { dates: "The return date cannot be before departure. Correct the dates to calculate.", partial: "Enter both dates, or clear both to see an example.", people: "Enter a whole number of travelers from 1 to 8.", example: "No dates selected: a {days}-day example.", mismatch: "Your dates span {actual} days, but the route is {days} days. The estimate uses the route length. Select “Build my own by dates” to calculate all your days." },
    jp: { dates: "帰りの日付は出発日以降にしてください。修正後に計算されます。", partial: "両方の日付を入力するか、両方を消して計算例を表示してください。", people: "人数は1〜8の整数で入力してください。", example: "日付未選択：{days}日間の計算例です。", mismatch: "入力日程は{actual}日、選択ルートは{days}日です。現在はルートの日数で計算しています。全日程を計算するには「日程から自分で作る」を選んでください。" }
};

let currentTripCalculation = null;
window.JSGTravelCalculator = Object.freeze({ snapshot: () => currentTripCalculation ? JSON.parse(JSON.stringify(currentTripCalculation)) : null });
function updateTripBudgetSummary() {
    currentTripCalculation = null;
    const totalElement = document.getElementById("tripTotalRange");
    const flightElement = document.getElementById("tripFlightRange");
    const stayElement = document.getElementById("tripStayRange");
    const foodElement = document.getElementById("tripFoodRange");
    const transportElement = document.getElementById("tripTransportRange");
    const activitiesElement = document.getElementById("tripActivitiesRange");
    const extrasElement = document.getElementById("tripExtrasRange");
    const routeElement = document.getElementById("tripRouteRange");
    const reserveElement = document.getElementById("tripReserveRange");
    const routeTextElement = document.getElementById("tripSummaryRoute");

    if (!totalElement || !flightElement || !stayElement || !foodElement || !transportElement || !activitiesElement || !extrasElement || !reserveElement || !routeTextElement) {
        return;
    }

    const travelers = getTripTravelers();
    const c = tripValidationCopy[window.appI18n?.getLanguage()] || tripValidationCopy.ru;
    const start = document.getElementById("tripStartDate"), end = document.getElementById("tripEndDate"), people = document.getElementById("tripTravelers");
    const days = start.value && end.value ? getTripDays() : getSelectedRouteDays();
    const badDate = Boolean(start.value && end.value && end.value < start.value);
    const partialDate = Boolean(start.value) !== Boolean(end.value);
    const badPeople = people.value === "" || !Number.isInteger(Number(people.value)) || Number(people.value) < 1 || Number(people.value) > 8;
    start.setAttribute("aria-invalid", String(badDate || partialDate || start.validity.badInput));
    end.setAttribute("aria-invalid", String(badDate || partialDate || end.validity.badInput));
    people.setAttribute("aria-invalid", String(badPeople));
    const status = document.getElementById("tripBudgetStatus");
    const outOfRange = days > 60 || start.value && JSGTripBudget.day(start.value) === null || end.value && JSGTripBudget.day(end.value) === null;
    if (outOfRange) { start.setAttribute("aria-invalid", "true"); end.setAttribute("aria-invalid", "true"); }
    const error = outOfRange ? {ru:"Укажи корректные даты поездки длительностью от 1 до 60 дней.",en:"Enter valid dates for a trip of 1–60 days.",jp:"1〜60日間の旅行となる正しい日付を入力してください。"}[window.appI18n?.getLanguage() || "ru"] : badDate || start.validity.badInput || end.validity.badInput ? c.dates : partialDate ? c.partial : badPeople ? c.people : "";
    if (status) {
        const routeDays = getSelectedRouteDays();
        const mismatch = {ru:"По датам — {actual} дн., маршрут — {days} дн. Стоимость рассчитана на все твои дни; план по дням нужно адаптировать.",en:"Your dates span {actual} days; the route is {days} days. Costs cover all your days; adapt the itinerary.",jp:"滞在日程は{actual}日、ルートは{days}日です。費用は全滞在日数分です。日程を調整してください。"}[window.appI18n?.getLanguage() || "ru"];
        status.textContent = error || (!start.value ? c.example.replaceAll("{days}", days) : routeDays !== days ? mismatch.replaceAll("{days}", routeDays).replaceAll("{actual}", days) : "");
        status.hidden = !status.textContent;
        status.classList.toggle("trip-budget-error", Boolean(error));
    }
    if (error) {
        [totalElement, flightElement, stayElement, foodElement, transportElement, activitiesElement, extrasElement, routeElement, reserveElement].filter(Boolean).forEach(e => { e.textContent = "—"; });
        document.getElementById("tripBudgetTips")?.replaceChildren();
        routeTextElement.textContent = "";
        window.dispatchEvent(new Event("jsg:trip-budget-updated"));
        return;
    }
    const model = JSGTripBudget.calculate({days, start: start.value, end: end.value, travelers,
        routeId: document.getElementById("tripRouteSelect").value,
        country: document.getElementById("tripOriginCountry").value, origin: document.getElementById("tripOriginCity").value,
        arrival: document.getElementById("tripArrivalCity").value, city: document.getElementById("tripArrivalCity").value,
        housing: getSelectedAccommodation(), style: getSelectedTravelStyle(), transport: getSelectedTransportMode(),
        reserve: Number(document.getElementById("tripReserveSelect").value), extra: 0});
    currentTripCalculation = model;
    const line = key => {const row=model.lines.find(item=>item.key===key); return [row.low,row.high];};
    const flightRange = line("flight");
    const stayRange = line("stay");
    const foodRange = line("food");
    const transportRange = line("transport");
    const activitiesRange = line("activities");
    const extrasRange = line("extras");
    const routeRange = addRanges(stayRange, foodRange, transportRange, activitiesRange, extrasRange);
    const reserveRange = getSelectedReserveRange();
    const totalRange = addRanges(flightRange, routeRange, reserveRange);

    setYenRangeElement(flightElement, flightRange);
    setYenRangeElement(stayElement, stayRange);
    setYenRangeElement(foodElement, foodRange);
    setYenRangeElement(transportElement, transportRange);
    setYenRangeElement(activitiesElement, activitiesRange);
    setYenRangeElement(extrasElement, extrasRange);

    if (routeElement) {
        setYenRangeElement(routeElement, routeRange);
    }

    setYenRangeElement(reserveElement, reserveRange);
    setYenRangeElement(totalElement, totalRange);
    renderTripBudgetTips(totalRange, days, travelers);

    const routeSelect = document.getElementById("tripRouteSelect");
    const selectedRoute = routeSelect && routeSelect.value !== "custom" ? getRouteById(routeSelect.value) : null;
    routeTextElement.textContent = selectedRoute
        ? `${getLocalizedValue(selectedRoute.title)} · ${days} ${t("tripDaysUnit")} · ${travelers} ${t("tripPeopleUnit")}`
        : `${t("tripRouteCustom")} · ${days} ${t("tripDaysUnit")} · ${travelers} ${t("tripPeopleUnit")}`;
    window.dispatchEvent(new Event("jsg:trip-budget-updated"));
}

const tripDraftKey = "jsg-travel-budget-draft-v1";
const tripDraftFields = ["tripOriginCountry", "tripOriginCity", "tripArrivalCity", "tripStartDate", "tripEndDate", "tripTravelers", "tripTravelStyle", "tripAccommodation", "tripTransportMode", "tripRouteSelect", "tripReserveSelect"];
function tripDraftStatus(status) {
    const form = document.getElementById("tripBudgetForm");
    if (form) form.dataset.draftStatus = status;
    window.dispatchEvent(new Event("jsg:trip-draft-updated"));
}
function saveTripBudgetDraft() {
    try {
        const fields = Object.fromEntries(tripDraftFields.map(id => [id, document.getElementById(id).value]));
        localStorage.setItem(tripDraftKey, JSON.stringify({ version: 1, fields }));
        tripDraftStatus("saved");
    } catch { tripDraftStatus("unavailable"); }
}
function restoreTripBudgetDraft() {
    let raw;
    try { raw = localStorage.getItem(tripDraftKey); } catch { tripDraftStatus("unavailable"); return; }
    if (!raw) return;
    let draft;
    try {
        if (raw.length > 4096) throw new Error("Draft too large");
        draft = JSON.parse(raw);
        if (draft?.version !== 1 || !draft.fields || typeof draft.fields !== "object" || Array.isArray(draft.fields)) throw new Error("Invalid draft");
    } catch { tripDraftStatus("invalid"); return; }
    let ignored = false;
    // Country comes first: rebuild its city options before restoring the saved city.
    for (const id of tripDraftFields) {
        const element = document.getElementById(id), value = draft.fields[id];
        const valid = typeof value === "string" && value.length <= 80 && (element.tagName === "SELECT"
            ? [...element.options].some(option => option.value === value)
            : element.type === "date" ? value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value)
            : value === "" || /^-?\d+(\.\d+)?$/.test(value));
        if (!valid) { ignored = true; continue; }
        element.value = value;
        if (element.value !== value) ignored = true;
        if (id === "tripOriginCountry") renderTripBudgetOptions();
    }
    tripDraftStatus(ignored ? "invalid" : "restored");
}

function initTripBudgetCalculator() {
    const wrapper = document.getElementById("tripBudgetCalculator");
    if (!wrapper || wrapper.dataset.initialized === "true") {
        renderTripBudgetOptions();
        updateTripBudgetSummary();
        return;
    }
    wrapper.dataset.initialized = "true";
    renderTripBudgetOptions();
    restoreTripBudgetDraft();
    document.getElementById("tripBudgetForm")?.addEventListener("submit", event => {
        event.preventDefault();
        saveTripBudgetDraft();
        updateTripBudgetSummary();
        const target = wrapper.querySelector('[aria-invalid="true"]') || document.getElementById("tripResult");
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    });
    document.getElementById("tripResetBtn")?.addEventListener("click", () => {
        document.getElementById("tripBudgetForm").reset();
        const defaults = { tripOriginCountry: "russia", tripOriginCity: "", tripArrivalCity: "tokyo", tripRouteSelect: "custom" };
        for (const [id, value] of Object.entries(defaults)) document.getElementById(id).value = value;
        renderTripBudgetOptions();
        try { localStorage.removeItem(tripDraftKey); tripDraftStatus("cleared"); } catch { tripDraftStatus("unavailable"); }
        updateTripBudgetSummary();
        document.getElementById("tripOriginCountry").focus({ preventScroll: true });
    });

    tripDraftFields.forEach(function (id) {
        const element = document.getElementById(id);
        if (!element) {
            return;
        }
        const onEdit = function () {
            if (id === "tripOriginCountry") {
                const citySelect = document.getElementById("tripOriginCity");
                if (citySelect) {
                    citySelect.value = "";
                }
                renderTripBudgetOptions();
            }
            saveTripBudgetDraft();
            updateTripBudgetSummary();
        };
        element.addEventListener("change", onEdit);
        element.addEventListener("input", onEdit);
    });

    const openRouteBtn = document.getElementById("tripOpenSelectedRouteBtn");
    if (openRouteBtn) {
        openRouteBtn.addEventListener("click", function () {
            const routeSelect = document.getElementById("tripRouteSelect");
            if (routeSelect && routeSelect.value && routeSelect.value !== "custom") {
                activateRouteOnMap(routeSelect.value);
            } else {
                activateTravelMode("routes");
            }
        });
    }

    const buildOwnBtn = document.getElementById("tripBuildOwnBtn");
    if (buildOwnBtn) {
        buildOwnBtn.addEventListener("click", function () {
            activateTravelMode("build");
        });
    }

    updateTripBudgetSummary();
}

// Existing local artwork: each itinerary has an explicit, themed cover.
const routeCovers = {
    "first-time-7": "ready-routes/portrait-v2/first-time-7.webp", "golden-10": "ready-routes/portrait-v2/golden-10.webp",
    "culture-kyoto-nara": "ready-routes/portrait-v2/culture-kyoto-nara.webp", "food-night": "ready-routes/portrait-v2/food-night.webp",
    "shopping-anime": "ready-routes/portrait-v2/shopping-anime.webp", "fuji-onsen-nature": "ready-routes/portrait-v2/fuji-onsen-nature.webp",
    "tokyo-hakone-slow": "ready-routes/portrait-v2/tokyo-hakone-slow.webp", "kansai-short-3": "ready-routes/portrait-v2/kansai-short-3.webp",
    "kanazawa-crafts": "ready-routes/portrait-v2/kanazawa-crafts.webp", "west-hiroshima-fukuoka": "ready-routes/portrait-v2/west-hiroshima-fukuoka.webp",
    "hokkaido-sapporo-snow": "ready-routes/portrait-v2/hokkaido-sapporo-snow.webp", "okinawa-island-break": "ready-routes/portrait-v2/okinawa-island-break.webp",
    "autumn-gardens": "ready-routes/portrait-v2/autumn-gardens.webp", "grand-japan-14": "ready-routes/portrait-v2/grand-japan-14.webp"
};
const expandedRouteSections = new Set(readyRoutes.map(route => route.id + ":plan"));
const routeVisualCopy = {
    ru: { budget: "Рассчитать поездку", budgetHint: "Перелёт и твои даты — в калькуляторе", flipOpen: "Изучить маршрут ↗", tips: "План и советы", flipBack: "← К обложке" },
    en: { budget: "Calculate my trip", budgetHint: "Add flights and your dates in the calculator", flipOpen: "Explore route ↗", tips: "Plan & tips", flipBack: "← Back to cover" },
    jp: { budget: "旅行費用を計算", budgetHint: "航空券と旅行日程は計算ツールで", flipOpen: "ルートを見る ↗", tips: "日程とヒント", flipBack: "← 表面に戻る" }
};
const routeCityNames = {
    tokyo: ["Токио", "Tokyo", "東京"], kyoto: ["Киото", "Kyoto", "京都"],
    osaka: ["Осака", "Osaka", "大阪"], nara: ["Нара", "Nara", "奈良"],
    kanazawa: ["Канадзава", "Kanazawa", "金沢"], hakone: ["Хаконе", "Hakone", "箱根"],
    hiroshima: ["Хиросима", "Hiroshima", "広島"], sapporo: ["Саппоро", "Sapporo", "札幌"],
    okinawa: ["Окинава", "Okinawa", "沖縄"], fukuoka: ["Фукуока", "Fukuoka", "福岡"]
};
function routeDuration(days) {
    if (getLang() === "jp") return days + "日間";
    if (getLang() === "en") return days + (days === 1 ? " day" : " days");
    const unit = { one: "день", few: "дня", many: "дней", other: "дня" }[new Intl.PluralRules("ru").select(days)];
    return days + " " + unit;
}
function openRouteBudget(routeId) {
    if (!getRouteById(routeId)) return;
    const select = document.getElementById("tripRouteSelect");
    const details = document.getElementById("tripBudgetDetails");
    if (!select || !details) return;
    select.value = routeId;
    details.open = true;
    saveTripBudgetDraft();
    updateTripBudgetSummary();
    document.getElementById("tripBudgetCalculator").scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    select.focus({ preventScroll: true });
}
function showRouteSide(card, showBack) {
    const id = card.dataset.routeCard;
    const front = card.querySelector(".route-side-front");
    const back = card.querySelector(".route-side-back");
    const trigger = card.querySelector("[data-route-details]");
    if (showBack) expandedRouteIds.add(id); else expandedRouteIds.delete(id);
    // Only the visible face participates in layout or keyboard navigation.
    front.hidden = showBack;
    back.hidden = !showBack;
    card.dataset.routeSide = showBack ? "back" : "front";
    card.setAttribute("aria-labelledby", "route-" + (showBack ? "back-title-" : "title-") + id);
    trigger.setAttribute("aria-expanded", String(showBack));
    const copy = routeVisualCopy[getLang()] || routeVisualCopy.ru;
    trigger.textContent = showBack ? copy.flipBack : copy.flipOpen;
    const visible = showBack ? back : front;
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        // A turn-in animation, not a shared fixed-height two-face stack.
        visible.getAnimations?.().forEach(animation => animation.cancel());
        visible.animate?.([
            { transform: "perspective(1000px) rotateY(" + (showBack ? "-75deg" : "75deg") + ")", opacity: .25 },
            { transform: "perspective(1000px) rotateY(0deg)", opacity: 1 }
        ], { duration: 280, easing: "cubic-bezier(.2,.65,.3,1)" });
    }
    (showBack ? card.querySelector("[data-route-return]") : trigger).focus({ preventScroll: true });
    card.scrollIntoView({ block: "nearest", behavior: "auto" });
}
function renderReadyRoutes() {
    travelMapExplorer?.render();
    const grid = document.getElementById("readyRoutesGrid");
    if (!grid) return;
    // Capture native disclosure state before language/filter/map rerenders.
    grid.querySelectorAll("[data-route-section]").forEach(function (details) {
        const key = details.dataset.routeSection;
        if (details.open) expandedRouteSections.add(key); else expandedRouteSections.delete(key);
    });
    const filteredRoutes = readyRoutes.filter(function (route) {
        return currentRouteFilter === "all" || route.category === currentRouteFilter;
    });
    const visualText = routeVisualCopy[getLang()] || routeVisualCopy.ru;
    const languageIndex = { ru: 0, en: 1, jp: 2 }[getLang()] ?? 0;
    if (!filteredRoutes.length) {
        grid.innerHTML = '<div class="route-empty-state"><h3>' + t("routeEmptyTitle") + '</h3><p>' + t("routeEmptyText") + '</p></div>';
        return;
    }
    grid.innerHTML = filteredRoutes.map(function (route) {
        const expanded = expandedRouteIds.has(route.id);
        const isMapActive = activeRouteId === route.id;
        const title = getLocalizedValue(route.title);
        const budget = getRouteBudgetPreview(getLocalizedValue(route.budget));
        const planHtml = getLocalizedValue(route.plan).map(function (item) {
            return '<li><span class="route-itinerary-day">' + item.day + '</span><p>' + item.text + '</p></li>';
        }).join("");
        const cityHtml = getRouteCities(route).map(function (city) {
            return '<li>' + (routeCityNames[city.id]?.[languageIndex] || city.name) + '</li>';
        }).join("");
        const adviceHtml = getLocalizedValue(route.advice).map(item => '<li>' + item + '</li>').join("");
        const placeHtml = getLocalizedValue(getRoutePlaceGuide(route.id) || route.highlights).map(item => '<li>' + item + '</li>').join("");
        return `
            <article class="ready-route-card route-visual-card${isMapActive ? " is-map-active" : ""}" data-route-card="${route.id}" data-route-side="${expanded ? "back" : "front"}" aria-labelledby="route-${expanded ? "back-title" : "title"}-${route.id}">
                <div class="route-card-side route-side-front" id="route-front-${route.id}"${expanded ? " hidden" : ""}>
                <div class="route-cover">
                    <div class="route-cover-media">
                    <img class="route-cover-image" src="assets/images/travel/${routeCovers[route.id]}" alt="" width="640" height="960" loading="lazy" decoding="async">
                    <div class="route-cover-top">
                        <span class="route-pill"><span aria-hidden="true">${route.icon}</span> ${getRouteCategoryLabel(route.category)}</span>
                        <span class="route-pill">${routeDuration(route.days)}</span>
                        ${isMapActive ? '<span class="route-pill route-selected-pill">' + t("routeMapActiveBadge") + '</span>' : ""}
                    </div>
                    </div>
                    <div class="route-cover-copy"><h3 id="route-title-${route.id}">${title}</h3></div>
                </div>
                <div class="route-card-content">
                    <p class="route-card-description">${getLocalizedValue(route.summary)}</p>
                    <ol class="route-city-trail" aria-label="${t("routeCitiesLabel")}">${cityHtml}</ol>
                    <div class="route-card-price">
                        <span>${t("routeCostLabel")}</span>
                        <strong>${budget.amount}</strong>
                        <small>${budget.note}</small>
                    </div>
                </div>
                </div>
                <div class="route-card-side route-side-back" id="route-details-${route.id}"${expanded ? "" : " hidden"}>
                    <div class="route-back-heading">
                        <button class="route-action" type="button" data-route-return="${route.id}" aria-controls="route-front-${route.id}">${visualText.flipBack}</button>
                        <h3 id="route-back-title-${route.id}">${title}</h3>
                    </div>
                    <div class="route-back-sections">
                        <p class="route-back-summary">${getLocalizedValue(route.summary)}</p>
                        <details class="route-itinerary" data-route-plan="${route.id}" data-route-section="${route.id}:plan"${expandedRouteSections.has(route.id + ":plan") ? " open" : ""}>
                            <summary>${t("routePlanLabel")}<span class="route-disclosure-icon" aria-hidden="true">+</span></summary>
                            <ol class="route-itinerary-list">${planHtml}</ol>
                        </details>
                        ${[
                            ["transport", t("routeTransportLabel"), "<p>" + getLocalizedValue(route.transport) + "</p>"],
                            ["places", t("routeHighlightsLabel"), "<ul>" + placeHtml + "</ul>"],
                            ["advice", t("routeAdviceLabel"), "<ul>" + adviceHtml + "</ul>"]
                        ].map(([key, label, content]) => '<details class="route-itinerary" data-route-section="' + route.id + ':' + key + '"' + (expandedRouteSections.has(route.id + ':' + key) ? ' open' : '') + '><summary>' + label + '<span class="route-disclosure-icon" aria-hidden="true">+</span></summary><div class="route-back-detail-copy">' + content + '</div></details>').join("")}
                    </div>
                </div>
                <div class="route-card-content route-card-footer">
                    <div class="route-card-actions">
                        <button class="route-action route-action-primary" type="button" data-route-details="${route.id}" aria-controls="route-details-${route.id}" aria-expanded="${expanded}">${expanded ? visualText.flipBack : visualText.flipOpen}</button>
                        <button class="route-action route-map-btn" type="button" data-route-map="${route.id}" aria-pressed="${isMapActive}">${t(isMapActive ? "routeClearMapBtn" : "routeMapBtn")}</button>
                        <button class="route-action route-action-quiet" type="button" data-route-tips="${route.id}" aria-controls="route-details-${route.id}">${visualText.tips}</button>
                        <button class="route-action route-action-quiet" type="button" data-route-budget="${route.id}" aria-describedby="route-budget-hint-${route.id}">${visualText.budget}</button>
                        <span class="route-budget-hint" id="route-budget-hint-${route.id}">${visualText.budgetHint}</span>
                    </div>
                </div>
            </article>`;
    }).join("");
    grid.querySelectorAll("[data-route-details]").forEach(function (button) {
        button.addEventListener("click", function () {
            const id = button.dataset.routeDetails;
            showRouteSide(button.closest("[data-route-card]"), !expandedRouteIds.has(id));
        });
    });
    grid.querySelectorAll("[data-route-return]").forEach(function (button) {
        button.addEventListener("click", function () { showRouteSide(button.closest("[data-route-card]"), false); });
    });
    grid.querySelectorAll("[data-route-tips]").forEach(function (button) {
        button.addEventListener("click", function () {
            const card = button.closest("[data-route-card]");
            const id = button.dataset.routeTips;
            ["plan", "advice"].forEach(function (section) {
                card.querySelector('[data-route-section="' + id + ':' + section + '"]').open = true;
                expandedRouteSections.add(id + ":" + section);
            });
            showRouteSide(card, true);
        });
    });
    grid.querySelectorAll("[data-route-card]").forEach(function (card) {
        card.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && card.dataset.routeSide === "back") {
                event.preventDefault(); event.stopPropagation(); showRouteSide(card, false);
            }
        });
    });
    grid.querySelectorAll("[data-route-map]").forEach(function (button) {
        button.addEventListener("click", function () {
            const id = button.dataset.routeMap;
            if (activeRouteId === id) clearActiveRouteMap(); else activateRouteOnMap(id);
        });
    });
    grid.querySelectorAll("[data-route-budget]").forEach(function (button) {
        button.addEventListener("click", function () { openRouteBudget(button.dataset.routeBudget); });
    });
}

function initRouteFilters() {
    const filterButtons = document.querySelectorAll(".route-filter-btn");

    filterButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.classList.contains("active")));
        button.addEventListener("click", function () {
            currentRouteFilter = button.getAttribute("data-route-filter") || "all";

            filterButtons.forEach(function (item) {
                item.classList.toggle("active", item === button);
                item.setAttribute("aria-pressed", String(item === button));
            });

            renderReadyRoutes();
        });
    });
}

function getTravelModeFromTarget(targetId) {
    if (targetId === "readyRoutes") {
        return "routes";
    }

    if (targetId === "buildTripSection") {
        return "build";
    }

    return "";
}

function updateMapControlsForMode(mode) {
    const mapToolbar = document.querySelector(".map-toolbar");
    const customPlacesList = document.getElementById("customPlacesList");

    if (mapToolbar) {
        mapToolbar.classList.toggle("hidden-content", mode === "routes");
    }

    if (customPlacesList) {
        customPlacesList.classList.toggle("hidden-content", mode === "routes");
    }

    if (mode === "routes") {
        setAddingMode(false);

        if (japanMap) {
            japanMap.closePopup();
        }
    }
}

function invalidateTravelMapSoon() {
    if (!japanMap) {
        return;
    }

    setTimeout(function () {
        japanMap.invalidateSize();

        if (activeRouteId) {
            renderActiveRouteOnMap(false);
        }
    }, 120);
}

function activateTravelMode(mode, options) {
    const settings = options || {};
    const targetId = mode === "routes" ? "readyRoutes" : "buildTripSection";
    const target = document.getElementById(targetId);
    const mapWrapper = document.getElementById("travelMapSection");
    const buildSection = document.getElementById("buildTripSection");
    const routesSection = document.getElementById("readyRoutes");
    const cards = document.querySelectorAll(".travel-mode-card");

    if (!target) {
        return;
    }

    currentTravelMode = mode;

    if (buildSection) {
        buildSection.classList.toggle("hidden-content", mode !== "build");
    }

    if (routesSection) {
        routesSection.classList.toggle("hidden-content", mode !== "routes");
    }

    if (mapWrapper) {
        mapWrapper.classList.remove("hidden-content");
        mapWrapper.dataset.travelMapMode = mode;
    }

    cards.forEach(function (item) {
        const itemMode = getTravelModeFromTarget(item.getAttribute("data-travel-target"));
        const isActive = itemMode === mode;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-expanded", String(isActive));
    });

    if (mode === "build") {
        clearActiveRouteMap();
    }

    if (mode === "routes") {
        clearCityPlaceMarkers();
    }

    updateMapControlsForMode(mode);
    invalidateTravelMapSoon();

    if (settings.scroll !== false) {
        (mode === "routes" && travelMapExplorer ? mapWrapper : target).scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function initTravelModeCards() {
    const cards = document.querySelectorAll(".travel-mode-card");

    cards.forEach(function (card) {
        card.addEventListener("click", function () {
            const mode = getTravelModeFromTarget(card.getAttribute("data-travel-target"));

            if (!mode) {
                return;
            }

            activateTravelMode(mode);
        });
    });
    function revealTravelAnchor() {
        if (location.hash === "#readyRoutes") activateTravelMode("routes", { scroll: false });
    }
    window.addEventListener("hashchange", revealTravelAnchor);
    revealTravelAnchor();
}

function getCityById(cityId) {
    return cities.find(function (city) {
        return city.id === cityId;
    });
}

function clearCityPlaceMarkers() {
    if (cityPlaceLayer) {
        cityPlaceLayer.clearLayers();
    }
}

function createCityPlacePopup(place) {
    const lang = getLang();

    return `
        <div class="map-popup">
            <h3>${place.name}</h3>

            <p>${place.description[lang]}</p>

            <div class="rating">${createRating(place.rating)}</div>

            <div class="place-tags">
                ${place.tags[lang].map(function (tag) {
        return `<span>${tag}</span>`;
    }).join("")}
            </div>
        </div>
    `;
}

function showCityPlaceMarkers(cityId) {
    if (!japanMap || !cityPlaceLayer) {
        return;
    }

    clearCityPlaceMarkers();

    const places = cityPlaces[cityId] || [];

    places.forEach(function (place, index) {
        if (!place.lat || !place.lng) {
            return;
        }

        const marker = L.circleMarker([place.lat, place.lng], {
            radius: 8,
            color: "#111827",
            fillColor: "#f59e0b",
            fillOpacity: 0.9,
            weight: 2,
            cityPlaceIndex: index
        });

        marker.bindPopup(createCityPlacePopup(place));
        marker.addTo(cityPlaceLayer);
    });
}

function renderCitySelect() {
    const citySelect = document.getElementById("citySelect");

    if (!citySelect) {
        return;
    }

    let html = `<option value="">${t("citySelectDefault")}</option>`;

    cities.forEach(function (city) {
        html += `<option value="${city.id}">${city.name}</option>`;
    });

    citySelect.innerHTML = html;
    citySelect.value = selectedCityId;
}

function renderCitiesGrid() {
    const citiesGrid = document.getElementById("citiesGrid");

    if (!citiesGrid) {
        return;
    }

    const lang = getLang();

    const filteredCities = cities.filter(function (city) {
        return currentSeason === "all" || city.seasons.includes(currentSeason);
    });

    let html = "";

    filteredCities.forEach(function (city) {
        const selectedClass = city.id === selectedCityId ? "selected" : "";

        const cityImageHtml = city.image
            ? `<div class="city-card-media"><img src="${city.image}" alt="${city.name}" loading="lazy" decoding="async"></div>`
            : "";

        html += `
            <div class="place-card city-card ${selectedClass}" data-travel-action="select-city" data-city-id="${city.id}" role="button" tabindex="0">
                ${cityImageHtml}
                <div class="city-card-body">
                    <div class="place-top">
                        <h3>${city.name}</h3>
                        ${createCrowdIndicator(city.crowd)}
                    </div>

                    <p>${city.description[lang]}</p>

                    <div class="rating">${createRating(city.rating)}</div>

                    <div class="place-tags">
                        ${city.tags[lang].map(function (tag) {
                return `<span>${tag}</span>`;
            }).join("")}
                    </div>

                    <button class="btn btn-primary" type="button">
                        ${t("openCityBtn")}
                    </button>
                </div>
            </div>
        `;
    });

    citiesGrid.innerHTML = html;
}

function renderCityPlaces() {
    const section = document.getElementById("cityPlacesSection");
    const title = document.getElementById("cityPlacesTitle");
    const text = document.getElementById("cityPlacesText");
    const grid = document.getElementById("cityPlacesGrid");

    if (!section || !title || !text || !grid) {
        return;
    }

    if (!selectedCityId) {
        section.classList.add("hidden-content");
        grid.innerHTML = "";
        return;
    }

    const city = getCityById(selectedCityId);
    const places = cityPlaces[selectedCityId] || [];
    const lang = getLang();

    section.classList.remove("hidden-content");

    title.textContent = city.name + " — " + t("cityPlacesTitle");
    text.textContent = city.description[lang];

    let html = "";

    if (places.length === 0) {
        html = `
            <div class="city-place-card">
                <h3>${city.name}</h3>
                <p>${city.description[lang]}</p>
                <div class="rating">${createRating(city.rating)}</div>
            </div>
        `;
    } else {
        places.forEach(function (place, index) {
            html += `
                <div class="city-place-card">
                    <h3>${place.name}</h3>

                    <p>${place.description[lang]}</p>

                    <div class="rating">${createRating(place.rating)}</div>

                    <div class="city-place-meta">
                        ${place.tags[lang].map(function (tag) {
                return `<span>${tag}</span>`;
            }).join("")}
                    </div>

                    <button class="btn btn-secondary" type="button" data-travel-action="focus-city-place" data-city-id="${selectedCityId}" data-place-index="${index}">
                        ${t("focusPlaceBtn")}
                    </button>
                </div>
            `;
        });
    }

    grid.innerHTML = html;
}

function selectCity(cityId) {
    if (currentTravelMode !== "build") {
        activateTravelMode("build", {
            scroll: false
        });
    }

    selectedCityId = cityId;

    const citySelect = document.getElementById("citySelect");

    if (citySelect) {
        citySelect.value = cityId;
    }

    renderCitiesGrid();
    renderCityPlaces();
    showCityPlaceMarkers(cityId);

    const section = document.getElementById("cityPlacesSection");

    if (section) {
        section.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    const city = getCityById(cityId);

    if (city && japanMap) {
        japanMap.setView([city.lat, city.lng], 11);

        if (mapMarkers[cityId]) {
            mapMarkers[cityId].openPopup();
        }
    }
}

const seasonButtons = document.querySelectorAll(".season-btn");

seasonButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        currentSeason = button.getAttribute("data-season");

        seasonButtons.forEach(function (btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderCitiesGrid();
    });
});

const citySelect = document.getElementById("citySelect");

if (citySelect) {
    citySelect.addEventListener("change", function () {
        const cityId = citySelect.value;

        if (!cityId) {
            selectedCityId = "";
            renderCitiesGrid();
            renderCityPlaces();
            clearCityPlaceMarkers();
            return;
        }

        selectCity(cityId);
    });
}

const backToCitiesBtn = document.getElementById("backToCitiesBtn");

if (backToCitiesBtn) {
    backToCitiesBtn.addEventListener("click", function () {
        selectedCityId = "";

        const citySelect = document.getElementById("citySelect");

        if (citySelect) {
            citySelect.value = "";
        }

        renderCitiesGrid();
        renderCityPlaces();
        clearCityPlaceMarkers();

        const citiesGrid = document.getElementById("citiesGrid");

        if (citiesGrid) {
            citiesGrid.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
}

function getStatusText(status) {
    if (status === "visited") {
        return t("mapVisited");
    }

    if (status === "want") {
        return t("mapWant");
    }

    if (status === "favorite") {
        return t("mapFavorite");
    }

    return t("mapNoStatus");
}

function normalizeCustomPlaceName(name) {
    const rawName = typeof name === "string" ? name.trim() : "";
    const defaultNames = [
        "自分の場所",
        "My place",
        "Моё место",
        "Мое место",
        "__custom_default__"
    ];

    if (!rawName || defaultNames.includes(rawName)) {
        return t("customPlaceDefaultName");
    }

    return rawName;
}

function getCustomPlaceDisplayName(place) {
    return normalizeCustomPlaceName(place && place.name);
}

function saveCustomPlaces() {
    try { localStorage.setItem("customJapanPlaces", JSON.stringify(customPlaces)); } catch { /* Keep in-memory places usable. */ }
}

function setAddingMode(isActive) {
    isAddingCustomMarker = isActive;

    const addMarkerBtn = document.getElementById("addMarkerBtn");
    const cancelAddMarkerBtn = document.getElementById("cancelAddMarkerBtn");

    if (addMarkerBtn) {
        addMarkerBtn.disabled = isActive;
    }

    if (cancelAddMarkerBtn) {
        if (isActive) {
            cancelAddMarkerBtn.classList.add("show");
        } else {
            cancelAddMarkerBtn.classList.remove("show");
        }
    }
}

function createPopupContent(city) {
    const lang = getLang();
    const status = savedPlaceStatuses[city.id] || "none";

    return `
        <div class="map-popup">
            <h3>${city.name}</h3>

            <p>${city.description[lang]}</p>

            <span class="map-status">${getStatusText(status)}</span>

            <div class="map-popup-buttons">
                <button type="button" data-travel-action="select-city" data-city-id="${city.id}">
                    ${t("showPlacesBtn")}
                </button>

                <button type="button" data-travel-action="set-city-status" data-city-id="${city.id}" data-status="visited">
                    ${t("mapBtnVisited")}
                </button>

                <button type="button" data-travel-action="set-city-status" data-city-id="${city.id}" data-status="want">
                    ${t("mapBtnWant")}
                </button>

                <button type="button" data-travel-action="set-city-status" data-city-id="${city.id}" data-status="favorite">
                    ${t("mapBtnFavorite")}
                </button>
            </div>
        </div>
    `;
}

function setPlaceStatus(cityId, status) {
    savedPlaceStatuses[cityId] = status;
    try { localStorage.setItem("japanPlaceStatuses", JSON.stringify(savedPlaceStatuses)); } catch { /* Server saving below is independent of local preferences. */ }
    const city = cities.find(function (item) {
        return item.id === cityId;
    });
    window.JapanStartAccount?.saveItem({
        itemType: "city",
        itemKey: cityId,
        title: String(city?.name || cityId).slice(0, 180),
        metadata: { status }
    });

    refreshMapPopups();

    if (mapMarkers[cityId]) {
        mapMarkers[cityId].openPopup();
    }
}

function refreshMapPopups() {
    cities.forEach(function (city) {
        if (mapMarkers[city.id]) {
            mapMarkers[city.id].bindPopup(createPopupContent(city));
        }
    });
}

function openCustomPlaceForm(lat, lng) {
    const popupContent = `
        <div class="map-popup">
            <h3>${t("addMarkerBtn")}</h3>

            <div class="map-form">
                <input id="customPlaceNameInput" type="text" placeholder="${t("customPlaceName")}">

                <textarea id="customPlaceNoteInput" placeholder="${t("customPlaceNote")}"></textarea>

                <select id="customPlaceStatusInput">
                    <option value="want">${t("mapWant")}</option>
                    <option value="visited">${t("mapVisited")}</option>
                    <option value="favorite">${t("mapFavorite")}</option>
                </select>

                <button type="button" data-travel-action="save-custom-place" data-lat="${lat}" data-lng="${lng}">
                    ${t("savePlaceBtn")}
                </button>
            </div>
        </div>
    `;

    L.popup()
        .setLatLng([lat, lng])
        .setContent(popupContent)
        .openOn(japanMap);
}

function saveCustomPlace(lat, lng) {
    const nameInput = document.getElementById("customPlaceNameInput");
    const noteInput = document.getElementById("customPlaceNoteInput");
    const statusInput = document.getElementById("customPlaceStatusInput");

    const place = {
        id: "custom_" + Date.now(),
        name: nameInput.value.trim() || "__custom_default__",
        note: noteInput.value.trim(),
        status: statusInput.value,
        lat: lat,
        lng: lng
    };

    customPlaces.push(place);
    saveCustomPlaces();
    window.JapanStartAccount?.saveItem({
        itemType: "place",
        itemKey: place.id,
        title: String(getCustomPlaceDisplayName(place)).slice(0, 180),
        metadata: { note: place.note, status: place.status, lat: place.lat, lng: place.lng }
    });

    addCustomMarker(place);
    renderCustomPlacesList();

    setAddingMode(false);

    if (japanMap) {
        japanMap.closePopup();
    }
}

function createCustomPopupContent(place) {
    const safeName = travelEscapeHtml(getCustomPlaceDisplayName(place));
    const safeNote = travelEscapeHtml(place.note || "");
    const safeId = travelEscapeHtml(place.id);
    return `
        <div class="map-popup">
            <h3>${safeName}</h3>

            <p>${safeNote}</p>

            <span class="map-status">${getStatusText(place.status)}</span>

            <div class="map-popup-buttons">
                <button type="button" data-travel-action="set-custom-status" data-place-id="${safeId}" data-status="visited">
                    ${t("mapBtnVisited")}
                </button>

                <button type="button" data-travel-action="set-custom-status" data-place-id="${safeId}" data-status="want">
                    ${t("mapBtnWant")}
                </button>

                <button type="button" data-travel-action="set-custom-status" data-place-id="${safeId}" data-status="favorite">
                    ${t("mapBtnFavorite")}
                </button>

                <button class="delete-marker-btn" type="button" data-travel-action="delete-custom-place" data-place-id="${safeId}">
                    ${t("deletePlaceBtn")}
                </button>
            </div>
        </div>
    `;
}

function addCustomMarker(place) {
    if (!japanMap) {
        return;
    }

    const marker = L.marker([place.lat, place.lng]).addTo(japanMap);

    marker.bindPopup(createCustomPopupContent(place));
    customMarkers[place.id] = marker;
}

function setCustomPlaceStatus(placeId, status) {
    const place = customPlaces.find(function (item) {
        return item.id === placeId;
    });

    if (!place) {
        return;
    }

    place.status = status;
    saveCustomPlaces();
    window.JapanStartAccount?.saveItem({
        itemType: "place",
        itemKey: place.id,
        title: String(getCustomPlaceDisplayName(place)).slice(0, 180),
        metadata: { note: place.note, status: place.status, lat: place.lat, lng: place.lng }
    });

    refreshCustomMarkers();
    renderCustomPlacesList();

    if (customMarkers[placeId]) {
        customMarkers[placeId].openPopup();
    }
}

function deleteCustomPlace(placeId) {
    const placeIndex = customPlaces.findIndex(function (item) {
        return item.id === placeId;
    });

    if (placeIndex === -1) {
        return;
    }

    window.JapanStartAccount?.removeItem("place", placeId);

    if (customMarkers[placeId]) {
        customMarkers[placeId].remove();
        delete customMarkers[placeId];
    }

    customPlaces.splice(placeIndex, 1);
    saveCustomPlaces();
    renderCustomPlacesList();

    if (japanMap) {
        japanMap.closePopup();
    }
}

function refreshCustomMarkers() {
    customPlaces.forEach(function (place) {
        if (customMarkers[place.id]) {
            customMarkers[place.id].bindPopup(createCustomPopupContent(place));
        }
    });
}

function renderCustomPlacesList() {
    const list = document.getElementById("customPlacesList");

    if (!list) {
        return;
    }

    if (customPlaces.length === 0) {
        list.innerHTML = "";
        return;
    }

    let html = `<h3>${t("customPlacesTitle")}</h3>`;

    customPlaces.forEach(function (place) {
        const safeName = travelEscapeHtml(getCustomPlaceDisplayName(place));
        const safeNote = travelEscapeHtml(place.note || "");
        const safeId = travelEscapeHtml(place.id);
        html += `
            <div class="custom-place-item">
                <div class="custom-place-info">
                    <h4>${safeName}</h4>
                    <p>${getStatusText(place.status)}${safeNote ? " — " + safeNote : ""}</p>
                </div>

                <div class="custom-place-actions">
                    <button type="button" data-travel-action="focus-custom-place" data-place-id="${safeId}">
                        ${t("focusPlaceBtn")}
                    </button>

                    <button type="button" data-travel-action="set-custom-status" data-place-id="${safeId}" data-status="visited">✅</button>
                    <button type="button" data-travel-action="set-custom-status" data-place-id="${safeId}" data-status="want">⭐</button>
                    <button type="button" data-travel-action="set-custom-status" data-place-id="${safeId}" data-status="favorite">❤️</button>

                    <button type="button" data-travel-action="delete-custom-place" data-place-id="${safeId}">
                        ${t("deletePlaceBtn")}
                    </button>
                </div>
            </div>
        `;
    });

    list.innerHTML = html;
}

function focusCustomPlace(placeId) {
    const place = customPlaces.find(function (item) {
        return item.id === placeId;
    });

    if (!place || !japanMap) {
        return;
    }

    const mapSection = document.querySelector(".map-section");

    if (mapSection) {
        mapSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    setTimeout(function () {
        japanMap.invalidateSize();
        japanMap.setView([place.lat, place.lng], 14);

        if (customMarkers[placeId]) {
            customMarkers[placeId].openPopup();
        }
    }, 500);
}

function focusCityPlace(cityId, placeIndex) {
    const places = cityPlaces[cityId] || [];
    const place = places[placeIndex];

    if (!place || !place.lat || !place.lng || !japanMap) {
        return;
    }

    const mapSection = document.querySelector(".map-section");

    if (mapSection) {
        mapSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    showCityPlaceMarkers(cityId);

    setTimeout(function () {
        japanMap.invalidateSize();
        japanMap.setView([place.lat, place.lng], 15);

        cityPlaceLayer.eachLayer(function (layer) {
            if (layer.options.cityPlaceIndex === placeIndex) {
                layer.openPopup();
            }
        });
    }, 500);
}

function initJapanMap() {
    const mapElement = document.getElementById("japanMap");

    if (!mapElement) {
        return;
    }

    if (typeof L === "undefined") {
        console.log("Leaflet не загрузился. Проверь интернет или ссылку leaflet.js");
        return;
    }

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    japanMap = L.map("japanMap", { attributionControl: false, minZoom: 4, maxZoom: 15, zoomSnap: .25, zoomControl: false, scrollWheelZoom: false,
        maxBounds: [[20,117],[50,154]], maxBoundsViscosity: .8, zoomAnimation: !reduceMotion, fadeAnimation: !reduceMotion }).setView([37.5, 137.5], 5);
    L.control.zoom({ position: "bottomright" }).addTo(japanMap);
    // CSS-backed markers avoid external PNG dependencies and keep saved places.
    L.Marker.prototype.options.icon = L.divIcon({ className: "tm-point", html: '<span></span>', iconSize: [30,30], iconAnchor: [15,15] });

    routeMapLayer = L.layerGroup().addTo(japanMap);
    cityPlaceLayer = L.layerGroup().addTo(japanMap);


    cities.forEach(function (city) {
        const marker = L.marker([city.lat, city.lng], { title: city.name, alt: city.name }).addTo(japanMap);

        marker.bindPopup(createPopupContent(city));
        mapMarkers[city.id] = marker;
    });

    customPlaces.forEach(function (place) {
        addCustomMarker(place);
    });

    japanMap.on("click", function (event) {
        if (!isAddingCustomMarker) {
            return;
        }

        openCustomPlaceForm(event.latlng.lat, event.latlng.lng);
    });

    isMapReady = true;

    travelMapExplorer = window.JSGTravelMap.attach(japanMap, {
        getState: () => ({ routes: readyRoutes, cities, activeRouteId, filter: currentRouteFilter, language: getLang() }),
        markers: mapMarkers,
        chooseRoute: activateRouteOnMap,
        clearRoute: clearActiveRouteMap,
        chooseFilter: filter => {
            currentRouteFilter = filter;
            document.querySelectorAll(".route-filter-btn").forEach(button => {
                button.classList.toggle("active", button.dataset.routeFilter === filter);
                button.setAttribute("aria-pressed", String(button.dataset.routeFilter === filter));
            });
            renderReadyRoutes();
        },
        showCity: selectCity,
        getPlaces: cityId => cityPlaces[cityId] || [],
        showBudget: openRouteBudget,
        showRouteDetails: routeId => {
            const route = getRouteById(routeId);
            if (!route) return;
            // A filter may exclude the selected route; make its detail card available.
            currentRouteFilter = "all";
            document.querySelectorAll(".route-filter-btn").forEach(button => {
                button.classList.toggle("active", button.dataset.routeFilter === "all");
                button.setAttribute("aria-pressed", String(button.dataset.routeFilter === "all"));
            });
            renderReadyRoutes();
            const card = document.querySelector(`[data-route-card="${route.id}"]`);
            if (card) { showRouteSide(card, true); card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }
        }
    });

    refreshMapPopups();
    refreshCustomMarkers();
    renderCustomPlacesList();
    renderActiveRouteOnMap(false);
}

const addMarkerBtn = document.getElementById("addMarkerBtn");
const cancelAddMarkerBtn = document.getElementById("cancelAddMarkerBtn");
const clearRouteMapBtn = document.getElementById("clearRouteMapBtn");

if (addMarkerBtn) {
    addMarkerBtn.addEventListener("click", function () {
        setAddingMode(true);
    });
}

if (cancelAddMarkerBtn) {
    cancelAddMarkerBtn.addEventListener("click", function () {
        setAddingMode(false);

        if (japanMap) {
            japanMap.closePopup();
        }
    });
}

if (clearRouteMapBtn) {
    clearRouteMapBtn.addEventListener("click", clearActiveRouteMap);
}

function travelEscapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character];
    });
}

function handleTravelAction(trigger) {
    const action = trigger.dataset.travelAction;
    if (action === "select-city") {
        selectCity(trigger.dataset.cityId);
    } else if (action === "focus-city-place") {
        focusCityPlace(trigger.dataset.cityId, Number(trigger.dataset.placeIndex));
    } else if (action === "set-city-status") {
        setPlaceStatus(trigger.dataset.cityId, trigger.dataset.status);
    } else if (action === "save-custom-place") {
        saveCustomPlace(Number(trigger.dataset.lat), Number(trigger.dataset.lng));
    } else if (action === "focus-custom-place") {
        focusCustomPlace(trigger.dataset.placeId);
    } else if (action === "set-custom-status") {
        setCustomPlaceStatus(trigger.dataset.placeId, trigger.dataset.status);
    } else if (action === "delete-custom-place") {
        deleteCustomPlace(trigger.dataset.placeId);
    }
}

document.addEventListener("click", function (event) {
    const source = event.target instanceof Element ? event.target : event.target.parentElement;
    const trigger = source?.closest("[data-travel-action]");
    if (!trigger) return;
    handleTravelAction(trigger);
});

document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    const source = event.target instanceof Element ? event.target : event.target.parentElement;
    const trigger = source?.closest('[data-travel-action][role="button"]');
    if (!trigger) return;
    event.preventDefault();
    handleTravelAction(trigger);
});

window.addEventListener("languageChanged", function () {
    renderReadyRoutes();
    renderTripBudgetOptions();
    updateTripBudgetSummary();
    renderCitySelect();
    renderCitiesGrid();
    renderCityPlaces();

    if (selectedCityId) {
        showCityPlaceMarkers(selectedCityId);
    }

    updateActiveRoutePanel();
    updateMapControlsForMode(currentTravelMode);

    if (isMapReady) {
        refreshMapPopups();
        refreshCustomMarkers();
        renderCustomPlacesList();
        renderActiveRouteOnMap(false);
    }
});

window.setPlaceStatus = setPlaceStatus;
window.saveCustomPlace = saveCustomPlace;
window.setCustomPlaceStatus = setCustomPlaceStatus;
window.deleteCustomPlace = deleteCustomPlace;
window.focusCustomPlace = focusCustomPlace;
window.focusCityPlace = focusCityPlace;
window.selectCity = selectCity;
window.activateRouteOnMap = activateRouteOnMap;
window.clearActiveRouteMap = clearActiveRouteMap;

initTravelModeCards();
initRouteFilters();
renderReadyRoutes();
initTripBudgetCalculator();
renderCitySelect();
renderCitiesGrid();
renderCityPlaces();
initJapanMap();

// A recommendation opens the actual catalogue itinerary, not the generic list.
const recommendedRoute = getRouteById(new URLSearchParams(location.search).get("route"));
if (recommendedRoute) {
    currentRouteFilter = "all";
    expandedRouteIds.add(recommendedRoute.id);
    activateTravelMode("routes", { scroll: false });
    activateRouteOnMap(recommendedRoute.id);
    renderReadyRoutes();
    const card = document.querySelector(`[data-route-card="${recommendedRoute.id}"]`);
    (travelMapExplorer ? document.getElementById("travelMapSection") : card)?.scrollIntoView({ block: "start", behavior: "auto" });
}
