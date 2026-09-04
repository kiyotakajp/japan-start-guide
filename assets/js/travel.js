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

const expandedRouteIds = new Set();

const mapMarkers = {};
const customMarkers = {};

const savedPlaceStatuses = JSON.parse(localStorage.getItem("japanPlaceStatuses")) || {};
const customPlaces = JSON.parse(localStorage.getItem("customJapanPlaces")) || [];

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



const tripFlightOrigins = {
    russia: {
        label: { ru: "Россия", en: "Russia", jp: "ロシア" },
        cities: {
            moscow: { label: { ru: "Москва", en: "Moscow", jp: "モスクワ" }, base: [90000, 165000] },
            spb: { label: { ru: "Санкт-Петербург", en: "Saint Petersburg", jp: "サンクトペテルブルク" }, base: [105000, 185000] },
            vladivostok: { label: { ru: "Владивосток", en: "Vladivostok", jp: "ウラジオストク" }, base: [55000, 115000] },
            novosibirsk: { label: { ru: "Новосибирск", en: "Novosibirsk", jp: "ノヴォシビルスク" }, base: [95000, 175000] },
            ekaterinburg: { label: { ru: "Екатеринбург", en: "Yekaterinburg", jp: "エカテリンブルク" }, base: [98000, 180000] },
            kazan: { label: { ru: "Казань", en: "Kazan", jp: "カザン" }, base: [105000, 190000] },
            irkutsk: { label: { ru: "Иркутск", en: "Irkutsk", jp: "イルクーツク" }, base: [75000, 145000] },
            khabarovsk: { label: { ru: "Хабаровск", en: "Khabarovsk", jp: "ハバロフスク" }, base: [60000, 120000] },
            yuzhnosakhalinsk: { label: { ru: "Южно-Сахалинск", en: "Yuzhno-Sakhalinsk", jp: "ユジノサハリンスク" }, base: [50000, 105000] },
            sochi: { label: { ru: "Сочи", en: "Sochi", jp: "ソチ" }, base: [110000, 205000] }
        }
    },
    kazakhstan: {
        label: { ru: "Казахстан", en: "Kazakhstan", jp: "カザフスタン" },
        cities: {
            almaty: { label: { ru: "Алматы", en: "Almaty", jp: "アルマトイ" }, base: [70000, 135000] },
            astana: { label: { ru: "Астана", en: "Astana", jp: "アスタナ" }, base: [80000, 150000] },
            shymkent: { label: { ru: "Шымкент", en: "Shymkent", jp: "シムケント" }, base: [82000, 155000] },
            aktau: { label: { ru: "Актау", en: "Aktau", jp: "アクタウ" }, base: [95000, 180000] }
        }
    },
    korea: {
        label: { ru: "Южная Корея", en: "South Korea", jp: "韓国" },
        cities: {
            seoul: { label: { ru: "Сеул", en: "Seoul", jp: "ソウル" }, base: [25000, 65000] },
            busan: { label: { ru: "Пусан", en: "Busan", jp: "釜山" }, base: [22000, 60000] },
            jeju: { label: { ru: "Чеджу", en: "Jeju", jp: "済州" }, base: [30000, 75000] }
        }
    },
    china: {
        label: { ru: "Китай / Гонконг", en: "China / Hong Kong", jp: "中国 / 香港" },
        cities: {
            beijing: { label: { ru: "Пекин", en: "Beijing", jp: "北京" }, base: [42000, 95000] },
            shanghai: { label: { ru: "Шанхай", en: "Shanghai", jp: "上海" }, base: [38000, 90000] },
            guangzhou: { label: { ru: "Гуанчжоу", en: "Guangzhou", jp: "広州" }, base: [45000, 98000] },
            shenzhen: { label: { ru: "Шэньчжэнь", en: "Shenzhen", jp: "深圳" }, base: [45000, 100000] },
            hongkong: { label: { ru: "Гонконг", en: "Hong Kong", jp: "香港" }, base: [42000, 95000] }
        }
    },
    taiwan: {
        label: { ru: "Тайвань", en: "Taiwan", jp: "台湾" },
        cities: {
            taipei: { label: { ru: "Тайбэй", en: "Taipei", jp: "台北" }, base: [32000, 82000] },
            kaohsiung: { label: { ru: "Гаосюн", en: "Kaohsiung", jp: "高雄" }, base: [38000, 90000] }
        }
    },
    thailand: {
        label: { ru: "Таиланд", en: "Thailand", jp: "タイ" },
        cities: {
            bangkok: { label: { ru: "Бангкок", en: "Bangkok", jp: "バンコク" }, base: [45000, 95000] },
            phuket: { label: { ru: "Пхукет", en: "Phuket", jp: "プーケット" }, base: [55000, 115000] },
            chiangmai: { label: { ru: "Чиангмай", en: "Chiang Mai", jp: "チェンマイ" }, base: [60000, 120000] }
        }
    },
    southeastAsia: {
        label: { ru: "Юго-Восточная Азия", en: "Southeast Asia", jp: "東南アジア" },
        cities: {
            singapore: { label: { ru: "Сингапур", en: "Singapore", jp: "シンガポール" }, base: [48000, 105000] },
            kualalumpur: { label: { ru: "Куала-Лумпур", en: "Kuala Lumpur", jp: "クアラルンプール" }, base: [52000, 110000] },
            hanoi: { label: { ru: "Ханой", en: "Hanoi", jp: "ハノイ" }, base: [50000, 110000] },
            hochiminh: { label: { ru: "Хошимин", en: "Ho Chi Minh City", jp: "ホーチミン" }, base: [50000, 110000] },
            manila: { label: { ru: "Манила", en: "Manila", jp: "マニラ" }, base: [38000, 90000] },
            jakarta: { label: { ru: "Джакарта", en: "Jakarta", jp: "ジャカルタ" }, base: [60000, 125000] }
        }
    },
    europe: {
        label: { ru: "Европа", en: "Europe", jp: "ヨーロッパ" },
        cities: {
            frankfurt: { label: { ru: "Франкфурт", en: "Frankfurt", jp: "フランクフルト" }, base: [120000, 230000] },
            paris: { label: { ru: "Париж", en: "Paris", jp: "パリ" }, base: [125000, 240000] },
            london: { label: { ru: "Лондон", en: "London", jp: "ロンドン" }, base: [130000, 250000] },
            amsterdam: { label: { ru: "Амстердам", en: "Amsterdam", jp: "アムステルダム" }, base: [125000, 240000] },
            rome: { label: { ru: "Рим", en: "Rome", jp: "ローマ" }, base: [125000, 235000] },
            madrid: { label: { ru: "Мадрид", en: "Madrid", jp: "マドリード" }, base: [130000, 250000] },
            vienna: { label: { ru: "Вена", en: "Vienna", jp: "ウィーン" }, base: [120000, 230000] },
            warsaw: { label: { ru: "Варшава", en: "Warsaw", jp: "ワルシャワ" }, base: [115000, 225000] },
            prague: { label: { ru: "Прага", en: "Prague", jp: "プラハ" }, base: [120000, 230000] }
        }
    },
    hubs: {
        label: { ru: "Турция / Ближний Восток", en: "Turkey / Middle East", jp: "トルコ / 中東" },
        cities: {
            istanbul: { label: { ru: "Стамбул", en: "Istanbul", jp: "イスタンブール" }, base: [85000, 165000] },
            dubai: { label: { ru: "Дубай", en: "Dubai", jp: "ドバイ" }, base: [70000, 150000] },
            doha: { label: { ru: "Доха", en: "Doha", jp: "ドーハ" }, base: [75000, 155000] },
            abudhabi: { label: { ru: "Абу-Даби", en: "Abu Dhabi", jp: "アブダビ" }, base: [75000, 155000] }
        }
    },
    usa: {
        label: { ru: "США", en: "USA", jp: "アメリカ" },
        cities: {
            losangeles: { label: { ru: "Лос-Анджелес", en: "Los Angeles", jp: "ロサンゼルス" }, base: [80000, 170000] },
            sanfrancisco: { label: { ru: "Сан-Франциско", en: "San Francisco", jp: "サンフランシスコ" }, base: [85000, 175000] },
            seattle: { label: { ru: "Сиэтл", en: "Seattle", jp: "シアトル" }, base: [85000, 180000] },
            newyork: { label: { ru: "Нью-Йорк", en: "New York", jp: "ニューヨーク" }, base: [115000, 220000] },
            chicago: { label: { ru: "Чикаго", en: "Chicago", jp: "シカゴ" }, base: [110000, 215000] },
            honolulu: { label: { ru: "Гонолулу", en: "Honolulu", jp: "ホノルル" }, base: [70000, 145000] }
        }
    },
    canada: {
        label: { ru: "Канада", en: "Canada", jp: "カナダ" },
        cities: {
            vancouver: { label: { ru: "Ванкувер", en: "Vancouver", jp: "バンクーバー" }, base: [90000, 180000] },
            toronto: { label: { ru: "Торонто", en: "Toronto", jp: "トロント" }, base: [115000, 225000] }
        }
    },
    australia: {
        label: { ru: "Австралия", en: "Australia", jp: "オーストラリア" },
        cities: {
            sydney: { label: { ru: "Сидней", en: "Sydney", jp: "シドニー" }, base: [85000, 180000] },
            melbourne: { label: { ru: "Мельбурн", en: "Melbourne", jp: "メルボルン" }, base: [90000, 190000] },
            brisbane: { label: { ru: "Брисбен", en: "Brisbane", jp: "ブリスベン" }, base: [95000, 195000] }
        }
    }
};

const tripArrivalCities = {
    tokyo: { label: { ru: "Tokyo / Narita / Haneda", en: "Tokyo / Narita / Haneda", jp: "Tokyo / 成田 / 羽田" }, multiplier: 1 },
    osaka: { label: { ru: "Osaka / Kansai Airport", en: "Osaka / Kansai Airport", jp: "Osaka / 関西空港" }, multiplier: 1.06 },
    nagoya: { label: { ru: "Nagoya / Chubu Centrair", en: "Nagoya / Chubu Centrair", jp: "Nagoya / 中部国際空港" }, multiplier: 1.04 },
    sapporo: { label: { ru: "Sapporo / New Chitose", en: "Sapporo / New Chitose", jp: "Sapporo / 新千歳" }, multiplier: 1.16 },
    fukuoka: { label: { ru: "Fukuoka", en: "Fukuoka", jp: "Fukuoka" }, multiplier: 1.10 },
    okinawa: { label: { ru: "Okinawa / Naha", en: "Okinawa / Naha", jp: "Okinawa / 那覇" }, multiplier: 1.20 },
    hiroshima: { label: { ru: "Hiroshima", en: "Hiroshima", jp: "Hiroshima" }, multiplier: 1.12 },
    sendai: { label: { ru: "Sendai", en: "Sendai", jp: "Sendai" }, multiplier: 1.12 },
    kagoshima: { label: { ru: "Kagoshima", en: "Kagoshima", jp: "Kagoshima" }, multiplier: 1.18 },
    kumamoto: { label: { ru: "Kumamoto", en: "Kumamoto", jp: "Kumamoto" }, multiplier: 1.16 },
    matsuyama: { label: { ru: "Matsuyama", en: "Matsuyama", jp: "Matsuyama" }, multiplier: 1.15 },
    ishigaki: { label: { ru: "Ishigaki / Yaeyama", en: "Ishigaki / Yaeyama", jp: "Ishigaki / 八重山" }, multiplier: 1.35 }
};

