import type {Language} from '../lib/preferences';
import type {BrowserImport} from './auth-contract';
import {authRecord} from './auth-contract';
const record=(value:unknown)=>authRecord(value)?value:{};
export function localImportData(readLocalJson:(key:string,fallback:unknown)=>unknown,currentLanguage:Language,accountT:(key:string)=>string):BrowserImport {
    const saved:Record<string,unknown>[] = [];
    const favorites = readLocalJson("japanFavoriteInstitutions", []);
    if (Array.isArray(favorites)) {
        favorites.forEach((value:unknown) => {
            const school=record(value);
            if (!school?.name) return;
            saved.push({
                itemType: "school",
                itemKey: `${school.type || "school"}:${school.name}`.slice(0, 160),
                title: String(school.name).slice(0, 180),
                metadata: { type: school.type || "", city: school.city || "", url: school.url || "" }
            });
        });
    }

    const study = record(readLocalJson("jsgSelectedStudyOption", null));
    if (study?.title || study?.name) {
        saved.push({
            itemType: "study",
            itemKey: String(study.id || `${study.type || "study"}:${study.name || study.title}`).slice(0, 160),
            title: String(study.title || study.name).slice(0, 180),
            metadata: { type: study.type || "", city: study.cityText || study.city || "", annualCost: study.annualCost ?? null, url: study.url || "" }
        });
    }

    const cityNames:Record<string,string> = {
        tokyo: "Tokyo", kyoto: "Kyoto", osaka: "Osaka", sapporo: "Sapporo", fukuoka: "Fukuoka",
        naha: "Okinawa / Naha", hiroshima: "Hiroshima", nara: "Nara", kanazawa: "Kanazawa", hakone: "Hakone"
    };
    const statuses = readLocalJson("japanPlaceStatuses", {});
    if (statuses && typeof statuses === "object" && !Array.isArray(statuses)) {
        Object.entries(statuses).forEach(([cityId, status]) => {
            if (!status || status === "none") return;
            saved.push({
                itemType: "city",
                itemKey: cityId.slice(0, 160),
                title: (cityNames[cityId] || cityId).slice(0, 180),
                metadata: { status }
            });
        });
    }

    const customPlaces = readLocalJson("customJapanPlaces", []);
    if (Array.isArray(customPlaces)) {
        customPlaces.forEach((value:unknown) => {
            const place=record(value);
            if (!place?.id) return;
            saved.push({
                itemType: "place",
                itemKey: String(place.id).slice(0, 160),
                title: String(place.name && place.name !== "__custom_default__" ? place.name : accountT("savedTypePlace")).slice(0, 180),
                metadata: { note: place.note || "", status: place.status || "", lat: place.lat, lng: place.lng }
            });
        });
    }

    const arrivalTitles = {
        ru: {
            "zairyu-card": "Проверить Residence Card", "address-registration": "Зарегистрировать адрес в мэрии",
            "health-insurance": "Оформить национальную страховку", "my-number": "Получить My Number",
            "pension-exemption": "Подать на студенческую льготу по пенсии", "work-permit": "Проверить разрешение на подработку",
            "phone-bank": "Оформить телефон и банковский счёт", "life-rules": "Разобраться с правилами жилья и мусора"
        },
        en: {
            "zairyu-card": "Check your Residence Card", "address-registration": "Register your address at city hall",
            "health-insurance": "Join National Health Insurance", "my-number": "Receive your My Number",
            "pension-exemption": "Apply for the pension student special payment system", "work-permit": "Check part-time work permission",
            "phone-bank": "Set up a phone and bank account", "life-rules": "Learn housing and garbage rules"
        },
        jp: {
            "zairyu-card": "在留カードを確認する", "address-registration": "市役所で住所登録をする",
            "health-insurance": "国民健康保険に入る", "my-number": "マイナンバーを受け取る",
            "pension-exemption": "年金の学生納付特例を申請する", "work-permit": "アルバイト許可を確認する",
            "phone-bank": "携帯電話と銀行口座を準備する", "life-rules": "住居とゴミ出しのルールを確認する"
        }
    };
    const doneArrivalIds = readLocalJson("jsgArrivalChecklistV1", []);
    const doneSet = new Set(Array.isArray(doneArrivalIds) ? doneArrivalIds : []);
    const titles = arrivalTitles[currentLanguage] || arrivalTitles.ru;
    const tasks = doneSet.size
        ? Object.entries(titles).map(([itemKey, title]) => ({ category: "arrival", itemKey, title, completed: doneSet.has(itemKey), dueDate: null }))
        : [];

    const uniqueSaved = [...new Map(saved.map((item) => [`${item.itemType}:${item.itemKey}`, item])).values()];
    return { saved: uniqueSaved, tasks };
}
