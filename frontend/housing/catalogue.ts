import type {HousingExample,HousingPlatform,HousingMethod,LocalizedHousing} from './data-contract';
/** Original editorial snapshot, not live inventory or a housing offer. */
export const checked = "2026-09-13";
export const statisticsUrl = "https://www.studyinjapan.go.jp/en/life/accomodation/";
export const regions:Record<string,readonly [number,string,string]> = {
    tokyo: [57000, "Tokyo", "東京"], hokkaido: [34000, "Hokkaido", "北海道"],
    tohoku: [26000, "Tohoku", "東北"], kanto: [51000, "Kanto", "関東"],
    chubu: [30000, "Chubu", "中部"], kinki: [40000, "Kinki", "近畿"],
    chugoku: [26000, "Chugoku", "中国地方"], kyushu: [29000, "Kyushu", "九州"]
};
export const cityRegions:Record<string,string> = { Tokyo: "tokyo", Kyoto: "kinki", Osaka: "kinki", Fukuoka: "kyushu", Sapporo: "hokkaido", Nagoya: "chubu", Nagano: "chubu", Aichi: "chubu", Okazaki: "chubu", Yokohama: "kanto", Kobe: "kinki", Nara: "kinki", Shiga: "kinki", Hyogo: "kinki", Chiba: "kanto", Saitama: "kanto", Sendai: "tohoku", Hiroshima: "chugoku" };
// Kumamoto is a supported work destination; no borrowed student/rental figure.
export const cities = [...Object.keys(cityRegions), "Okinawa", "Kumamoto"].sort();
const apartment = (city:string, low:number, high:number, area:LocalizedHousing, url:string, method:HousingMethod):HousingExample => ({ id: `${city.toLowerCase()}-apartment`, city, type: "apartment", low, high, area, url, method, utilities: null, checked });
export const examples:HousingExample[] = [
    apartment("Tokyo", 129100, 132000, ["Синдзюку · 1R / 1K", "Shinjuku · 1R / 1K", "新宿区 · 1R / 1K"], "https://www.homes.co.jp/chintai/tokyo/shinjuku-city/price/", "homes"),
    apartment("Kyoto", 42500, 68800, ["Районы Киото · 1R", "Kyoto wards · 1R", "京都市の各区 · 1R"], "https://www.chintai.net/kyoto/area/26100/rent/1r/", "wards"),
    apartment("Osaka", 63000, 63000, ["Осака · 1R", "Osaka · 1R", "大阪市 · 1R"], "https://realestate.yahoo.co.jp/rent/search/06/27/271/theme/152/", "yahoo"),
    apartment("Fukuoka", 47500, 76500, ["Районы Фукуоки · 1R", "Fukuoka wards · 1R", "福岡市の各区 · 1R"], "https://www.chintai.net/fukuoka/area/40130/rent/1r/", "wards"),
    apartment("Sapporo", 27000, 40000, ["Районы Саппоро · 1R", "Sapporo wards · 1R", "札幌市の各区 · 1R"], "https://www.chintai.net/hokkaido/area/01100/rent/1r/", "wards"),
    apartment("Okinawa", 57800, 68600, ["Наха · 1R / 1K, не вся Окинава", "Naha · 1R / 1K, not all Okinawa", "那覇市 · 1R / 1K（沖縄全域ではありません）"], "https://www.homes.co.jp/chintai/okinawa/naha-city/price/", "homes"),
    { id: "kyoto-share", city: "Kyoto", type: "share", low: 64000, high: 64000, utilities: 13000, area: ["BORDERLESS HOUSE Kyoto-Kinugasa · 2K-1", "BORDERLESS HOUSE Kyoto-Kinugasa · 2K-1", "BORDERLESS HOUSE 京都衣笠 · 2K-1"], url: "https://www.borderless-house.com/jp/sharehouse/kyoto_kinugasa/", method: "room", checked },
    { id: "tokyo-share", city: "Tokyo", type: "share", low: 65000, high: 65000, utilities: 13000, area: ["BORDERLESS HOUSE Kikukawa1 · 2A-1", "BORDERLESS HOUSE Kikukawa1 · 2A-1", "BORDERLESS HOUSE 菊川1 · 2A-1"], url: "https://borderless-house.com/jp/sharehouse/kikukawa/", method: "room", checked },
    ...([["Tokyo", 55000], ["Kyoto", 53000], ["Osaka", 100000], ["Nagano", 32000]] as const).map(([city, low]):HousingExample => ({ id: `${city.toLowerCase()}-isi-dorm`, city, type: "dorm", low, high: null, utilities: null, area: ["Общежития ISI · цена от", "ISI student housing · starting rate", "ISI学生寮 · 最低表示料金"], school: "ISI Japanese Language School", url: "https://www.isi-education.com/school/accommodation/", method: "school", checked }))
];
export const platforms:HousingPlatform[] = [
    { name: "Oakhouse", kind: "operator", cities: ["Tokyo", "Kyoto", "Osaka", "Fukuoka", "Yokohama", "Kobe", "Aichi", "Chiba", "Saitama", "Hyogo"], url: "https://www.oakhouse.jp/eng", checked },
    { name: "Sakura House", kind: "operator", cities: ["Tokyo", "Kyoto"], url: "https://www.sakura-house.com/", checked },
    { name: "Real Estate Japan", kind: "portal", cities: ["Kyoto"], url: "https://realestate.co.jp/en/rent/kyoto", checked }
];
export const planningSources = Object.freeze({
    utilities: { name: "JASSO · 2023", url: "https://www.studyinjapan.go.jp/en/life/cost-of-living/" },
    internet: { name: "SoftBank · Internet", url: "https://www.softbank.jp/en/internet/" },
    management: { name: "HOME’S · 管理費", url: "https://www.homes.co.jp/cont/money/money_00205/" },
    fees: { name: "HOME’S · 初期費用", url: "https://www.homes.co.jp/cont/rent/rent_01089/" },
    share: { name: "BORDERLESS HOUSE · Japan FAQ", url: "https://www.borderless-house.com/jp/sharehouse/kyoto_kinugasa/" },
    dorm: { name: "ISI · Tokyo accommodation fees", url: "https://www.isi-education.com/application/fee/accommodation-fee-tokyo" }
});