const tripBudgetProfiles = {
    economy: {
        stayMultiplier: 0.88,
        food: [2800, 4200],
        activities: [1200, 2600],
        extras: [450, 750]
    },
    standard: {
        stayMultiplier: 1,
        food: [4200, 6500],
        activities: [2200, 4200],
        extras: [650, 950]
    },
    comfort: {
        stayMultiplier: 1.28,
        food: [6500, 10000],
        activities: [4000, 7500],
        extras: [900, 1300]
    }
};

const tripAccommodationProfiles = {
    hostel: {
        stay: [4500, 8500],
        multiplier: 0.72
    },
    business: {
        stay: [8500, 16000],
        multiplier: 1
    },
    comfort: {
        stay: [16000, 30000],
        multiplier: 1.28
    },
    free: {
        stay: [0, 0],
        multiplier: 0.9
    }
};

const tripTransportProfiles = {
    onecity: {
        perDay: [900, 1800],
        fixed: [0, 3000],
        routeMultiplier: 0.82
    },
    regional: {
        perDay: [1600, 3400],
        fixed: [7000, 18000],
        routeMultiplier: 1
    },
    wide: {
        perDay: [2600, 5200],
        fixed: [25000, 65000],
        routeMultiplier: 1.28
    }
};

const tripArrivalCostMultipliers = {
    tokyo: 1.08,
    osaka: 1,
    nagoya: 0.98,
    sapporo: 1.05,
    fukuoka: 0.96,
    okinawa: 1.12,
    hiroshima: 0.98,
    sendai: 1.02,
    kagoshima: 0.97,
    kumamoto: 0.96,
    matsuyama: 0.96,
    ishigaki: 1.18
};

