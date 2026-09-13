/* Shared planning assumptions from the existing travel calculator; not live prices. */
(function (root) {
"use strict";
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
root.JSGTripRates = Object.freeze({ origins: tripFlightOrigins, arrivals: tripArrivalCities, styles: tripBudgetProfiles, housing: tripAccommodationProfiles, transport: tripTransportProfiles, cityMultipliers: tripArrivalCostMultipliers });
})(window);
