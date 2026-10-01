/* Editorial snapshot, not a live inventory or an offer. See docs/HOUSING_DATA.md. */
(function (root) {
    "use strict";
    const checked = "2026-09-13";
    const statisticsUrl = "https://www.studyinjapan.go.jp/en/life/accomodation/";
    const regions = {
        tokyo: [57000, "Tokyo", "東京"], hokkaido: [34000, "Hokkaido", "北海道"],
        tohoku: [26000, "Tohoku", "東北"], kanto: [51000, "Kanto", "関東"],
        chubu: [30000, "Chubu", "中部"], kinki: [40000, "Kinki", "近畿"],
        chugoku: [26000, "Chugoku", "中国地方"], kyushu: [29000, "Kyushu", "九州"]
    };
    const cityRegions = { Tokyo: "tokyo", Kyoto: "kinki", Osaka: "kinki", Fukuoka: "kyushu", Sapporo: "hokkaido", Nagoya: "chubu", Nagano: "chubu", Aichi: "chubu", Okazaki: "chubu", Yokohama: "kanto", Kobe: "kinki", Nara: "kinki", Shiga: "kinki", Hyogo: "kinki", Chiba: "kanto", Saitama: "kanto", Sendai: "tohoku", Hiroshima: "chugoku" };
    // Kumamoto is a supported work destination; no borrowed student/rental figure.
    const cities = [...Object.keys(cityRegions), "Okinawa", "Kumamoto"].sort();
    const cityKey = value => cities.find(city => city.toLowerCase() === String(value || "").trim().toLowerCase()) || "";
    const apartment = (city, low, high, area, url, method) => ({ id: `${city.toLowerCase()}-apartment`, city, type: "apartment", low, high, area, url, method, utilities: null, checked });
    const examples = [
        apartment("Tokyo", 129100, 132000, ["Синдзюку · 1R / 1K", "Shinjuku · 1R / 1K", "新宿区 · 1R / 1K"], "https://www.homes.co.jp/chintai/tokyo/shinjuku-city/price/", "homes"),
        apartment("Kyoto", 42500, 68800, ["Районы Киото · 1R", "Kyoto wards · 1R", "京都市の各区 · 1R"], "https://www.chintai.net/kyoto/area/26100/rent/1r/", "wards"),
        apartment("Osaka", 63000, 63000, ["Осака · 1R", "Osaka · 1R", "大阪市 · 1R"], "https://realestate.yahoo.co.jp/rent/search/06/27/271/theme/152/", "yahoo"),
        apartment("Fukuoka", 47500, 76500, ["Районы Фукуоки · 1R", "Fukuoka wards · 1R", "福岡市の各区 · 1R"], "https://www.chintai.net/fukuoka/area/40130/rent/1r/", "wards"),
        apartment("Sapporo", 27000, 40000, ["Районы Саппоро · 1R", "Sapporo wards · 1R", "札幌市の各区 · 1R"], "https://www.chintai.net/hokkaido/area/01100/rent/1r/", "wards"),
        apartment("Okinawa", 57800, 68600, ["Наха · 1R / 1K, не вся Окинава", "Naha · 1R / 1K, not all Okinawa", "那覇市 · 1R / 1K（沖縄全域ではありません）"], "https://www.homes.co.jp/chintai/okinawa/naha-city/price/", "homes"),
        { id: "kyoto-share", city: "Kyoto", type: "share", low: 64000, high: 64000, utilities: 13000, area: ["BORDERLESS HOUSE Kyoto-Kinugasa · 2K-1", "BORDERLESS HOUSE Kyoto-Kinugasa · 2K-1", "BORDERLESS HOUSE 京都衣笠 · 2K-1"], url: "https://www.borderless-house.com/jp/sharehouse/kyoto_kinugasa/", method: "room", checked },
        { id: "tokyo-share", city: "Tokyo", type: "share", low: 65000, high: 65000, utilities: 13000, area: ["BORDERLESS HOUSE Kikukawa1 · 2A-1", "BORDERLESS HOUSE Kikukawa1 · 2A-1", "BORDERLESS HOUSE 菊川1 · 2A-1"], url: "https://borderless-house.com/jp/sharehouse/kikukawa/", method: "room", checked },
        ...[["Tokyo", 55000], ["Kyoto", 53000], ["Osaka", 100000], ["Nagano", 32000]].map(([city, low]) => ({ id: `${city.toLowerCase()}-isi-dorm`, city, type: "dorm", low, high: null, utilities: null, area: ["Общежития ISI · цена от", "ISI student housing · starting rate", "ISI学生寮 · 最低表示料金"], school: "ISI Japanese Language School", url: "https://www.isi-education.com/school/accommodation/", method: "school", checked }))
    ];
    const platforms = [
        { name: "Oakhouse", kind: "operator", cities: ["Tokyo", "Kyoto", "Osaka", "Fukuoka", "Yokohama", "Kobe", "Aichi", "Chiba", "Saitama", "Hyogo"], url: "https://www.oakhouse.jp/eng", checked },
        { name: "Sakura House", kind: "operator", cities: ["Tokyo", "Kyoto"], url: "https://www.sakura-house.com/", checked },
        { name: "Real Estate Japan", kind: "portal", cities: ["Kyoto"], url: "https://realestate.co.jp/en/rent/kyoto", checked }
    ];
    function get(city, school = "") {
        const key = cityKey(city), region = regions[cityRegions[key]];
        return { city: key, statistic: region ? { amount: region[0], area: region[1], ja: region[2], year: 2023, checked, url: statisticsUrl } : null,
            examples: examples.filter(item => item.city === key).map(item => ({ ...item, applicable: !item.school || item.school === school })),
            platforms: platforms.filter(item => item.cities.includes(key)) };
    }
    const money = value => ["number", "string"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000000 ? Number(value) : null;
    const planningSources = Object.freeze({
        utilities: { name: "JASSO · 2023", url: "https://www.studyinjapan.go.jp/en/life/cost-of-living/" },
        internet: { name: "SoftBank · Internet", url: "https://www.softbank.jp/en/internet/" },
        management: { name: "HOME’S · 管理費", url: "https://www.homes.co.jp/cont/money/money_00205/" },
        fees: { name: "HOME’S · 初期費用", url: "https://www.homes.co.jp/cont/rent/rent_01089/" },
        share: { name: "BORDERLESS HOUSE · Japan FAQ", url: "https://www.borderless-house.com/jp/sharehouse/kyoto_kinugasa/" },
        dorm: { name: "ISI · Tokyo accommodation fees", url: "https://www.isi-education.com/application/fee/accommodation-fee-tokyo" }
    });
    // Planning scenarios, NOT city statistics or a quote from the selected school.
    // Keep rent/advance rent and the deposit outside one-off fees to avoid double counting.
    function planning({ type, rent, city, school } = {}) {
        if (!["apartment", "share", "dorm"].includes(type)) return null;
        const r = money(rent), band = (low, high, basis) => ({ low, high, value: Math.ceil((low + high) / 2), basis });
        const item = get(city, school).examples.find(value => value.type === type && value.applicable);
        let costs, sources;
        if (type === "apartment") {
            costs = {
                utilities: band(12000, 18000, "utilitiesPlan"),
                management: r === null ? null : band(Math.ceil(r * .05), Math.ceil(r * .10), "managementPlan"),
                fees: r === null ? null : band(Math.ceil(r * 2.6) + 75000, Math.ceil(r * 3.1) + 140000, "feesPlan"),
                deposit: r === null ? null : band(r, r * 2, "depositPlan")
            };
            sources = ["utilities", "internet", "management", "fees"];
        } else if (type === "share") {
            costs = {
                utilities: band(item?.utilities ?? 13000, item?.utilities ?? 13000, item ? "roomUtilities" : "shareUtilities"),
                management: band(0, 0, "shareIncluded"),
                fees: band(45000, 57000, "shareFees"),
                deposit: band(0, 0, "shareDeposit")
            };
            sources = ["share"];
        } else {
            costs = {
                utilities: band(0, 18000, "dormUtilities"),
                management: band(0, 0, "dormManagement"),
                fees: band(80000, 90000, "dormFees"),
                deposit: r === null ? null : band(0, r, "dormDeposit")
            };
            sources = ["utilities", "internet", "dorm"];
        }
        return { type, rent: r, costs, sources: sources.map(key => planningSources[key]), checked };
    }
    function planningTotal(plan, months) {
        if (!plan || plan.rent === null || Object.values(plan.costs).some(cost => !cost)) return null;
        const results = ["low", "high"].map(edge => calculate({ months, rent: plan.rent, ...Object.fromEntries(Object.entries(plan.costs).map(([key, value]) => [key, value[edge]])) }));
        if (results.some(result => !result?.complete)) return null;
        return Object.fromEntries(["monthly", "upfront", "total"].map(key => [key, { low: results[0][key], high: results[1][key] }]));
    }
    function calculate(values) {
        const months = Number(values.months);
        if (!Number.isInteger(months) || months < 1 || months > 72) return null;
        const rent = money(values.rent), utilities = money(values.utilities), management = money(values.management), fees = money(values.fees), deposit = money(values.deposit);
        const missing = Object.entries({ rent, utilities, management, fees, deposit }).filter(([, value]) => value === null).map(([key]) => key);
        const monthly = rent === null || utilities === null || management === null ? null : rent + utilities + management;
        const subtotal = ((rent ?? 0) + (utilities ?? 0) + (management ?? 0)) * months + (fees ?? 0) + (deposit ?? 0);
        return { months, missing, monthly, subtotal, complete: !missing.length, total: missing.length ? null : subtotal,
            upfront: missing.length ? null : monthly + fees + deposit };
    }
    function reference(value, state) {
        const item = examples.find(item => item.id === value?.id && item.city === cityKey(state.city) && item.type === state.housing);
        if (!item || money(state.rent) === null || money(value?.rent) !== money(state.rent)) return null;
        return { id: item.id, rent: money(state.rent), checked: item.checked };
    }
    root.JSGHousingData = Object.freeze({ get, cities, cityKey, calculate, reference, money, planning, planningTotal, checked, statisticsUrl });
})(globalThis);