const readyRoutes = [
    {
        id: "first-time-7",
        category: "classic",
        icon: "⭐",
        days: 7,
        cityIds: ["tokyo", "kyoto", "osaka"],
        title: {
            ru: "Лёгкий старт в Японии — 7 дней",
            en: "Easy Japan Start — 7 days",
            jp: "はじめての日本を楽しむ旅 — 7日間"
        },
        summary: {
            ru: "Самый понятный маршрут для новичка: современный Tokyo, культурный Kyoto и вкусная Osaka без лишней спешки.",
            en: "The easiest route for a first-timer: modern Tokyo, cultural Kyoto, and food-focused Osaka without overloading the trip.",
            jp: "初めての人に分かりやすい定番ルート。現代的なTokyo、文化のKyoto、食のOsakaを無理なく回ります。"
        },
        tags: {
            ru: ["Классика", "Без перегруза", "Главные города"],
            en: ["Classic", "Not rushed", "Main cities"],
            jp: ["定番", "無理しない", "主要都市"]
        },
        highlights: {
            ru: ["Shibuya, Shinjuku, Asakusa и Akihabara", "Fushimi Inari, Gion и Arashiyama", "Dotonbori, Namba и Osaka Castle"],
            en: ["Shibuya, Shinjuku, Asakusa, and Akihabara", "Fushimi Inari, Gion, and Arashiyama", "Dotonbori, Namba, and Osaka Castle"],
            jp: ["Shibuya、Shinjuku、Asakusa、Akihabara", "Fushimi Inari、Gion、Arashiyama", "Dotonbori、Namba、Osaka Castle"]
        },
        plan: {
            ru: [
                { day: "День 1–3", text: "Tokyo — Shibuya, Shinjuku, Asakusa, Akihabara, Harajuku." },
                { day: "День 4–5", text: "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion, Arashiyama." },
                { day: "День 6–7", text: "Osaka — Dotonbori, Namba, Shinsekai, Osaka Castle." }
            ],
            en: [
                { day: "Day 1–3", text: "Tokyo — Shibuya, Shinjuku, Asakusa, Akihabara, Harajuku." },
                { day: "Day 4–5", text: "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion, Arashiyama." },
                { day: "Day 6–7", text: "Osaka — Dotonbori, Namba, Shinsekai, Osaka Castle." }
            ],
            jp: [
                { day: "1〜3日目", text: "Tokyo — Shibuya、Shinjuku、Asakusa、Akihabara、Harajuku。" },
                { day: "4〜5日目", text: "Kyoto — Fushimi Inari、Kiyomizu-dera、Gion、Arashiyama。" },
                { day: "6〜7日目", text: "Osaka — Dotonbori、Namba、Shinsekai、Osaka Castle。" }
            ]
        },
        tip: {
            ru: "Не ставь слишком много мест в один день. Для первой поездки лучше оставить время на прогулки и случайные открытия.",
            en: "Do not pack too many places into one day. For a first trip, leave time for walking and unexpected discoveries.",
            jp: "1日に予定を詰め込みすぎないのがおすすめです。初めてなら、散歩や偶然見つける時間も大事です。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥90,000–160,000 на человека. В эту сумму обычно входят жильё, еда, городской транспорт, входные билеты и базовые покупки.",
            en: "Rough cost without flights: ¥90,000–160,000 per person. This usually covers accommodation, food, local transport, entry fees, and basic purchases.",
            jp: "航空券を除いた目安：1人あたり¥90,000〜160,000。宿泊、食事、市内交通、入場料、基本的な買い物を想定しています。"
        },
        transport: {
            ru: "Удобнее прилететь в Tokyo, затем поехать в Kyoto на Tokaido Shinkansen. После Kyoto до Osaka легко добраться обычным поездом JR, Hankyu или Keihan. Если нужно дешевле, Tokyo → Kyoto/Osaka можно заменить ночным автобусом. Так маршрут идёт от современного Tokyo к храмам Kyoto и заканчивается вечерней Osaka.",
            en: "A simple way is to arrive in Tokyo, then take the Tokaido Shinkansen to Kyoto. From Kyoto, Osaka is easy to reach by regular JR, Hankyu, or Keihan trains. For a cheaper option, Tokyo → Kyoto/Osaka can be done by overnight bus. The route moves from modern Tokyo to Kyoto temples and finishes with Osaka evenings.",
            jp: "Tokyoに到着して、Tokaido ShinkansenでKyotoへ移動するのが分かりやすいです。KyotoからOsakaへはJR、Hankyu、Keihanなどの普通電車で行けます。安くしたい場合はTokyo→Kyoto/Osakaを夜行バスにする方法もあります。現代的なTokyoからKyotoのお寺へ進み、最後は夜のOsakaで締める流れです。"
        },
        advice: {
            ru: ["Не ставь больше 3–4 крупных мест в день.", "Kyoto лучше начинать рано утром, особенно Fushimi Inari и Kiyomizu-dera.", "Osaka оставь на вечер: Dotonbori и Namba лучше чувствуются ночью."],
            en: ["Do not plan more than 3–4 major spots in one day.", "Start Kyoto early, especially Fushimi Inari and Kiyomizu-dera.", "Keep Osaka for the evening: Dotonbori and Namba feel better at night."],
            jp: ["1日に大きな場所を3〜4か所以上入れすぎない。", "京都は朝早く始めるのがおすすめ。特に伏見稲荷と清水寺。", "大阪は夜に残すと良いです。道頓堀と難波は夜の雰囲気が強いです。"]
        }
    },
    {
        id: "golden-10",
        category: "classic",
        icon: "🗾",
        days: 10,
        cityIds: ["tokyo", "hakone", "kyoto", "nara", "osaka"],
        title: {
            ru: "Большое первое путешествие — 10 дней",
            en: "The Big First Japan Trip — 10 days",
            jp: "初めての日本をしっかり巡る旅 — 10日間"
        },
        summary: {
            ru: "Расширенная классика: Tokyo, вид на Fuji или онсэн, Kyoto, Nara и Osaka. Хорошо, если хочется увидеть больше, но без сложной логистики.",
            en: "An expanded classic route: Tokyo, a Fuji or onsen stop, Kyoto, Nara, and Osaka. Good if you want more variety without complex logistics.",
            jp: "Tokyo、Fuji・温泉エリア、Kyoto、Nara、Osakaを回る少し長めの定番ルートです。移動を複雑にしすぎず、いろいろ見たい人向けです。"
        },
        tags: {
            ru: ["Tokyo → Kyoto → Osaka", "Fuji", "Nara"],
            en: ["Tokyo → Kyoto → Osaka", "Fuji", "Nara"],
            jp: ["Tokyo → Kyoto → Osaka", "Fuji", "Nara"]
        },
        highlights: {
            ru: ["3 дня на Tokyo", "1 день Hakone или Fuji area", "Kyoto + Nara + Osaka"],
            en: ["3 days in Tokyo", "1 day in Hakone or Fuji area", "Kyoto + Nara + Osaka"],
            jp: ["Tokyoで3日", "HakoneまたはFujiエリアで1日", "Kyoto + Nara + Osaka"]
        },
        plan: {
            ru: [
                { day: "День 1–3", text: "Tokyo — главные районы, шопинг, аниме, ночной город." },
                { day: "День 4", text: "Hakone или Fuji area — онсэн, озеро, виды на Fuji в хорошую погоду." },
                { day: "День 5–7", text: "Kyoto — храмы, старые улицы, Arashiyama, Gion." },
                { day: "День 8", text: "Nara — Todai-ji, парк с оленями, спокойная прогулка." },
                { day: "День 9–10", text: "Osaka — Dotonbori, Namba, еда, вечерний город." }
            ],
            en: [
                { day: "Day 1–3", text: "Tokyo — main districts, shopping, anime, nightlife." },
                { day: "Day 4", text: "Hakone or Fuji area — onsen, lake, and Fuji views in good weather." },
                { day: "Day 5–7", text: "Kyoto — temples, old streets, Arashiyama, Gion." },
                { day: "Day 8", text: "Nara — Todai-ji, deer park, and a calm walk." },
                { day: "Day 9–10", text: "Osaka — Dotonbori, Namba, food, and evening city atmosphere." }
            ],
            jp: [
                { day: "1〜3日目", text: "Tokyo — 主要エリア、買い物、アニメ、夜の街。" },
                { day: "4日目", text: "HakoneまたはFujiエリア — 温泉、湖、天気が良ければ富士山。" },
                { day: "5〜7日目", text: "Kyoto — お寺、古い町並み、Arashiyama、Gion。" },
                { day: "8日目", text: "Nara — Todai-ji、鹿公園、落ち着いた散歩。" },
                { day: "9〜10日目", text: "Osaka — Dotonbori、Namba、食べ物、夜の街。" }
            ]
        },
        tip: {
            ru: "Если поездка в 10 дней, лучше не добавлять слишком много дальних городов. Иначе маршрут станет похож на переезды, а не на путешествие.",
            en: "For a 10-day trip, avoid adding too many distant cities. Otherwise the trip becomes more about transfers than travel.",
            jp: "10日間なら遠い都市を入れすぎないほうがいいです。移動ばかりの旅行になりやすいです。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥150,000–260,000 на человека. Дороже из-за переезда Tokyo → Kansai и ночёвки/поездки в Hakone или Fuji area.",
            en: "Rough cost without flights: ¥150,000–260,000 per person. It costs more because of the Tokyo → Kansai transfer and the Hakone/Fuji stop.",
            jp: "航空券を除いた目安：1人あたり¥150,000〜260,000。Tokyo→Kansaiの移動とHakone/Fujiエリアが入るため少し高めです。"
        },
        transport: {
            ru: "Из Tokyo сначала удобно съездить в Hakone или Fuji area: чаще всего едут через Odawara, дальше на местном транспорте к озеру, онсэну и видам на Fuji. После этого из Odawara можно сесть на shinkansen до Kyoto. Kyoto, Nara и Osaka находятся рядом, поэтому между ними удобно ездить обычными поездами на один день.",
            en: "From Tokyo, it is convenient to visit Hakone or the Fuji area first: many routes go via Odawara, then continue by local transport to the lake, onsen, and Fuji viewpoints. After that, take the shinkansen from Odawara to Kyoto. Kyoto, Nara, and Osaka are close, so regular trains work well for day trips between them.",
            jp: "TokyoからまずHakoneまたはFujiエリアへ行く流れが自然です。多くの場合はOdawara経由で、そこから湖、温泉、富士山が見える場所へ移動します。その後、OdawaraからShinkansenでKyotoへ行けます。Kyoto、Nara、Osakaは近いので、普通電車で日帰り移動しやすいです。"
        },
        advice: {
            ru: ["Не добавляй Hiroshima, Kanazawa и Fukuoka в эти же 10 дней — будет слишком много переездов.", "Hakone/Fuji лучше ставить после Tokyo, до Kyoto.", "В Kansai можно жить в Osaka и ездить в Kyoto/Nara, если хочешь дешевле и проще вечером."],
            en: ["Do not add Hiroshima, Kanazawa, and Fukuoka into the same 10 days — it becomes too transfer-heavy.", "Place Hakone/Fuji after Tokyo and before Kyoto.", "In Kansai, you can stay in Osaka and day-trip to Kyoto/Nara if you want cheaper nights and easier evenings."],
            jp: ["10日間にHiroshima、Kanazawa、Fukuokaまで入れると移動が多すぎます。", "Hakone/FujiはTokyoの後、Kyotoの前に入れると自然です。", "関西ではOsakaに泊まってKyoto/Naraへ日帰りする形も安くて便利です。"]
        }
    },
    {
        id: "culture-kyoto-nara",
        category: "culture",
        icon: "⛩️",
        days: 6,
        cityIds: ["kyoto", "nara", "osaka"],
        title: {
            ru: "Старая Япония: Kyoto и Nara — 6 дней",
            en: "Old Japan: Kyoto and Nara — 6 days",
            jp: "古い日本を歩く Kyoto・Nara — 6日間"
        },
        summary: {
            ru: "Маршрут для тех, кто хочет старые улицы, храмы, святилища, чайные районы и атмосферу традиционной Японии.",
            en: "A route for old streets, temples, shrines, tea districts, and a traditional Japan atmosphere.",
            jp: "古い町並み、お寺、神社、お茶のエリア、日本らしい雰囲気を楽しみたい人向けです。"
        },
        tags: {
            ru: ["Храмы", "Kyoto", "Nara"],
            en: ["Temples", "Kyoto", "Nara"],
            jp: ["お寺", "Kyoto", "Nara"]
        },
        highlights: {
            ru: ["Gion, Pontocho и Yasaka Shrine", "Kiyomizu-dera, Sannenzaka, Ninenzaka", "Nara Park и Todai-ji"],
            en: ["Gion, Pontocho, and Yasaka Shrine", "Kiyomizu-dera, Sannenzaka, Ninenzaka", "Nara Park and Todai-ji"],
            jp: ["Gion、Pontocho、Yasaka Shrine", "Kiyomizu-dera、Sannenzaka、Ninenzaka", "Nara Park、Todai-ji"]
        },
        plan: {
            ru: [
                { day: "День 1", text: "Kyoto — Gion, Yasaka Shrine, Pontocho вечером." },
                { day: "День 2", text: "Kiyomizu-dera, Sannenzaka, Ninenzaka, прогулка по старым улицам." },
                { day: "День 3", text: "Fushimi Inari утром, Nishiki Market днём." },
                { day: "День 4", text: "Arashiyama — Bamboo Grove, Tenryu-ji, Togetsukyo Bridge." },
                { day: "День 5", text: "Nara — Todai-ji, Nara Park, Kasuga Taisha." },
                { day: "День 6", text: "Osaka — спокойный финал: Osaka Castle и Dotonbori." }
            ],
            en: [
                { day: "Day 1", text: "Kyoto — Gion, Yasaka Shrine, Pontocho in the evening." },
                { day: "Day 2", text: "Kiyomizu-dera, Sannenzaka, Ninenzaka, and old-street walking." },
                { day: "Day 3", text: "Fushimi Inari in the morning, Nishiki Market during the day." },
                { day: "Day 4", text: "Arashiyama — Bamboo Grove, Tenryu-ji, Togetsukyo Bridge." },
                { day: "Day 5", text: "Nara — Todai-ji, Nara Park, Kasuga Taisha." },
                { day: "Day 6", text: "Osaka — an easy finish: Osaka Castle and Dotonbori." }
            ],
            jp: [
                { day: "1日目", text: "Kyoto — Gion、Yasaka Shrine、夜はPontocho。" },
                { day: "2日目", text: "Kiyomizu-dera、Sannenzaka、Ninenzaka、古い町並みを散歩。" },
                { day: "3日目", text: "朝はFushimi Inari、昼はNishiki Market。" },
                { day: "4日目", text: "Arashiyama — Bamboo Grove、Tenryu-ji、Togetsukyo Bridge。" },
                { day: "5日目", text: "Nara — Todai-ji、Nara Park、Kasuga Taisha。" },
                { day: "6日目", text: "Osaka — Osaka CastleとDotonboriでゆっくり締める。" }
            ]
        },
        tip: {
            ru: "В Kyoto лучше начинать популярные места утром. Днём там часто много людей, особенно весной и осенью.",
            en: "In Kyoto, start popular spots early in the morning. They often get crowded during the day, especially in spring and autumn.",
            jp: "Kyotoの人気スポットは朝から行くのがおすすめです。春と秋は特に昼から人が多くなります。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥70,000–130,000 на человека. Если жить в Osaka и ездить в Kyoto/Nara, жильё часто выходит дешевле.",
            en: "Rough cost without flights: ¥70,000–130,000 per person. Staying in Osaka and day-tripping to Kyoto/Nara can often reduce hotel costs.",
            jp: "航空券を除いた目安：1人あたり¥70,000〜130,000。Osakaに泊まってKyoto/Naraへ日帰りすると宿泊費を抑えやすいです。"
        },
        transport: {
            ru: "Этот маршрут лучше строить вокруг Kyoto. Внутри Kyoto передвигайся на метро, автобусах и пешком: так удобнее смотреть Gion, Kiyomizu-dera, Fushimi Inari и Arashiyama. В Nara можно съездить из Kyoto или Osaka обычным поездом на один день. Osaka оставь на финал — туда легко добраться поездом и закончить маршрут в Dotonbori.",
            en: "This route works best with Kyoto as the base. Inside Kyoto, use the subway, buses, and walking to see Gion, Kiyomizu-dera, Fushimi Inari, and Arashiyama. Nara is an easy day trip from Kyoto or Osaka by regular train. Keep Osaka for the end — it is easy to reach by train and finishes well around Dotonbori.",
            jp: "このルートはKyotoを中心にすると分かりやすいです。Kyoto市内では地下鉄、バス、徒歩でGion、Kiyomizu-dera、Fushimi Inari、Arashiyamaを回れます。NaraはKyotoまたはOsakaから普通電車で日帰りしやすいです。最後にOsakaへ移動してDotonboriで締める流れが自然です。"
        },
        advice: {
            ru: ["В Kyoto самые популярные места лучше проходить утром.", "Не делай только храмы подряд — добавь Nishiki Market, Pontocho или спокойные улицы.", "В Nara хватит одного полного дня без ночёвки."],
            en: ["Visit Kyoto's most popular spots in the morning.", "Do not do only temples all day — add Nishiki Market, Pontocho, or quiet streets.", "One full day in Nara is enough without staying overnight."],
            jp: ["京都の人気スポットは朝に行くのがおすすめです。", "お寺だけを続けず、錦市場、先斗町、静かな道も入れるとバランスが良いです。", "奈良は宿泊なしの日帰り1日で十分楽しめます。"]
        }
    },
    {
        id: "food-night",
        category: "food",
        icon: "🍜",
        days: 5,
        cityIds: ["osaka", "kyoto", "tokyo"],
        title: {
            ru: "Вкусная Япония после заката — 5 дней",
            en: "Tasty Japan After Dark — 5 days",
            jp: "夜に楽しむ食の日本 — 5日間"
        },
        summary: {
            ru: "Маршрут для тех, кто хочет ramen, takoyaki, рынки, izakaya, вечерние улицы и живую атмосферу больших городов.",
            en: "A route for ramen, takoyaki, markets, izakaya, evening streets, and lively city atmosphere.",
            jp: "ラーメン、たこ焼き、市場、居酒屋、夜の街、大都市のにぎやかな雰囲気を楽しむルートです。"
        },
        tags: {
            ru: ["Osaka", "Рынки", "Изакая"],
            en: ["Osaka", "Markets", "Izakaya"],
            jp: ["Osaka", "市場", "居酒屋"]
        },
        highlights: {
            ru: ["Dotonbori, Kuromon Market, Shinsekai", "Nishiki Market и Pontocho", "Tsukiji Outer Market, Shinjuku, Ameyoko"],
            en: ["Dotonbori, Kuromon Market, Shinsekai", "Nishiki Market and Pontocho", "Tsukiji Outer Market, Shinjuku, Ameyoko"],
            jp: ["Dotonbori、Kuromon Market、Shinsekai", "Nishiki Market、Pontocho", "Tsukiji Outer Market、Shinjuku、Ameyoko"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Osaka — Dotonbori, Kuromon Market, Shinsekai, takoyaki и okonomiyaki." },
                { day: "День 3", text: "Kyoto — Nishiki Market днём, Pontocho или Gion вечером." },
                { day: "День 4–5", text: "Tokyo — Tsukiji Outer Market, Shinjuku, Omoide Yokocho, Ameyoko." }
            ],
            en: [
                { day: "Day 1–2", text: "Osaka — Dotonbori, Kuromon Market, Shinsekai, takoyaki, and okonomiyaki." },
                { day: "Day 3", text: "Kyoto — Nishiki Market during the day, Pontocho or Gion in the evening." },
                { day: "Day 4–5", text: "Tokyo — Tsukiji Outer Market, Shinjuku, Omoide Yokocho, Ameyoko." }
            ],
            jp: [
                { day: "1〜2日目", text: "Osaka — Dotonbori、Kuromon Market、Shinsekai、たこ焼き、お好み焼き。" },
                { day: "3日目", text: "Kyoto — 昼はNishiki Market、夜はPontochoまたはGion。" },
                { day: "4〜5日目", text: "Tokyo — Tsukiji Outer Market、Shinjuku、Omoide Yokocho、Ameyoko。" }
            ]
        },
        tip: {
            ru: "Для еды не планируй только известные места. Часто маленькие заведения рядом со станциями дают лучший опыт.",
            en: "For food, do not plan only famous spots. Small places near stations often give the best experience.",
            jp: "食べ物目的なら有名店だけにこだわらなくても大丈夫です。駅の近くの小さい店が良いことも多いです。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥65,000–120,000 на человека. Еду лучше считать отдельно с запасом: примерно ¥3,500–7,000 в день, если хочется пробовать много мест.",
            en: "Rough cost without flights: ¥65,000–120,000 per person. Food deserves extra budget: around ¥3,500–7,000 per day if you want to try many places.",
            jp: "航空券を除いた目安：1人あたり¥65,000〜120,000。食べ歩きを楽しむなら、食費は1日¥3,500〜7,000くらい余裕を見ると安心です。"
        },
        transport: {
            ru: "Начни с Osaka: Namba, Dotonbori и Shinsekai удобно смотреть пешком или на метро. До Kyoto можно быстро доехать обычным поездом и провести день на Nishiki Market, Pontocho и Gion. Затем переезд в Tokyo на shinkansen или ночном автобусе: там лучше группировать районы — Tsukiji утром, Shinjuku и Omoide Yokocho вечером.",
            en: "Start in Osaka: Namba, Dotonbori, and Shinsekai are easy by walking or subway. Kyoto is a short regular-train trip away, good for Nishiki Market, Pontocho, and Gion. Then move to Tokyo by shinkansen or overnight bus: group areas there, such as Tsukiji in the morning and Shinjuku/Omoide Yokocho in the evening.",
            jp: "Osakaから始めると分かりやすいです。Namba、Dotonbori、Shinsekaiは徒歩や地下鉄で回りやすいです。Kyotoへは普通電車で行けるので、Nishiki Market、Pontocho、Gionを1日で楽しめます。その後TokyoへはShinkansenまたは夜行バスで移動し、朝はTsukiji、夜はShinjukuやOmoide Yokochoのようにエリアをまとめると楽です。"
        },
        advice: {
            ru: ["Не планируй тяжёлые завтраки, если хочешь рынки и стритфуд днём.", "Для популярных мест лучше приходить до пика или быть готовым к очереди.", "Оставь один вечер без строгого плана — в Osaka это часто работает лучше всего."],
            en: ["Avoid heavy breakfasts if you want markets and street food during the day.", "For popular spots, arrive before peak time or expect a queue.", "Leave one evening without a strict plan — this often works best in Osaka."],
            jp: ["市場や食べ歩きを楽しむ日は朝食を重くしすぎない。", "人気店はピーク前に行くか、並ぶ前提で考える。", "Osakaでは予定を詰めない夜を1つ作ると楽しみやすいです。"]
        }
    },
    {
        id: "shopping-anime",
        category: "shopping",
        icon: "🛍️",
        days: 6,
        cityIds: ["tokyo", "osaka"],
        title: {
            ru: "Аниме, шопинг и неон — 6 дней",
            en: "Anime, Shopping, and Neon — 6 days",
            jp: "アニメ・買い物・ネオンの旅 — 6日間"
        },
        summary: {
            ru: "Для тех, кто едет за одеждой, фигурками, играми, техникой, сувенирами и атмосферой японской поп-культуры.",
            en: "For clothes, figures, games, electronics, souvenirs, and Japanese pop-culture atmosphere.",
            jp: "服、フィギュア、ゲーム、電気製品、お土産、日本のポップカルチャーを楽しみたい人向けです。"
        },
        tags: {
            ru: ["Akihabara", "Harajuku", "Den Den Town"],
            en: ["Akihabara", "Harajuku", "Den Den Town"],
            jp: ["Akihabara", "Harajuku", "Den Den Town"]
        },
        highlights: {
            ru: ["Akihabara и Ikebukuro для аниме", "Shibuya, Harajuku, Ginza для шопинга", "Nipponbashi / Den Den Town в Osaka"],
            en: ["Akihabara and Ikebukuro for anime", "Shibuya, Harajuku, Ginza for shopping", "Nipponbashi / Den Den Town in Osaka"],
            jp: ["アニメならAkihabaraとIkebukuro", "買い物ならShibuya、Harajuku、Ginza", "OsakaならNipponbashi / Den Den Town"]
        },
        plan: {
            ru: [
                { day: "День 1", text: "Tokyo — Shibuya и Harajuku: мода, street fashion, торговые центры." },
                { day: "День 2", text: "Akihabara — аниме, игры, техника, магазины фигурок." },
                { day: "День 3", text: "Ikebukuro и Nakano Broadway — аниме-магазины и коллекционные товары." },
                { day: "День 4", text: "Ginza или Omotesando — бренды, универмаги, красивые улицы." },
                { day: "День 5–6", text: "Osaka — Namba, Umeda, Nipponbashi / Den Den Town." }
            ],
            en: [
                { day: "Day 1", text: "Tokyo — Shibuya and Harajuku: fashion, street fashion, shopping malls." },
                { day: "Day 2", text: "Akihabara — anime, games, electronics, figure shops." },
                { day: "Day 3", text: "Ikebukuro and Nakano Broadway — anime shops and collectibles." },
                { day: "Day 4", text: "Ginza or Omotesando — brands, department stores, stylish streets." },
                { day: "Day 5–6", text: "Osaka — Namba, Umeda, Nipponbashi / Den Den Town." }
            ],
            jp: [
                { day: "1日目", text: "Tokyo — ShibuyaとHarajuku：ファッション、ストリート系、ショッピングモール。" },
                { day: "2日目", text: "Akihabara — アニメ、ゲーム、電気製品、フィギュア店。" },
                { day: "3日目", text: "IkebukuroとNakano Broadway — アニメショップ、コレクション系。" },
                { day: "4日目", text: "GinzaまたはOmotesando — ブランド、百貨店、きれいな街並み。" },
                { day: "5〜6日目", text: "Osaka — Namba、Umeda、Nipponbashi / Den Den Town。" }
            ]
        },
        tip: {
            ru: "Оставь место в чемодане. В Японии легко купить больше, чем планировал, особенно в аниме-магазинах и универмагах.",
            en: "Leave space in your suitcase. In Japan it is easy to buy more than planned, especially in anime shops and department stores.",
            jp: "スーツケースに空きを残しておくのがおすすめです。アニメショップや百貨店では予定より買いすぎることがあります。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥85,000–150,000 на человека без крупных покупок. Покупки, фигурки, техника и одежда могут легко добавить ещё ¥30,000–150,000+.",
            en: "Rough cost without flights: ¥85,000–150,000 per person without major shopping. Figures, electronics, clothes, and merch can easily add another ¥30,000–150,000+.",
            jp: "航空券を除いた目安：大きな買い物なしで1人あたり¥85,000〜150,000。フィギュア、電気製品、服、グッズでさらに¥30,000〜150,000以上増えることがあります。"
        },
        transport: {
            ru: "В Tokyo раздели дни по районам: Shibuya + Harajuku для моды, Akihabara для техники и фигурок, Ikebukuro или Nakano Broadway для аниме-товаров. Потом переезжай в Osaka на shinkansen или ночном автобусе. В Osaka смотри Namba, Umeda и Nipponbashi / Den Den Town — это удобно соединить метро и пешими прогулками.",
            en: "In Tokyo, split days by area: Shibuya + Harajuku for fashion, Akihabara for electronics and figures, and Ikebukuro or Nakano Broadway for anime goods. Then move to Osaka by shinkansen or overnight bus. In Osaka, visit Namba, Umeda, and Nipponbashi / Den Den Town — they work well by subway and walking.",
            jp: "Tokyoではエリアごとに日を分けると回りやすいです。Shibuya＋Harajukuはファッション、Akihabaraは電気製品とフィギュア、IkebukuroやNakano Broadwayはアニメグッズ向けです。その後OsakaへはShinkansenまたは夜行バスで移動できます。OsakaではNamba、Umeda、Nipponbashi / Den Den Townを地下鉄と徒歩で回るのが便利です。"
        },
        advice: {
            ru: ["Сравни цены в нескольких магазинах, особенно на фигурки и технику.", "Оставь место в чемодане заранее.", "Для tax-free держи паспорт при себе и проверяй минимальную сумму покупки в магазине."],
            en: ["Compare prices in several shops, especially for figures and electronics.", "Leave suitcase space in advance.", "For tax-free shopping, keep your passport with you and check each store's minimum purchase amount."],
            jp: ["フィギュアや電気製品は複数の店で価格を比べる。", "スーツケースの空きを最初から作っておく。", "免税にはパスポートが必要です。店ごとの最低購入額も確認しましょう。"]
        }
    },
    {
        id: "fuji-onsen-nature",
        category: "nature",
        icon: "🌿",
        days: 7,
        cityIds: ["tokyo", "hakone", "kyoto", "nara"],
        title: {
            ru: "Fuji, онсэн и тихая природа — 7 дней",
            en: "Fuji, Onsen, and Quiet Nature — 7 days",
            jp: "Fuji・温泉・静かな自然 — 7日間"
        },
        summary: {
            ru: "Маршрут, где города разбавлены природой: Tokyo, Hakone или Fuji area, Kyoto, Arashiyama и Nara.",
            en: "A route that balances cities with nature: Tokyo, Hakone or Fuji area, Kyoto, Arashiyama, and Nara.",
            jp: "都会だけでなく自然も入れるルート。Tokyo、HakoneまたはFujiエリア、Kyoto、Arashiyama、Naraを回ります。"
        },
        tags: {
            ru: ["Fuji", "Онсэн", "Природа"],
            en: ["Fuji", "Onsen", "Nature"],
            jp: ["Fuji", "温泉", "自然"]
        },
        highlights: {
            ru: ["Hakone или Fuji area", "Arashiyama и бамбуковый лес", "Nara Park и спокойная прогулка"],
            en: ["Hakone or Fuji area", "Arashiyama and bamboo forest", "Nara Park and a calm walk"],
            jp: ["HakoneまたはFujiエリア", "Arashiyamaと竹林", "Nara Parkで落ち着いた散歩"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Tokyo — современный город, парки, вечерние районы." },
                { day: "День 3", text: "Hakone или Fuji area — онсэн, озеро Ashi, вид на Fuji при хорошей погоде." },
                { day: "День 4–5", text: "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion." },
                { day: "День 6", text: "Arashiyama — Bamboo Grove, река, мост Togetsukyo." },
                { day: "День 7", text: "Nara — парк, олени, Todai-ji и спокойный финал." }
            ],
            en: [
                { day: "Day 1–2", text: "Tokyo — modern city, parks, evening districts." },
                { day: "Day 3", text: "Hakone or Fuji area — onsen, Lake Ashi, and Fuji views in good weather." },
                { day: "Day 4–5", text: "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion." },
                { day: "Day 6", text: "Arashiyama — Bamboo Grove, river, Togetsukyo Bridge." },
                { day: "Day 7", text: "Nara — park, deer, Todai-ji, and a calm finish." }
            ],
            jp: [
                { day: "1〜2日目", text: "Tokyo — 現代的な街、公園、夜のエリア。" },
                { day: "3日目", text: "HakoneまたはFujiエリア — 温泉、芦ノ湖、天気が良ければ富士山。" },
                { day: "4〜5日目", text: "Kyoto — Fushimi Inari、Kiyomizu-dera、Gion。" },
                { day: "6日目", text: "Arashiyama — Bamboo Grove、川、Togetsukyo Bridge。" },
                { day: "7日目", text: "Nara — 公園、鹿、Todai-ji、落ち着いた締め。" }
            ]
        },
        tip: {
            ru: "Fuji не всегда видно из-за погоды. Лучше воспринимать Hakone/Fuji как природу и онсэн, а Fuji — как приятный бонус.",
            en: "Fuji is not always visible because of weather. Treat Hakone/Fuji as nature and onsen first, and Fuji as a nice bonus.",
            jp: "富士山は天気で見えないこともあります。Hakone/Fujiは自然と温泉をメインに考え、富士山は見えたらラッキーくらいが良いです。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥120,000–220,000 на человека. Онсэн-рёкан и Hakone/Fuji area могут сильно менять цену, особенно в сезон.",
            en: "Rough cost without flights: ¥120,000–220,000 per person. Onsen ryokan and the Hakone/Fuji area can change the total a lot, especially in peak seasons.",
            jp: "航空券を除いた目安：1人あたり¥120,000〜220,000。温泉旅館やHakone/Fujiエリアは時期によって大きく料金が変わります。"
        },
        transport: {
            ru: "Маршрут удобно вести линией Tokyo → Hakone/Fuji → Kyoto. Из Tokyo до Hakone часто едут через Odawara, дальше к озеру Ashi, онсэну и смотровым точкам. После ночёвки или дневной поездки можно уехать из Odawara на shinkansen до Kyoto. Чемодан лучше отправить takkyubin из Tokyo в Kyoto, чтобы по природе ходить налегке.",
            en: "This route works well as a line: Tokyo → Hakone/Fuji → Kyoto. From Tokyo to Hakone, many travelers go via Odawara, then continue to Lake Ashi, onsen areas, and viewpoints. After an overnight stay or day trip, take the shinkansen from Odawara to Kyoto. Sending your suitcase from Tokyo to Kyoto by takkyubin makes the nature part much easier.",
            jp: "Tokyo→Hakone/Fuji→Kyotoの流れにすると自然です。TokyoからHakoneへはOdawara経由で行き、そこから芦ノ湖、温泉エリア、展望スポットへ移動します。宿泊または日帰りの後、OdawaraからShinkansenでKyotoへ行けます。自然エリアを歩く日は、スーツケースをTokyoからKyotoへ宅急便で送るとかなり楽です。"
        },
        advice: {
            ru: ["Fuji зависит от погоды, поэтому не обещай себе 100% вид на гору.", "Онсэн-рёкан лучше бронировать заранее.", "В природу бери день с более свободным расписанием, а не 5 точек подряд."],
            en: ["Fuji depends on the weather, so do not expect a guaranteed view.", "Book onsen ryokan early.", "For nature days, keep the schedule loose instead of planning 5 spots in a row."],
            jp: ["富士山は天気次第なので、必ず見えるとは考えない。", "温泉旅館は早めに予約する。", "自然の日は予定を詰めすぎず、余裕を持たせる。"]
        }
    }
,
    {
        id: "tokyo-hakone-slow",
        category: "nature",
        icon: "♨️",
        days: 5,
        cityIds: ["tokyo", "hakone"],
        title: {
            ru: "Tokyo и Hakone без спешки — 5 дней",
            en: "Tokyo and Hakone Slow Trip — 5 days",
            jp: "TokyoとHakoneをゆっくり巡る旅 — 5日間"
        },
        summary: {
            ru: "Короткий маршрут для тех, кто хочет совместить современный Tokyo, вид на Fuji и спокойный онсэн-день без длинных переездов.",
            en: "A short route for modern Tokyo, a Fuji-view nature day, and a relaxed onsen stop without long transfers.",
            jp: "現代的なTokyo、富士山が見える自然、温泉を短い移動で楽しむルートです。"
        },
        tags: {
            ru: ["Tokyo", "Онсэн", "Fuji"],
            en: ["Tokyo", "Onsen", "Fuji"],
            jp: ["Tokyo", "温泉", "Fuji"]
        },
        highlights: {
            ru: ["Tokyo для первого впечатления", "Hakone и озеро Ashi", "Онсэн и виды на Fuji"],
            en: ["Tokyo first impressions", "Hakone and Lake Ashi", "Onsen and Fuji views"],
            jp: ["Tokyoの第一印象", "Hakoneと芦ノ湖", "温泉とFujiの景色"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Tokyo — Shibuya, Shinjuku, Asakusa, парки и вечерние улицы." },
                { day: "День 3", text: "Akihabara или Harajuku — аниме, техника, мода и городская атмосфера." },
                { day: "День 4", text: "Hakone — озеро Ashi, канатная дорога, онсэн и шанс увидеть Fuji." },
                { day: "День 5", text: "Возвращение в Tokyo — спокойный шопинг, кафе или последний вечерний район." }
            ],
            en: [
                { day: "Day 1–2", text: "Tokyo — Shibuya, Shinjuku, Asakusa, parks, and evening streets." },
                { day: "Day 3", text: "Akihabara or Harajuku — anime, tech, fashion, and city atmosphere." },
                { day: "Day 4", text: "Hakone — Lake Ashi, ropeway, onsen, and a chance to see Fuji." },
                { day: "Day 5", text: "Return to Tokyo — relaxed shopping, cafés, or one last evening district." }
            ],
            jp: [
                { day: "1〜2日目", text: "Tokyo — Shibuya、Shinjuku、Asakusa、公園、夜の街。" },
                { day: "3日目", text: "AkihabaraまたはHarajuku — アニメ、電気、ファッション、都会の雰囲気。" },
                { day: "4日目", text: "Hakone — 芦ノ湖、ロープウェイ、温泉、Fujiが見えるチャンス。" },
                { day: "5日目", text: "Tokyoへ戻る — ゆっくり買い物、カフェ、最後の夜のエリア。" }
            ]
        },
        tip: {
            ru: "Этот маршрут хорош, если не хочется сразу ехать в Kansai. Он даёт город, природу и онсэн в короткой поездке.",
            en: "This works well if you do not want to go to Kansai yet. It gives you city, nature, and onsen in one short trip.",
            jp: "まだ関西まで行きたくない人に向いています。短い旅行で都会、自然、温泉を楽しめます。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥60,000–110,000 на человека. Цена сильно зависит от отеля и онсэна в Hakone.",
            en: "Rough cost without flights: ¥60,000–110,000 per person. The total depends a lot on the hotel and onsen in Hakone.",
            jp: "航空券を除いた目安：1人あたり¥60,000〜110,000。Hakoneのホテルや温泉で大きく変わります。"
        },
        transport: {
            ru: "Сначала остаёшься в Tokyo и смотришь основные районы. В Hakone удобнее ехать через Odawara: оттуда можно добраться к озеру Ashi, канатной дороге и онсэну. После Hakone возвращаешься в Tokyo обычным поездом или limited express.",
            en: "Start by staying in Tokyo and exploring the main districts. For Hakone, go via Odawara, then continue to Lake Ashi, the ropeway, and onsen areas. After Hakone, return to Tokyo by regular train or limited express.",
            jp: "まずTokyoに滞在して主要エリアを見ます。HakoneへはOdawara経由が分かりやすく、そこから芦ノ湖、ロープウェイ、温泉エリアへ行けます。最後は普通電車または特急でTokyoへ戻ります。"
        },
        advice: {
            ru: ["Hakone лучше планировать на день с хорошей погодой.", "Если хочешь онсэн-рёкан, бронируй заранее.", "Не ставь Hakone в последний день перед вылетом — оставь запас."],
            en: ["Plan Hakone for a day with better weather if possible.", "Book early if you want an onsen ryokan.", "Do not put Hakone on the last day before your flight — leave some buffer."],
            jp: ["Hakoneは天気が良い日に合わせると楽しみやすいです。", "温泉旅館に泊まるなら早めの予約がおすすめです。", "帰国前日のHakoneは避け、余裕を持つと安心です。"]
        }
    },
    {
        id: "kansai-short-3",
        category: "culture",
        icon: "🚆",
        days: 3,
        cityIds: ["osaka", "kyoto", "nara"],
        title: {
            ru: "Короткий Kansai: Kyoto, Nara, Osaka — 3 дня",
            en: "Short Kansai: Kyoto, Nara, Osaka — 3 days",
            jp: "短い関西旅 Kyoto・Nara・Osaka — 3日間"
        },
        summary: {
            ru: "Быстрый маршрут для тех, у кого мало времени: храмы Kyoto, олени Nara и вечерняя еда Osaka.",
            en: "A fast route for limited time: Kyoto temples, Nara deer, and Osaka evening food.",
            jp: "時間が少ない人向け。Kyotoのお寺、Naraの鹿、夜のOsakaを回ります。"
        },
        tags: {
            ru: ["Kansai", "3 дня", "Коротко"],
            en: ["Kansai", "3 days", "Short"],
            jp: ["関西", "3日", "短い旅"]
        },
        highlights: {
            ru: ["Kyoto утром", "Nara на полдня", "Osaka вечером"],
            en: ["Kyoto morning", "Half-day Nara", "Evening Osaka"],
            jp: ["朝のKyoto", "半日のNara", "夜のOsaka"]
        },
        plan: {
            ru: [
                { day: "День 1", text: "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion или Pontocho вечером." },
                { day: "День 2", text: "Nara — Todai-ji, парк с оленями, затем Osaka вечером." },
                { day: "День 3", text: "Osaka — Namba, Dotonbori, Osaka Castle или спокойный шопинг." }
            ],
            en: [
                { day: "Day 1", text: "Kyoto — Fushimi Inari, Kiyomizu-dera, Gion or Pontocho in the evening." },
                { day: "Day 2", text: "Nara — Todai-ji, deer park, then Osaka in the evening." },
                { day: "Day 3", text: "Osaka — Namba, Dotonbori, Osaka Castle, or relaxed shopping." }
            ],
            jp: [
                { day: "1日目", text: "Kyoto — Fushimi Inari、Kiyomizu-dera、夜はGionまたはPontocho。" },
                { day: "2日目", text: "Nara — Todai-ji、鹿公園、その後夜のOsakaへ。" },
                { day: "3日目", text: "Osaka — Namba、Dotonbori、Osaka Castle、またはゆっくり買い物。" }
            ]
        },
        tip: {
            ru: "Лучше жить в Osaka или Kyoto и ездить на поездах. Все города рядом, поэтому маршрут легко собрать без shinkansen.",
            en: "Stay in Osaka or Kyoto and use regular trains. The cities are close, so this route is easy without shinkansen.",
            jp: "OsakaまたはKyotoに泊まり、普通電車で移動すると楽です。新幹線は基本的に不要です。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥45,000–80,000 на человека. Основные траты — жильё, еда и местные поезда.",
            en: "Rough cost without flights: ¥45,000–80,000 per person. Main costs are hotel, food, and local trains.",
            jp: "航空券を除いた目安：1人あたり¥45,000〜80,000。主な費用は宿泊、食事、在来線です。"
        },
        transport: {
            ru: "Между Kyoto, Nara и Osaka удобно ездить обычными поездами JR, Kintetsu, Hankyu или Keihan. Можно жить в Osaka и делать Kyoto/Nara как дневные поездки, а вечером возвращаться к Dotonbori и Namba.",
            en: "Kyoto, Nara, and Osaka are easy to connect by JR, Kintetsu, Hankyu, or Keihan trains. You can stay in Osaka, day-trip to Kyoto/Nara, and return to Dotonbori and Namba in the evening.",
            jp: "Kyoto、Nara、OsakaはJR、Kintetsu、Hankyu、Keihanなどで移動しやすいです。Osakaに泊まってKyoto/Naraへ日帰りし、夜はDotonboriやNambaへ戻る形も便利です。"
        },
        advice: {
            ru: ["Начинай Kyoto рано утром.", "В Nara не нужно ночевать, если времени мало.", "Osaka лучше оставить на вечер."],
            en: ["Start Kyoto early in the morning.", "You do not need to stay overnight in Nara if time is short.", "Save Osaka for the evening."],
            jp: ["Kyotoは朝早く始めるのがおすすめです。", "時間が少ないならNara宿泊は不要です。", "Osakaは夜に残すと雰囲気が良いです。"]
        }
    },
    {
        id: "kanazawa-crafts",
        category: "culture",
        icon: "🎎",
        days: 7,
        cityIds: ["tokyo", "kanazawa", "kyoto"],
        title: {
            ru: "Самураи, сады и золото Kanazawa — 7 дней",
            en: "Samurai, Gardens, and Kanazawa Gold — 7 days",
            jp: "侍・庭園・Kanazawaの金 — 7日間"
        },
        summary: {
            ru: "Маршрут для тех, кто хочет более спокойную культуру: Kanazawa, самурайские кварталы, сады и затем Kyoto.",
            en: "A calmer cultural route with Kanazawa, samurai districts, gardens, and then Kyoto.",
            jp: "Kanazawaの侍地区、庭園、工芸、そしてKyotoを楽しむ落ち着いた文化ルートです。"
        },
        tags: {
            ru: ["Kanazawa", "Сады", "Самураи"],
            en: ["Kanazawa", "Gardens", "Samurai"],
            jp: ["Kanazawa", "庭園", "侍"]
        },
        highlights: {
            ru: ["Kenrokuen", "Higashi Chaya", "Nagamachi"],
            en: ["Kenrokuen", "Higashi Chaya", "Nagamachi"],
            jp: ["Kenrokuen", "Higashi Chaya", "Nagamachi"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Tokyo — современный город, Asakusa, Shibuya или Shinjuku." },
                { day: "День 3–4", text: "Kanazawa — Kenrokuen, Higashi Chaya, Omicho Market, Nagamachi." },
                { day: "День 5–7", text: "Kyoto — Fushimi Inari, Gion, Arashiyama и старые улицы." }
            ],
            en: [
                { day: "Day 1–2", text: "Tokyo — modern city, Asakusa, Shibuya, or Shinjuku." },
                { day: "Day 3–4", text: "Kanazawa — Kenrokuen, Higashi Chaya, Omicho Market, Nagamachi." },
                { day: "Day 5–7", text: "Kyoto — Fushimi Inari, Gion, Arashiyama, and old streets." }
            ],
            jp: [
                { day: "1〜2日目", text: "Tokyo — 現代的な街、Asakusa、Shibuya、Shinjukuなど。" },
                { day: "3〜4日目", text: "Kanazawa — Kenrokuen、Higashi Chaya、Omicho Market、Nagamachi。" },
                { day: "5〜7日目", text: "Kyoto — Fushimi Inari、Gion、Arashiyama、古い町並み。" }
            ]
        },
        tip: {
            ru: "Kanazawa хорошо подходит тем, кто хочет культуру без толпы Kyoto и более взрослую атмосферу города.",
            en: "Kanazawa is good if you want culture with fewer crowds than Kyoto and a more mature city atmosphere.",
            jp: "KanazawaはKyotoより人が少なめで、落ち着いた文化を楽しみたい人に向いています。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥110,000–190,000 на человека. Основная цена — переезд Tokyo → Kanazawa → Kyoto и ночёвки.",
            en: "Rough cost without flights: ¥110,000–190,000 per person. Main costs are Tokyo → Kanazawa → Kyoto transfers and hotels.",
            jp: "航空券を除いた目安：1人あたり¥110,000〜190,000。主な費用はTokyo→Kanazawa→Kyotoの移動と宿泊です。"
        },
        transport: {
            ru: "Из Tokyo удобно ехать в Kanazawa на Hokuriku Shinkansen. После Kanazawa можно продолжить в Kyoto через Tsuruga/Osaka по маршруту, который доступен на момент поездки. Так ты видишь Tokyo, затем более спокойную культурную сторону Kanazawa и заканчиваешь классическим Kyoto.",
            en: "From Tokyo, take the Hokuriku Shinkansen to Kanazawa. After Kanazawa, continue toward Kyoto via the available Hokuriku/Kansai rail route. This gives you modern Tokyo, calmer Kanazawa culture, and a classic Kyoto finish.",
            jp: "TokyoからKanazawaへはHokuriku Shinkansenが便利です。Kanazawaの後は、その時点で使いやすい北陸・関西方面のルートでKyotoへ向かいます。現代的なTokyo、落ち着いたKanazawa、定番のKyotoを順番に見られます。"
        },
        advice: {
            ru: ["Kenrokuen лучше смотреть утром.", "Omicho Market хорош для морепродуктов.", "Kanazawa стоит минимум 1 полных день, лучше 2."],
            en: ["Visit Kenrokuen in the morning.", "Omicho Market is good for seafood.", "Kanazawa deserves at least one full day, ideally two."],
            jp: ["Kenrokuenは朝がおすすめです。", "Omicho Marketは海鮮に向いています。", "Kanazawaは最低1日、できれば2日あると楽しめます。"]
        }
    },
    {
        id: "west-hiroshima-fukuoka",
        category: "food",
        icon: "🌊",
        days: 8,
        cityIds: ["osaka", "hiroshima", "fukuoka"],
        title: {
            ru: "Запад Японии: Hiroshima и Fukuoka — 8 дней",
            en: "Western Japan: Hiroshima and Fukuoka — 8 days",
            jp: "西日本 Hiroshima・Fukuoka — 8日間"
        },
        summary: {
            ru: "Маршрут на запад: вечерняя Osaka, Hiroshima и Miyajima, затем Fukuoka с ramen, yatai и атмосферой Kyushu.",
            en: "A western route: evening Osaka, Hiroshima and Miyajima, then Fukuoka with ramen, yatai, and Kyushu atmosphere.",
            jp: "夜のOsaka、HiroshimaとMiyajima、最後にramenと屋台のFukuokaを楽しむ西日本ルートです。"
        },
        tags: {
            ru: ["Hiroshima", "Fukuoka", "Еда"],
            en: ["Hiroshima", "Fukuoka", "Food"],
            jp: ["Hiroshima", "Fukuoka", "食べ物"]
        },
        highlights: {
            ru: ["Dotonbori", "Hiroshima Peace Park", "Fukuoka yatai"],
            en: ["Dotonbori", "Hiroshima Peace Park", "Fukuoka yatai"],
            jp: ["Dotonbori", "Hiroshima Peace Park", "Fukuoka屋台"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Osaka — Dotonbori, Namba, Kuromon Market и вечерняя еда." },
                { day: "День 3–5", text: "Hiroshima — Peace Memorial Park, okonomiyaki, Miyajima и Itsukushima Shrine." },
                { day: "День 6–8", text: "Fukuoka — Hakata ramen, yatai, Canal City, Ohori Park и Tenjin." }
            ],
            en: [
                { day: "Day 1–2", text: "Osaka — Dotonbori, Namba, Kuromon Market, and evening food." },
                { day: "Day 3–5", text: "Hiroshima — Peace Memorial Park, okonomiyaki, Miyajima, and Itsukushima Shrine." },
                { day: "Day 6–8", text: "Fukuoka — Hakata ramen, yatai, Canal City, Ohori Park, and Tenjin." }
            ],
            jp: [
                { day: "1〜2日目", text: "Osaka — Dotonbori、Namba、Kuromon Market、夜の食べ歩き。" },
                { day: "3〜5日目", text: "Hiroshima — Peace Memorial Park、お好み焼き、Miyajima、Itsukushima Shrine。" },
                { day: "6〜8日目", text: "Fukuoka — Hakata ramen、屋台、Canal City、Ohori Park、Tenjin。" }
            ]
        },
        tip: {
            ru: "Это хороший маршрут для второй поездки или для тех, кто уже видел Tokyo/Kyoto и хочет другой вкус Японии.",
            en: "This is a good second-trip route or a route for travelers who already saw Tokyo/Kyoto and want a different side of Japan.",
            jp: "Tokyo/Kyotoを見たことがある人や、少し違う日本を見たい人に向いています。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥120,000–210,000 на человека. Дороже из-за переездов Osaka → Hiroshima → Fukuoka.",
            en: "Rough cost without flights: ¥120,000–210,000 per person. It costs more because of the Osaka → Hiroshima → Fukuoka transfers.",
            jp: "航空券を除いた目安：1人あたり¥120,000〜210,000。Osaka→Hiroshima→Fukuokaの移動があるため少し高めです。"
        },
        transport: {
            ru: "Из Osaka едешь на shinkansen в Hiroshima. На Miyajima удобно добраться поездом до Miyajimaguchi и коротким паромом. После Hiroshima можно продолжить на shinkansen до Hakata/Fukuoka. Маршрут идёт вдоль западной части Honshu к Kyushu.",
            en: "From Osaka, take the shinkansen to Hiroshima. For Miyajima, go by train to Miyajimaguchi and take a short ferry. After Hiroshima, continue by shinkansen to Hakata/Fukuoka. The route follows western Honshu toward Kyushu.",
            jp: "OsakaからHiroshimaへは新幹線が便利です。MiyajimaへはMiyajimaguchiまで電車で行き、短いフェリーに乗ります。その後HiroshimaからHakata/Fukuokaへ新幹線で進みます。西日本からKyushuへ向かう流れです。"
        },
        advice: {
            ru: ["Miyajima лучше оставить почти на целый день.", "В Fukuoka обязательно попробуй Hakata ramen или yatai вечером.", "Не ставь слишком много музеев в один день."],
            en: ["Give Miyajima almost a full day.", "In Fukuoka, try Hakata ramen or yatai in the evening.", "Do not pack too many museums into one day."],
            jp: ["Miyajimaはほぼ1日あると楽しめます。", "Fukuokaでは夜にHakata ramenや屋台を試すのがおすすめです。", "博物館を1日に詰め込みすぎないようにしましょう。"]
        }
    },
    {
        id: "hokkaido-sapporo-snow",
        category: "nature",
        icon: "❄️",
        days: 5,
        cityIds: ["sapporo"],
        title: {
            ru: "Hokkaido: Sapporo и северная Япония — 5 дней",
            en: "Hokkaido: Sapporo and Northern Japan — 5 days",
            jp: "Hokkaido: Sapporoと北の日本 — 5日間"
        },
        summary: {
            ru: "Маршрут для другой атмосферы Японии: Sapporo, еда Hokkaido, Otaru, снежная зима или прохладное лето.",
            en: "A different Japan mood: Sapporo, Hokkaido food, Otaru, snowy winter or cooler summer.",
            jp: "Sapporo、Hokkaidoの食べ物、Otaru、雪の冬や涼しい夏を楽しむルートです。"
        },
        tags: {
            ru: ["Hokkaido", "Sapporo", "Север"],
            en: ["Hokkaido", "Sapporo", "North"],
            jp: ["Hokkaido", "Sapporo", "北"]
        },
        highlights: {
            ru: ["Sapporo", "Otaru", "Hokkaido food"],
            en: ["Sapporo", "Otaru", "Hokkaido food"],
            jp: ["Sapporo", "Otaru", "Hokkaido food"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Sapporo — Odori Park, Susukino, ramen, seafood и городская прогулка." },
                { day: "День 3", text: "Otaru — канал, стеклянные магазины, сладости и спокойная атмосфера." },
                { day: "День 4", text: "Природа рядом с Sapporo — парк, смотровая точка или сезонная поездка." },
                { day: "День 5", text: "Sapporo — последний шопинг, еда Hokkaido и возвращение." }
            ],
            en: [
                { day: "Day 1–2", text: "Sapporo — Odori Park, Susukino, ramen, seafood, and city walks." },
                { day: "Day 3", text: "Otaru — canal, glass shops, sweets, and a calmer atmosphere." },
                { day: "Day 4", text: "Nature near Sapporo — park, viewpoint, or a seasonal day trip." },
                { day: "Day 5", text: "Sapporo — last shopping, Hokkaido food, and return." }
            ],
            jp: [
                { day: "1〜2日目", text: "Sapporo — Odori Park、Susukino、ramen、海鮮、街歩き。" },
                { day: "3日目", text: "Otaru — 運河、ガラス店、スイーツ、落ち着いた雰囲気。" },
                { day: "4日目", text: "Sapporo近郊の自然 — 公園、展望台、季節の小旅行。" },
                { day: "5日目", text: "Sapporo — 最後の買い物、Hokkaidoの食べ物、帰路。" }
            ]
        },
        tip: {
            ru: "Hokkaido сильно зависит от сезона: зимой снег и фестивали, летом прохладнее, чем в Tokyo/Kyoto.",
            en: "Hokkaido depends strongly on the season: snow and festivals in winter, cooler weather than Tokyo/Kyoto in summer.",
            jp: "Hokkaidoは季節で印象が大きく変わります。冬は雪や祭り、夏はTokyo/Kyotoより涼しいです。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥70,000–130,000 на человека. Если лететь из Honshu отдельно, внутренний перелёт считай отдельно.",
            en: "Rough cost without flights: ¥70,000–130,000 per person. If flying from Honshu separately, count the domestic flight separately.",
            jp: "航空券を除いた目安：1人あたり¥70,000〜130,000。本州から飛行機で行く場合は国内線を別で考えます。"
        },
        transport: {
            ru: "Для Hokkaido удобнее прилетать в New Chitose Airport и ехать поездом в Sapporo. До Otaru легко добраться обычным поездом из Sapporo. Для дальних природных мест лучше заранее смотреть автобус/поезд по сезону.",
            en: "For Hokkaido, fly into New Chitose Airport and take the train to Sapporo. Otaru is easy by regular train from Sapporo. For farther nature spots, check seasonal train/bus access in advance.",
            jp: "HokkaidoはNew Chitose Airportに到着し、電車でSapporoへ行くのが便利です。OtaruへはSapporoから普通電車で行けます。遠い自然スポットは季節ごとにバス・電車を確認しましょう。"
        },
        advice: {
            ru: ["Зимой нужна тёплая обувь и одежда.", "Otaru хорошо смотрится вечером с огнями у канала.", "Не планируй много дальних мест без машины."],
            en: ["In winter, bring warm shoes and clothes.", "Otaru is beautiful in the evening with canal lights.", "Do not plan too many distant places without a car."],
            jp: ["冬は暖かい靴と服が必要です。", "Otaruは運河の明かりがある夕方〜夜もきれいです。", "車なしで遠い場所を入れすぎないようにしましょう。"]
        }
    },
    {
        id: "okinawa-island-break",
        category: "nature",
        icon: "🏝️",
        days: 5,
        cityIds: ["okinawa"],
        title: {
            ru: "Okinawa: море, острова и другой ритм — 5 дней",
            en: "Okinawa: Sea, Islands, and a Different Pace — 5 days",
            jp: "Okinawa: 海・島・ゆっくりした時間 — 5日間"
        },
        summary: {
            ru: "Маршрут для отдыха от больших городов: море, пляжи, Okinawa food, Naha и более расслабленная Япония.",
            en: "A break from big cities: sea, beaches, Okinawa food, Naha, and a more relaxed Japan.",
            jp: "大都市から離れて、海、ビーチ、Okinawa料理、Naha、ゆっくりした日本を楽しむルートです。"
        },
        tags: {
            ru: ["Okinawa", "Море", "Отдых"],
            en: ["Okinawa", "Sea", "Relax"],
            jp: ["Okinawa", "海", "休み"]
        },
        highlights: {
            ru: ["Naha", "Пляжи", "Okinawa food"],
            en: ["Naha", "Beaches", "Okinawa food"],
            jp: ["Naha", "ビーチ", "Okinawa food"]
        },
        plan: {
            ru: [
                { day: "День 1", text: "Naha — Kokusai-dori, местная еда и первый вечер на острове." },
                { day: "День 2", text: "Shuri / история Okinawa — замковая зона, культура Ryukyu и прогулка." },
                { day: "День 3", text: "Пляжный день — море, отдых, кафе и закат." },
                { day: "День 4", text: "Север или островная поездка — природа, океан и видовые точки." },
                { day: "День 5", text: "Naha — сувениры, еда и спокойный вылет." }
            ],
            en: [
                { day: "Day 1", text: "Naha — Kokusai-dori, local food, and first island evening." },
                { day: "Day 2", text: "Shuri / Okinawa history — castle area, Ryukyu culture, and a walk." },
                { day: "Day 3", text: "Beach day — sea, rest, cafés, and sunset." },
                { day: "Day 4", text: "North or island trip — nature, ocean, and viewpoints." },
                { day: "Day 5", text: "Naha — souvenirs, food, and a relaxed departure." }
            ],
            jp: [
                { day: "1日目", text: "Naha — Kokusai-dori、地元の食べ物、島での最初の夜。" },
                { day: "2日目", text: "Shuri / Okinawaの歴史 — 城エリア、Ryukyu文化、散歩。" },
                { day: "3日目", text: "ビーチの日 — 海、休憩、カフェ、夕日。" },
                { day: "4日目", text: "北部または島の小旅行 — 自然、海、展望スポット。" },
                { day: "5日目", text: "Naha — お土産、食事、ゆっくり出発。" }
            ]
        },
        tip: {
            ru: "Okinawa — это не маршрут про храмы, а про море, еду, расслабленный темп и другую культуру Японии.",
            en: "Okinawa is not a temple route; it is about the sea, food, slower pace, and a different Japanese culture.",
            jp: "Okinawaはお寺巡りより、海、食べ物、ゆっくりした時間、違う日本文化を楽しむ場所です。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥65,000–130,000 на человека. Отдельно считай перелёт до Okinawa и аренду машины, если она нужна.",
            en: "Rough cost without flights: ¥65,000–130,000 per person. Count the flight to Okinawa and car rental separately if needed.",
            jp: "航空券を除いた目安：1人あたり¥65,000〜130,000。Okinawaまでの飛行機とレンタカーは別で考えます。"
        },
        transport: {
            ru: "В Okinawa обычно прилетают в Naha Airport. По Naha можно ездить монорельсом и автобусами, но для пляжей и северной части острова часто удобнее арендовать машину. Если машины нет, лучше выбирать места ближе к Naha или заранее смотреть автобусные маршруты.",
            en: "Most travelers fly into Naha Airport. In Naha, use the monorail and buses, but beaches and northern areas are often easier by rental car. Without a car, choose places closer to Naha or check buses in advance.",
            jp: "OkinawaはNaha Airportに到着するのが一般的です。Naha市内はモノレールやバスで動けますが、ビーチや北部へ行くならレンタカーが便利です。車なしならNaha周辺かバスを事前に確認しましょう。"
        },
        advice: {
            ru: ["Проверяй сезон тайфунов и погоду.", "Для пляжей не ставь слишком плотный график.", "Без машины выбирай жильё ближе к транспорту."],
            en: ["Check typhoon season and weather.", "Do not overload beach days.", "Without a car, stay closer to transport."],
            jp: ["台風シーズンと天気を確認しましょう。", "ビーチの日は予定を詰めすぎない。", "車なしなら交通の便利な場所に泊まると安心です。"]
        }
    },
    {
        id: "autumn-gardens",
        category: "culture",
        icon: "🍁",
        days: 7,
        cityIds: ["kanazawa", "kyoto", "nara"],
        title: {
            ru: "Осень, сады и старые улицы — 7 дней",
            en: "Autumn, Gardens, and Old Streets — 7 days",
            jp: "秋・庭園・古い町並み — 7日間"
        },
        summary: {
            ru: "Красивый сезонный маршрут: Kanazawa с садами, Kyoto с храмами и Nara с парком и спокойной атмосферой.",
            en: "A scenic seasonal route: Kanazawa gardens, Kyoto temples, and Nara park atmosphere.",
            jp: "Kanazawaの庭園、Kyotoのお寺、Naraの公園を楽しむ季節感のあるルートです。"
        },
        tags: {
            ru: ["Осень", "Сады", "Kyoto"],
            en: ["Autumn", "Gardens", "Kyoto"],
            jp: ["秋", "庭園", "Kyoto"]
        },
        highlights: {
            ru: ["Kenrokuen", "Kyoto temples", "Nara Park"],
            en: ["Kenrokuen", "Kyoto temples", "Nara Park"],
            jp: ["Kenrokuen", "Kyoto temples", "Nara Park"]
        },
        plan: {
            ru: [
                { day: "День 1–2", text: "Kanazawa — Kenrokuen, Higashi Chaya, Omicho Market и старые кварталы." },
                { day: "День 3–5", text: "Kyoto — Arashiyama, Kiyomizu-dera, Gion, Philosopher's Path." },
                { day: "День 6", text: "Nara — Todai-ji, парк, олени и тихие храмы." },
                { day: "День 7", text: "Kyoto или Osaka — спокойный финал, еда и последний шопинг." }
            ],
            en: [
                { day: "Day 1–2", text: "Kanazawa — Kenrokuen, Higashi Chaya, Omicho Market, and old districts." },
                { day: "Day 3–5", text: "Kyoto — Arashiyama, Kiyomizu-dera, Gion, Philosopher's Path." },
                { day: "Day 6", text: "Nara — Todai-ji, park, deer, and quiet temples." },
                { day: "Day 7", text: "Kyoto or Osaka — calm finish, food, and last shopping." }
            ],
            jp: [
                { day: "1〜2日目", text: "Kanazawa — Kenrokuen、Higashi Chaya、Omicho Market、古い地区。" },
                { day: "3〜5日目", text: "Kyoto — Arashiyama、Kiyomizu-dera、Gion、Philosopher's Path。" },
                { day: "6日目", text: "Nara — Todai-ji、公園、鹿、静かなお寺。" },
                { day: "7日目", text: "KyotoまたはOsaka — ゆっくり締め、食事、最後の買い物。" }
            ]
        },
        tip: {
            ru: "Особенно хорошо для осени, но весной тоже красиво. Это маршрут не про спешку, а про прогулки и атмосферу.",
            en: "Especially good in autumn, but also beautiful in spring. This route is not about rushing; it is about walking and atmosphere.",
            jp: "特に秋におすすめですが、春もきれいです。急ぐより、散歩と雰囲気を楽しむルートです。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥95,000–170,000 на человека. В пик осени жильё в Kyoto может быть дороже.",
            en: "Rough cost without flights: ¥95,000–170,000 per person. Kyoto hotels can be more expensive in peak autumn.",
            jp: "航空券を除いた目安：1人あたり¥95,000〜170,000。紅葉シーズンはKyotoの宿泊費が高くなりやすいです。"
        },
        transport: {
            ru: "В Kanazawa приезжай поездом, затем двигайся в сторону Kyoto. Между Kyoto и Nara удобно ездить обычным поездом на день. Если жильё в Kyoto дорогое, можно часть ночей провести в Osaka и ездить в Kyoto/Nara утром.",
            en: "Arrive in Kanazawa by train, then move toward Kyoto. Kyoto and Nara are easy by regular train for a day trip. If Kyoto hotels are expensive, stay some nights in Osaka and go to Kyoto/Nara in the morning.",
            jp: "Kanazawaへは電車で入り、その後Kyoto方面へ進みます。KyotoとNaraは普通電車で日帰りしやすいです。Kyotoの宿泊が高い時はOsakaに泊まって朝にKyoto/Naraへ行く方法もあります。"
        },
        advice: {
            ru: ["В сезон красных листьев бронируй жильё заранее.", "Утро лучше отдавать храмам и садам.", "Оставь время просто гулять по старым улицам."],
            en: ["Book hotels early in autumn foliage season.", "Use mornings for temples and gardens.", "Leave time just to wander old streets."],
            jp: ["紅葉シーズンは宿を早めに予約しましょう。", "朝はお寺や庭園に使うと良いです。", "古い道をただ歩く時間も残しましょう。"]
        }
    },
    {
        id: "grand-japan-14",
        category: "classic",
        icon: "🧭",
        days: 14,
        cityIds: ["tokyo", "hakone", "kyoto", "nara", "osaka", "hiroshima", "fukuoka"],
        title: {
            ru: "Большой маршрут по Японии — 14 дней",
            en: "Big Japan Route — 14 days",
            jp: "日本を大きく巡るルート — 14日間"
        },
        summary: {
            ru: "Большой маршрут для тех, кто хочет увидеть Tokyo, Fuji/онсэн, Kyoto, Nara, Osaka, Hiroshima и Fukuoka за одну поездку.",
            en: "A big route for Tokyo, Fuji/onsen, Kyoto, Nara, Osaka, Hiroshima, and Fukuoka in one trip.",
            jp: "Tokyo、Fuji/温泉、Kyoto、Nara、Osaka、Hiroshima、Fukuokaを1回で回る大きなルートです。"
        },
        tags: {
            ru: ["14 дней", "Большой маршрут", "Запад"],
            en: ["14 days", "Big route", "West"],
            jp: ["14日", "大きなルート", "西日本"]
        },
        highlights: {
            ru: ["Tokyo", "Kyoto + Osaka", "Hiroshima + Fukuoka"],
            en: ["Tokyo", "Kyoto + Osaka", "Hiroshima + Fukuoka"],
            jp: ["Tokyo", "Kyoto + Osaka", "Hiroshima + Fukuoka"]
        },
        plan: {
            ru: [
                { day: "День 1–3", text: "Tokyo — главные районы, шопинг, Asakusa, Shinjuku и вечерний город." },
                { day: "День 4", text: "Hakone или Fuji area — онсэн, озеро, вид на Fuji при хорошей погоде." },
                { day: "День 5–8", text: "Kyoto и Nara — храмы, старые улицы, Arashiyama и парк с оленями." },
                { day: "День 9–10", text: "Osaka — Dotonbori, Namba, еда и более живая городская атмосфера." },
                { day: "День 11–12", text: "Hiroshima и Miyajima — история, парк мира, остров и святилище." },
                { day: "День 13–14", text: "Fukuoka — Hakata ramen, yatai, Ohori Park и спокойный финал." }
            ],
            en: [
                { day: "Day 1–3", text: "Tokyo — main districts, shopping, Asakusa, Shinjuku, and evening city life." },
                { day: "Day 4", text: "Hakone or Fuji area — onsen, lake, and Fuji views in clear weather." },
                { day: "Day 5–8", text: "Kyoto and Nara — temples, old streets, Arashiyama, and deer park." },
                { day: "Day 9–10", text: "Osaka — Dotonbori, Namba, food, and a livelier city atmosphere." },
                { day: "Day 11–12", text: "Hiroshima and Miyajima — history, Peace Park, island, and shrine." },
                { day: "Day 13–14", text: "Fukuoka — Hakata ramen, yatai, Ohori Park, and a relaxed finish." }
            ],
            jp: [
                { day: "1〜3日目", text: "Tokyo — 主要エリア、買い物、Asakusa、Shinjuku、夜の街。" },
                { day: "4日目", text: "HakoneまたはFujiエリア — 温泉、湖、晴れた日のFuji。" },
                { day: "5〜8日目", text: "KyotoとNara — お寺、古い町並み、Arashiyama、鹿公園。" },
                { day: "9〜10日目", text: "Osaka — Dotonbori、Namba、食べ物、にぎやかな都会。" },
                { day: "11〜12日目", text: "HiroshimaとMiyajima — 歴史、平和公園、島、神社。" },
                { day: "13〜14日目", text: "Fukuoka — Hakata ramen、屋台、Ohori Park、ゆっくり締める。" }
            ]
        },
        tip: {
            ru: "Это уже насыщенный маршрут. Он подходит, если хочется увидеть много, но лучше не добавлять ещё города сверху.",
            en: "This is already a full route. It works if you want to see a lot, but avoid adding more cities on top.",
            jp: "かなり内容が多いルートです。たくさん見たい人向けですが、さらに都市を足しすぎない方が良いです。"
        },
        budget: {
            ru: "Ориентир без авиабилета: ¥220,000–380,000 на человека. Основная цена — переезды между регионами, жильё и питание на 2 недели.",
            en: "Rough cost without flights: ¥220,000–380,000 per person. Main costs are regional transfers, hotels, and two weeks of food.",
            jp: "航空券を除いた目安：1人あたり¥220,000〜380,000。主な費用は地域間移動、宿泊、2週間の食事です。"
        },
        transport: {
            ru: "Маршрут идёт по линии Tokyo → Hakone/Fuji → Kyoto/Nara → Osaka → Hiroshima → Fukuoka. Между большими городами удобнее shinkansen, а внутри Kansai и Fukuoka — обычные поезда и метро. Если вылетаешь из Fukuoka, не нужно возвращаться назад в Tokyo.",
            en: "The route follows Tokyo → Hakone/Fuji → Kyoto/Nara → Osaka → Hiroshima → Fukuoka. Use shinkansen between major cities, and regular trains/subway inside Kansai and Fukuoka. If you fly out of Fukuoka, you do not need to return to Tokyo.",
            jp: "Tokyo→Hakone/Fuji→Kyoto/Nara→Osaka→Hiroshima→Fukuokaの流れです。大都市間は新幹線、関西やFukuoka市内は在来線・地下鉄が便利です。Fukuokaから帰国できるならTokyoへ戻らなくて済みます。"
        },
        advice: {
            ru: ["Лучше лететь в Tokyo, а возвращаться из Fukuoka или Osaka.", "Оставь хотя бы один свободный полдень без планов.", "С таким маршрутом не стоит добавлять Hokkaido или Okinawa."],
            en: ["It is better to arrive in Tokyo and leave from Fukuoka or Osaka.", "Leave at least one free half-day without plans.", "With this route, do not add Hokkaido or Okinawa."],
            jp: ["Tokyoに到着し、FukuokaまたはOsakaから帰ると楽です。", "予定を入れない半日を最低1つ作ると安心です。", "このルートにHokkaidoやOkinawaまで足すのはおすすめしません。"]
        }
    }

];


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
            color: "#ef4444",
            weight: 5,
            opacity: 0.88,
            dashArray: "10 8",
            lineCap: "round",
            lineJoin: "round"
        }).addTo(routeMapLayer);
    }

    routeCities.forEach(function (city, index) {
        const marker = L.marker([city.lat, city.lng], {
            icon: createRouteNumberIcon(index),
            zIndexOffset: 900
        });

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
    const start = new Date(startInput.value + "T00:00:00");
    const end = new Date(endInput.value + "T00:00:00");
    const diff = Math.ceil((end - start) / 86400000);
    return Math.min(Math.max(diff || 7, 1), 30);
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
    const nights = Math.max(days - 1, 1);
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
            <b>${formatYenRange([perPersonMin, perPersonMax])}</b>
        </div>
        <div>
            <span>${t("tripPerDayLabel")}</span>
            <b>${formatYenRange([perDayMin, perDayMax])}</b>
        </div>
        <p>${t("tripBudgetTipText")}</p>
    `;
}

function updateTripBudgetSummary() {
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
    const days = getSelectedRouteDays();
    const flightRange = multiplyRange(getSelectedFlightRange(), travelers);
    const stayRange = getStayRange(days, travelers);
    const foodRange = getFoodRange(days, travelers);
    const transportRange = getTransportRange(days, travelers);
    const activitiesRange = getActivitiesRange(days, travelers);
    const extrasRange = getExtrasRange(days, travelers);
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

    const ids = ["tripOriginCountry", "tripOriginCity", "tripArrivalCity", "tripStartDate", "tripEndDate", "tripTravelers", "tripTravelStyle", "tripAccommodation", "tripTransportMode", "tripRouteSelect", "tripReserveSelect"];
    ids.forEach(function (id) {
        const element = document.getElementById(id);
        if (!element) {
            return;
        }
        element.addEventListener("change", function () {
            if (id === "tripOriginCountry") {
                const citySelect = document.getElementById("tripOriginCity");
                if (citySelect) {
                    citySelect.value = "";
                }
                renderTripBudgetOptions();
            }
            updateTripBudgetSummary();
        });
        element.addEventListener("input", updateTripBudgetSummary);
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
    "first-time-7": "ready-routes/first-time-7.webp", "golden-10": "ready-routes/golden-10.webp",
    "culture-kyoto-nara": "ready-routes/culture-kyoto-nara.webp", "food-night": "ready-routes/food-night.webp",
    "shopping-anime": "ready-routes/shopping-anime.webp", "fuji-onsen-nature": "ready-routes/fuji-onsen-nature.webp",
    "tokyo-hakone-slow": "hakone-card.webp", "kansai-short-3": "kyoto-card.webp",
    "kanazawa-crafts": "kanazawa-card.webp", "west-hiroshima-fukuoka": "hiroshima-card.webp",
    "hokkaido-sapporo-snow": "sapporo-card.webp", "okinawa-island-break": "okinawa-card.webp",
    "autumn-gardens": "kyoto-card.webp", "grand-japan-14": "ready-routes/golden-10.webp"
};
const expandedRouteSections = new Set(readyRoutes.map(route => route.id + ":plan"));
const routeVisualCopy = {
    ru: { budget: "Рассчитать поездку", budgetHint: "Перелёт и твои даты — в калькуляторе", flipOpen: "План и советы ↻", flipBack: "← К обложке" },
    en: { budget: "Calculate my trip", budgetHint: "Add flights and your dates in the calculator", flipOpen: "Plan & tips ↻", flipBack: "← Back to cover" },
    jp: { budget: "旅行費用を計算", budgetHint: "航空券と旅行日程は計算ツールで", flipOpen: "日程とヒント ↻", flipBack: "← 表面に戻る" }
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
                    <img class="route-cover-image" src="assets/images/travel/${routeCovers[route.id]}" alt="" width="${routeCovers[route.id].startsWith("ready-routes/") ? 1400 : 1200}" height="${routeCovers[route.id].startsWith("ready-routes/") ? 788 : 800}" loading="lazy" decoding="async">
                    <div class="route-cover-top">
                        <span class="route-pill"><span aria-hidden="true">${route.icon}</span> ${getRouteCategoryLabel(route.category)}</span>
                        <span class="route-pill">${routeDuration(route.days)}</span>
                        ${isMapActive ? '<span class="route-pill route-selected-pill">' + t("routeMapActiveBadge") + '</span>' : ""}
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
                        <button class="route-action route-action-primary" type="button" data-route-budget="${route.id}" aria-describedby="route-budget-hint-${route.id}">${visualText.budget}<span aria-hidden="true">↗</span></button>
                        <span class="route-budget-hint" id="route-budget-hint-${route.id}">${visualText.budgetHint}</span>
                        <button class="route-action" type="button" data-route-details="${route.id}" aria-controls="route-details-${route.id}" aria-expanded="${expanded}">${expanded ? visualText.flipBack : visualText.flipOpen}</button>
                        <button class="route-action route-map-btn" type="button" data-route-map="${route.id}" aria-pressed="${isMapActive}">${t(isMapActive ? "routeClearMapBtn" : "routeMapBtn")}</button>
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
        target.scrollIntoView({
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
    localStorage.setItem("customJapanPlaces", JSON.stringify(customPlaces));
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
    localStorage.setItem("japanPlaceStatuses", JSON.stringify(savedPlaceStatuses));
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

    japanMap = L.map("japanMap").setView([37.5, 137.5], 5);

    routeMapLayer = L.layerGroup().addTo(japanMap);
    cityPlaceLayer = L.layerGroup().addTo(japanMap);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "© OpenStreetMap contributors"
    }).addTo(japanMap);

    cities.forEach(function (city) {
        const marker = L.marker([city.lat, city.lng]).addTo(japanMap);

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
