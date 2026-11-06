import {createMoveEditorial} from './editorial-data';
import type {Language} from '../route/languages';
import type {MoveModels,MoveModelPorts,Institution,InstitutionText,ListedInstitution,RequirementItem,FilterOption,InstitutionType,WorkPath} from './types';
/** Read-only native catalogue projections. The live catalogues, profiles,
 * programme list and study-navigation service remain their canonical owners. */
export function createMoveModel(window:MoveModels,ports:MoveModelPorts){
 const editorial=createMoveEditorial(ports.initialLanguage),{workPathData,workPathDataByLang,workGlossaryByLang,requirementI18nByLang,studyGlossaryByLang}=editorial;
 const institutionI18n:Readonly<Partial<Record<Language,Readonly<Record<string,InstitutionText>>>>>=editorial.institutionI18n;
 const institutionFieldFilters:Readonly<Record<InstitutionType,readonly FilterOption[]>>=editorial.institutionFieldFilters;
 const institutionLevelFilters:readonly FilterOption[]=editorial.institutionLevelFilters,institutionExtraFilters:readonly FilterOption[]=editorial.institutionExtraFilters;
 const moveData=window.JSGGuideCatalog.study,JSGStudyContext=window.JSGStudyContext,institutionFilterState=ports.state,context=ports.context;
 const getInstitutionFilterLanguage=ports.language,getWorkLanguage=ports.language;
 const t=(key:string)=>window.appI18n?window.appI18n.t(key):key;
 const currentStudyContext=()=>JSGStudyContext.normalize({...context(),city:institutionFilterState.city,teaching:institutionFilterState.teaching});
 const isLanguagePreparation=(type:string)=>JSGStudyContext.languageFirst(type,context().path);
 const institutionEnglishMode=(type:string)=>institutionFilterState.teaching==='english'&&!isLanguagePreparation(type);
 const studyContextCopy=()=>JSGStudyContext.labels[ports.language()];
 const normalizeInstitutionText=(value:unknown)=>String(value||'').toLowerCase();
function getFallbackStudyCost(type:string) {
    const map:Record<string,number> = {
        language: 850000,
        university: 900000,
        college: 1050000
    };

    return map[type] || 800000;
}

function getAnnualStudyCost(type:string, school:Institution|undefined) {
    // Editorial examples must not be saved as a confirmed annual invoice.
    if (window.JSGInstitutionData?.get(school?.name)) return null;
    const rawCost = school && school.cost ? school.cost : "";
    const parsed = parseInstitutionCostValue(rawCost);

    if (Number.isFinite(parsed) && parsed >= 300000) {
        return parsed;
    }

    return getFallbackStudyCost(type);
}

function getPrimaryInstitutionCity(cityText:unknown) {
    return String(cityText || "")
        .split("/")
        .map(function (item) {
            return item.trim();
        })
        .filter(Boolean)[0] || "";
}

function getMoveResultTitleKey(type:string) {
    if (type === "language") {
        return "moveResultLanguageTitle";
    }

    if (type === "university") {
        return "moveResultUniversityTitle";
    }

    if (type === "college") {
        return "moveResultCollegeTitle";
    }

    return "moveResultTitle";
}

function getMoveResultTextKey(type:string) {
    if (type === "language") {
        return "moveResultLanguageText";
    }

    if (type === "university") {
        return "moveResultUniversityText";
    }

    if (type === "college") {
        return "moveResultCollegeText";
    }

    return "moveResultText";
}

function getInstitutionTypeLabel(type:string) {
    if (type === "language") {
        return t("typeLanguage");
    }

    if (type === "university") {
        return t("typeUniversity");
    }

    if (type === "college") {
        return t("typeCollege");
    }

    return t("typeDefault");
}

function getRequirementInfo(item:string|RequirementItem):RequirementItem;
function getRequirementInfo(item:null|undefined):{title:null|undefined;description:string;bullets:readonly string[]};
function getRequirementInfo(item:string|RequirementItem|null|undefined):{title:string|null|undefined;description:string;bullets:readonly string[]} {
    if (item && typeof item === "object") {
        return item;
    }

    const text = String(item || "").toLowerCase();

    if (text.includes("паспорт")) {
        return {
            title: "Паспорт",
            description: "Нужен действующий заграничный паспорт. Обычный внутренний паспорт России для поступления и визы не подходит.",
            bullets: [
                "Паспорт не должен быть просрочен.",
                "Лучше, чтобы срок действия был минимум на 2–3 года вперёд.",
                "Если паспорт скоро заканчивается, лучше сначала сделать новый.",
                "Имя и фамилия во всех документах должны совпадать с паспортом.",
                "Скан паспорта должен быть чётким: страница с фото, номером и датой окончания."
            ]
        };
    }

    if (text.includes("фото")) {
        return {
            title: "Фото",
            description: "Фото обычно нужно для анкеты школы, COE и визовых документов.",
            bullets: [
                "Обычно требуется фото 3×4 см или 4×3 см, но точный размер нужно проверить у школы.",
                "Фон чаще всего белый или светлый.",
                "Лицо должно быть видно полностью, без маски, шапки и тёмных очков.",
                "Фото должно быть свежим, обычно сделанным в последние 3 месяца.",
                "Лучше сразу сделать цифровую версию и несколько бумажных копий."
            ]
        };
    }

    if (text.includes("анкета")) {
        return {
            title: "Анкета школы",
            description: "Анкета — это форма, которую даёт сама школа. Её нельзя заполнить просто наугад, потому что у каждой школы свой формат.",
            bullets: [
                "Анкету обычно отправляет школа после первичной консультации.",
                "В ней указывают личные данные, образование, историю работы, цель обучения и финансового спонсора.",
                "Важно писать информацию точно так же, как в официальных документах.",
                "Ошибки в датах учёбы, работы или адресах могут вызвать вопросы при подаче на COE.",
                "Лучше заполнять анкету вместе со школой или консультантом."
            ]
        };
    }

    if (text.includes("мотивацион")) {
        return {
            title: "Мотивационное письмо",
            description: "Это объяснение, зачем человек хочет учиться в Японии и почему выбрал именно этот путь.",
            bullets: [
                "Нужно кратко объяснить, почему выбрана Япония.",
                "Нужно написать, зачем нужен японский язык или выбранная программа.",
                "Важно показать логичный план: учёба → дальнейшее поступление / работа / карьера.",
                "Не стоит писать слишком общие фразы вроде «люблю аниме и хочу жить в Японии».",
                "Лучше связать цель с будущей профессией, образованием или карьерой."
            ]
        };
    }

    if (!text.includes("японской языковой школы") && (text.includes("окончании") || text.includes("12 лет") || text.includes("аттестат") || text.includes("диплом"))) {
        return {
            title: "Документ об образовании",
            description: "Нужно подтвердить, что у человека есть достаточное образование для поступления.",
            bullets: [
                "Для языковой школы обычно нужен аттестат, диплом колледжа или диплом университета.",
                "Для университета и 専門学校 часто важно подтвердить минимум 12 лет образования.",
                "Документ должен быть читаемым и официальным.",
                "Иногда нужен перевод на японский или английский.",
                "Если документы из России, лучше заранее уточнить у школы, нужен ли нотариальный перевод."
            ]
        };
    }

    if (text.includes("оценки") || text.includes("выписка")) {
        return {
            title: "Оценки / выписка оценок",
            description: "Это документ, где указаны предметы и оценки за период обучения.",
            bullets: [
                "Чаще всего нужен для университета или колледжа.",
                "Может потребоваться перевод на английский или японский.",
                "Оценки должны совпадать с официальным документом учебного заведения.",
                "Для сильных университетов оценки могут сильно влиять на отбор.",
                "Лучше подготовить документ заранее, потому что получение справки может занять время."
            ]
        };
    }

    if (text.includes("перевод документов")) {
        return {
            title: "Перевод документов",
            description: "Многие школы и университеты требуют перевод русских документов на японский или английский язык.",
            bullets: [
                "Нужно уточнять язык перевода у конкретной школы.",
                "Иногда достаточно обычного перевода, иногда нужен официальный или нотариальный.",
                "Имена, даты и названия учебных заведений должны быть переведены одинаково во всех документах.",
                "Лучше не переводить важные документы через автоматический переводчик без проверки.",
                "Сканы перевода должны быть чёткими и полными."
            ]
        };
    }

    if (text.includes("рекомендатель")) {
        return {
            title: "Рекомендательные письма",
            description: "Некоторые университеты требуют письмо от преподавателя, директора, научного руководителя или работодателя.",
            bullets: [
                "Чаще всего нужны для университетов, особенно для программ на английском.",
                "Письмо должно объяснять сильные стороны кандидата.",
                "Лучше брать письмо у человека, который действительно знает кандидата.",
                "Иногда письмо нужно отправлять напрямую через систему университета.",
                "Нужно заранее попросить преподавателя, потому что подготовка занимает время."
            ]
        };
    }

    if (text.includes("справка из банка")) {
        return {
            title: "Справка из банка",
            description: "Справка из банка показывает, что у студента или спонсора есть деньги на оплату учёбы и жизни в Японии.",
            bullets: [
                "Справка должна быть свежей, обычно не старше 1–3 месяцев.",
                "Сумма должна покрывать обучение и проживание.",
                "Лучше иметь запас, а не минимальную сумму.",
                "Имя владельца счёта должно совпадать со спонсором или студентом.",
                "Если спонсор — отец, мать или родственник, нужно подтвердить связь документами."
            ]
        };
    }

    if (text.includes("доход")) {
        return {
            title: "Документы о доходах спонсора",
            description: "Эти документы показывают, откуда у спонсора деньги и может ли он реально оплачивать обучение.",
            bullets: [
                "Может понадобиться справка с работы.",
                "Может понадобиться справка о зарплате или налоговые документы.",
                "Если спонсор предприниматель, могут потребоваться документы о бизнесе.",
                "Доходы должны выглядеть логично по сравнению с суммой на счёте.",
                "Если денег много, но доход маленький, могут попросить объяснение происхождения денег."
            ]
        };
    }

    if (text.includes("происхождения денег")) {
        return {
            title: "Объяснение происхождения денег",
            description: "Это объяснение, откуда появились деньги на счёте: зарплата, накопления, продажа имущества, помощь семьи и так далее.",
            bullets: [
                "Нужно, если сумма на счёте большая или появилась недавно.",
                "Объяснение должно быть логичным и правдоподобным.",
                "Иногда нужны дополнительные документы: договор продажи, справка о доходах, налоговые документы.",
                "Лучше не делать резкие крупные переводы перед подачей без объяснения.",
                "Школа может попросить расписать финансовую ситуацию подробнее."
            ]
        };
    }

    if (!text.includes("eju") && !text.includes("bjt") && (text.includes("jlpt") || text.includes("n5") || text.includes("n4") || text.includes("n3") || text.includes("n2") || text.includes("n1"))) {
        return {
            title: "Японский язык / JLPT",
            description: "Требования к японскому зависят от пути: языковая школа, университет или 専門学校.",
            bullets: [
                "Для языковой школы JLPT часто не обязателен, но N5–N4 помогает.",
                "Для 専門学校 лучше иметь N2, даже если формально принимают с N3.",
                "Для университета на японском часто нужен N2–N1 или EJU.",
                "Сертификат JLPT повышает доверие к заявке.",
                "Если сертификата нет, иногда можно показать справку об изучении японского."
            ]
        };
    }

    if (text.includes("eju") || text.includes("bjt")) {
        return {
            title: "EJU / BJT",
            description: "Это альтернативные экзамены, которые иногда принимают университеты и 専門学校.",
            bullets: [
                "EJU часто нужен для поступления в японские университеты.",
                "Для 専門学校 иногда принимают результат EJU по японскому языку от 200 баллов.",
                "BJT иногда принимают как подтверждение делового японского.",
                "Точные требования зависят от конкретной школы.",
                "Перед подготовкой нужно проверить, какой экзамен принимает выбранное учебное заведение."
            ]
        };
    }

    if (text.includes("toefl") || text.includes("ielts") || text.includes("duolingo") || text.includes("sat") || text.includes("act") || text.includes("ib") || text.includes("a-level")) {
        return {
            title: "Экзамены для программ на английском",
            description: "Для программ на английском языке японский может быть не нужен на входе, но часто нужны экзамены по английскому и академические документы.",
            bullets: [
                "Чаще всего требуют TOEFL или IELTS.",
                "Некоторые университеты принимают Duolingo.",
                "Сильные университеты могут просить SAT, ACT, IB или A-Level.",
                "Минимальный балл зависит от университета и программы.",
                "Даже если учёба на английском, японский всё равно нужен для жизни и подработки."
            ]
        };
    }

    if (text.includes("японской языковой школы")) {
        return {
            title: "Справка из японской языковой школы",
            description: "Если человек уже учится в Японии, колледж или университет может попросить документы из языковой школы.",
            bullets: [
                "Обычно нужна справка об обучении.",
                "Может понадобиться справка о посещаемости.",
                "Может понадобиться выписка оценок.",
                "Плохая посещаемость может повлиять на поступление и визу.",
                "Лучше заранее попросить школу подготовить документы."
            ]
        };
    }

    if (text.includes("посещаемость")) {
        return {
            title: "Посещаемость",
            description: "Посещаемость очень важна, если человек уже учится в Японии в языковой школе.",
            bullets: [
                "Для поступления лучше держать посещаемость 90% и выше.",
                "Низкая посещаемость может вызвать вопросы у колледжа или иммиграции.",
                "Даже если оценки хорошие, плохая посещаемость выглядит плохо.",
                "Если были пропуски по болезни, лучше иметь подтверждение.",
                "Посещаемость влияет не только на поступление, но и на продление визы."
            ]
        };
    }

    if (text.includes("собеседование")) {
        return {
            title: "Собеседование",
            description: "Собеседование нужно, чтобы проверить мотивацию, японский язык и понимание выбранного направления.",
            bullets: [
                "Чаще всего спрашивают, почему выбрал Японию.",
                "Могут спросить, почему выбрал именно эту школу.",
                "Могут спросить, кем хочешь работать после выпуска.",
                "Для 専門学校 важно объяснить интерес к специальности.",
                "Лучше подготовить ответы простым и понятным японским."
            ]
        };
    }

    if (text.includes("финансовые документы")) {
        return {
            title: "Финансовые документы",
            description: "Финансовые документы подтверждают, что студент сможет оплатить учёбу и жизнь.",
            bullets: [
                "Обычно нужна справка из банка.",
                "Могут понадобиться документы о доходах спонсора.",
                "Могут попросить объяснение происхождения денег.",
                "Сумма зависит от школы, города и срока обучения.",
                "Лучше иметь финансовый запас, а не показывать минимальную сумму."
            ]
        };
    }

    if (text.includes("coe")) {
        return {
            title: "COE",
            description: "COE — это документ, который нужен для получения студенческой визы.",
            bullets: [
                "Обычно учебное заведение подаёт документы на COE в Японии.",
                "Студент собирает документы и отправляет их школе.",
                "После получения COE можно подаваться на визу в посольстве или консульстве.",
                "COE не является визой, это основание для получения визы.",
                "Ошибки в документах могут задержать получение COE."
            ]
        };
    }

    if (text.includes("визы") || text.includes("виза")) {
        return {
            title: "Студенческая виза",
            description: "Студенческая виза позволяет учиться в Японии. Обычно её оформляют после получения COE.",
            bullets: [
                "Сначала школа или университет помогает получить COE.",
                "После COE нужно подать документы на визу.",
                "Для визы нужен паспорт, фото, анкета, COE и иногда дополнительные документы.",
                "После приезда в Японию важно соблюдать правила визы.",
                "Для подработки нужно отдельное разрешение на работу вне статуса."
            ]
        };
    }

    return {
        title: item,
        description: "Подробности по этому пункту лучше уточнять у конкретной школы, университета или колледжа.",
        bullets: [
            "Требования могут отличаться в зависимости от учебного заведения.",
            "Перед подачей нужно проверить официальный сайт.",
            "Лучше заранее написать в школу и уточнить список документов.",
            "Все документы должны быть чёткими и актуальными."
        ]
    };
}

function getLocalizedRequirementTitle(item:string|RequirementItem|null|undefined) {
    if (item && typeof item === "object") {
        return item.title;
    }

    return String(item || "");
}

function getGenericRequirementBullets(language:'en'|'jp'):readonly string[];
function getGenericRequirementBullets(language:Language):readonly string[]|null;
function getGenericRequirementBullets(language:Language):readonly string[]|null {
    if (language === "jp") {
        return [
            "正確な条件は学校・大学・専門学校によって異なります。",
            "提出前に公式サイトと募集要項を必ず確認してください。",
            "スキャンは鮮明で、名前・日付・番号が読める状態にしてください。",
            "必要に応じて英語または日本語の翻訳を準備してください。"
        ];
    }

    if (language === "en") {
        return [
            "Exact requirements differ depending on the school, university, or professional college.",
            "Always check the official website and admission guidelines before applying.",
            "Scans should be clear, complete, and readable.",
            "Prepare an English or Japanese translation if required."
        ];
    }

    return null;
}

function getLocalizedRequirements(type:InstitutionType) {
    const language = getInstitutionFilterLanguage();
    const data = moveData[type] && moveData[type].requirements;

    if (!data || language === "ru") {
        return data;
    }

    const titles:Readonly<Record<string,string|undefined>> = (requirementI18nByLang.titles[language] || {});
    const summary = (requirementI18nByLang.summaries[language] && requirementI18nByLang.summaries[language][type]) || {};
    const genericBullets = getGenericRequirementBullets(language);

    return {
        language: summary.language || data.language,
        money: summary.money || data.money,
        items: data.items.map(function (item) {
            const title = titles[item] || item;
            const detail = window.moveDetailTranslations?.requirements[getRequirementInfo(item).title]?.[language];

            if (detail) return { title, description: detail[0], bullets: detail.slice(1) };

            return {
                title: title,
                description: language === "jp"
                    ? `${title}は、この進路で確認・準備しておきたい重要な項目です。`
                    : `${title} is an important item to check or prepare for this path.`,
                bullets: genericBullets
            };
        })
    };
}

function getGenericInstitutionEntrance(language:Language) {
    if (language === "jp") {
        return "書類、日本語力、試験または面接などを確認します。詳しい条件は学校・学部・コースにより異なります。";
    }

    if (language === "en") {
        return "Documents, Japanese level, exams or interview may be checked. Exact requirements depend on the school, faculty, or course.";
    }

    return "";
}

function getLocalizedInstitution(school:Institution) {
    const language = getInstitutionFilterLanguage();
    const pack = school.i18n?.[language] || (institutionI18n[language] && institutionI18n[language][school.name]);
    const record = window.JSGInstitutionData?.get(school.name);
    const fees = record?.fees.text[language];
    const admission = record?.id.startsWith("college-") ? record.requirements?.text[language] : null;

    if (!pack) {
        return { ...school, name: school.displayName || school.name, cost: fees || school.cost, entrance: admission || school.entrance };
    }

    return {
        ...school,
        name: school.displayName || school.name,
        city: pack.city || school.city,
        level: pack.level || school.level,
        cost: fees || pack.cost || school.cost,
        direction: pack.direction || school.direction,
        audience: pack.audience || school.audience,
        review: pack.review || school.review,
        entrance: admission || pack.entrance || window.moveDetailTranslations?.entrance[school.name]?.[language === "jp" ? 1 : 0] || (school.entrance ? getGenericInstitutionEntrance(language) : school.entrance),
        tags: Array.isArray(pack.tags) ? pack.tags : school.tags
    };
}

function getInstitutionSearchTextForLanguage(school:Institution, language:Language) {
    const pack = school.i18n?.[language] || (institutionI18n[language] && institutionI18n[language][school.name]);

    return normalizeInstitutionText([
        pack && pack.level,
        pack && pack.cost,
        pack && pack.direction,
        pack && pack.audience,
        pack && pack.review,
        pack && Array.isArray(pack.tags) ? pack.tags.join(" ") : ""
    ].join(" "));
}

function getInstitutionSearchText(school:Institution) {
    return normalizeInstitutionText([
        school.name,
        school.city,
        school.level,
        school.cost,
        school.direction,
        school.entrance,
        school.audience,
        school.review,
        Array.isArray(school.tags) ? school.tags.join(" ") : "",
        getInstitutionSearchTextForLanguage(school, "en"),
        getInstitutionSearchTextForLanguage(school, "jp")
    ].join(" "));
}

function institutionMatchesKeywords(school:Institution, keywords:readonly string[]) {
    const text = getInstitutionSearchText(school);
    return institutionTextMatchesKeywords(text, keywords);
}

function institutionTextMatchesKeywords(text:string, keywords:readonly string[]) {
    return keywords.some(function (keyword) {
        const value = normalizeInstitutionText(keyword);
        // IT must not match UniversITy, AI must not match trAIning, and N1
        // must not match N10. Longer stems still support translated descriptions.
        return /^[a-z0-9]{1,3}$/.test(value)
            ? new RegExp(`(^|[^a-z0-9])${value}(?=$|[^a-z0-9])`, "i").test(text)
            : text.includes(value);
    });
}

function institutionMatchesCity(school:Institution, option:{keywords:readonly string[]}) {
    // Campus locations only: a comparison with Tokyo in a review is not a campus.
    const cities = window.JSGGuideCatalog.schoolCities(school).map(normalizeInstitutionText);
    return option.keywords.some(keyword => cities.includes(normalizeInstitutionText(keyword)));
}

function institutionLanguageText(school:Institution) {
    const requirements = window.JSGInstitutionData?.get(school.name)?.requirements?.text;
    return normalizeInstitutionText([
        school.level, school.entrance, school.direction, ...(school.tags || []),
        ...(["en", "jp"] as const).flatMap(language => {
            const pack = school.i18n?.[language] || institutionI18n[language]?.[school.name] || {};
            return [pack.level, pack.entrance, pack.direction, ...(pack.tags || [])];
        }), ...Object.values(requirements || {})
    ].join(" "));
}

function institutionCityLabel(city:string) {
    const names:Record<string,readonly [string,string,string]> = { hokkaido: ["Хоккайдо (регион)", "Hokkaido (region)", "北海道"], beppu: ["Беппу", "Beppu", "別府"], oita: ["Оита", "Oita", "大分"], shiga: ["Сига (регион)", "Shiga (region)", "滋賀"], akita: ["Акита", "Akita", "秋田"], tsukuba: ["Цукуба", "Tsukuba", "つくば"], kanagawa: ["Канагава (регион)", "Kanagawa (region)", "神奈川"] };
    return names[city.toLowerCase()]?.[{ ru: 0, en: 1, jp: 2 }[getInstitutionFilterLanguage()]] || window.JSGGuideCatalog.cityLabel(city, getInstitutionFilterLanguage());
}

function institutionProgrammeCityMatches(city:string, selected:string) {
    // Region selections include the verified programme campus within that region.
    return city.toLowerCase() === selected || (selected === "hokkaido" && city === "Sapporo") || (selected === "oita" && city === "Beppu");
}

function getAvailableCityOptions(type:InstitutionType) {
    const data = moveData[type];
    if (!data) return [];
    const cities = new Set(data.institutions.flatMap(school => window.JSGGuideCatalog.schoolCities(school)));
    for (const programme of window.JSGEnglishPrograms?.programmes || []) {
        if (programme.schoolId.startsWith(`${type}-`)) programme.cities.forEach(city => cities.add(city));
    }
    return [...cities].map(city => ({ value: city.toLowerCase(), label: institutionCityLabel(city), keywords: [city.toLowerCase()] }))
        .sort((a, b) => a.label.localeCompare(b.label, getInstitutionFilterLanguage() === "jp" ? "ja" : getInstitutionFilterLanguage()));
}

function getInstitutionEnglishPrograms(type:InstitutionType, school:Institution, state = institutionFilterState, matching = false) {
    const index = school.originalIndex ?? moveData[type]?.institutions.findIndex(item => item.name === school.name);
    const programmes = window.JSGEnglishPrograms?.forSchool(`${type}-${index}`) || [];
    if (!matching) return programmes;
    const query = normalizeInstitutionText(state.search).trim();
    const nameMatches = normalizeInstitutionText(school.name).includes(query);
    return programmes.filter(programme =>
        (state.city === "all" || programme.cities.some(city => institutionProgrammeCityMatches(city, state.city))) &&
        (!state.field.length || programme.fields.some(field => state.field.includes(field))) &&
        (!query || nameMatches || normalizeInstitutionText(programme.name).includes(query))
    );
}

function parseInstitutionCostValue(costText:unknown) {
    const lowerText = normalizeInstitutionText(costText);
    const matches = String(costText || "").match(/¥\s*[0-9][0-9,]*/g) || [];

    if (matches.length === 0) {
        return Number.POSITIVE_INFINITY;
    }

    const values = matches
        .map(function (value) {
            return Number(value.replace(/[^0-9]/g, ""));
        })
        .filter(function (value) {
            return Number.isFinite(value) && value > 0;
        });

    if (values.length === 0) {
        return Number.POSITIVE_INFINITY;
    }

    let average = values.reduce(function (sum, value) {
        return sum + value;
    }, 0) / values.length;

    if (lowerText.includes("week") || lowerText.includes("недел") || lowerText.includes("週間")) {
        average *= 40;
    }

    if (lowerText.includes("3 месяца") || lowerText.includes("3 months") || lowerText.includes("3か月")) {
        average *= 4;
    }

    if (lowerText.includes("месяц") || lowerText.includes("month") || lowerText.includes("月")) {
        average *= 12;
    }

    return average;
}

function getFilteredInstitutions(type:InstitutionType, state = institutionFilterState):ListedInstitution[] {
    const data = moveData[type];

    if (!data) {
        return [];
    }

    if (isLanguagePreparation(type) && state.teaching !== "all") return getFilteredInstitutions(type, { ...state, teaching: "all" });
    if (state.teaching === "japanese" || state.teaching === "both") {
        const japanese = getFilteredInstitutions(type, { ...state, teaching: "all" }).filter(school =>
            JSGStudyContext.hasJapanese(type, school.level) && (state.city === "all" || institutionMatchesCity(school, { keywords: [state.city] })));
        if (state.teaching === "japanese") return japanese;
        const english = getFilteredInstitutions(type, { ...state, teaching: "english" });
        const combined = [...new Map([...japanese, ...english].map(school => [school.originalIndex, school])).values()];
        return combined.sort(state.sort === "name" ? (a, b) => a.name.localeCompare(b.name, "en") : (a, b) => a.originalIndex - b.originalIndex);
    }

    let items = data.institutions.map(function (school, index) {
        const record = window.JSGInstitutionData?.get(school.name);
        const locations = window.JSGGuideCatalog.schoolCities(school);
        const city = locations.find(value => value.toLowerCase() === state.city.toLowerCase()) || (locations.length === 1 ? locations[0] : "");
        const reference = record && window.JSGInstitutionData!.estimate(school.name, city, 12);
        return {
            ...school,
            originalIndex: index,
            estimatedCost: record ? reference?.status === "estimate" ? reference.high : Number.POSITIVE_INFINITY : parseInstitutionCostValue(school.cost)
        };
    });

    if (state.teaching === "english") {
        // Match a concrete programme, not unrelated faculties/campuses in the same university.
        // JLPT/EJU descriptions and generic university prices are not English-track conditions.
        items = items.filter(school => getInstitutionEnglishPrograms(type, school, state, true).length);
    } else {
        if (state.city !== "all") items = items.filter(school => institutionMatchesCity(school, { keywords: [state.city] })
            || getInstitutionEnglishPrograms(type, school).some(programme => programme.cities.some(city => institutionProgrammeCityMatches(city, state.city))));
        const query = normalizeInstitutionText(state.search).trim();
        if (query) items = items.filter(school => normalizeInstitutionText(school.name).includes(query)
            || getInstitutionEnglishPrograms(type, school).some(programme => normalizeInstitutionText(programme.name).includes(query)));
        const fields = (institutionFieldFilters[type] || []).filter(option => state.field.includes(option.value));
        const levels = institutionLevelFilters.filter(option => state.level.includes(option.value));
        const extras = institutionExtraFilters.filter(option => state.extra.includes(option.value));
        if (fields.length) items = items.filter(school => fields.some(option => institutionMatchesKeywords(school, option.keywords)));
        if (levels.length || extras.length) items = items.filter(school => {
            const text = institutionLanguageText(school);
            return (!levels.length || levels.some(option => institutionTextMatchesKeywords(text, option.keywords)))
                && extras.every(option => institutionTextMatchesKeywords(text, option.keywords));
        });
    }

    if (state.sort === "name") items.sort((a, b) => a.name.localeCompare(b.name, "en"));
    if (state.teaching !== "english" && (state.sort === "priceAsc" || state.sort === "priceDesc")) {
        const direction = state.sort;

        items.sort(function (a, b) {
            const aUnknown = !Number.isFinite(a.estimatedCost);
            const bUnknown = !Number.isFinite(b.estimatedCost);

            if (aUnknown && bUnknown) {
                return a.originalIndex - b.originalIndex;
            }

            if (aUnknown) {
                return 1;
            }

            if (bUnknown) {
                return -1;
            }

            if (direction === "priceAsc") {
                return a.estimatedCost - b.estimatedCost;
            }

            return b.estimatedCost - a.estimatedCost;
        });
    }

    return items;
}

function getWorkGlossary(pathKey:WorkPath) {
    const language = getWorkLanguage();
    const pack = workGlossaryByLang[language] || workGlossaryByLang.ru;
    return {
        title: pack.title,
        terms: pack[pathKey] || []
    };
}

function getStudyGlossary(type:InstitutionType) {
    const language = getInstitutionFilterLanguage();
    const pack = studyGlossaryByLang[language] || studyGlossaryByLang.ru;
    return {
        title: pack.title,
        terms: pack[type] || []
    };
}

function getLocalizedWorkPathData(pathKey:WorkPath) {
    const language = getWorkLanguage();
    return (workPathDataByLang[language] && workPathDataByLang[language][pathKey]) || workPathData[pathKey];
}
 return {editorial,data:moveData,t,currentStudyContext,isLanguagePreparation,institutionEnglishMode,studyContextCopy,institutionFieldFilters,institutionLevelFilters,institutionExtraFilters,getFallbackStudyCost,getAnnualStudyCost,getPrimaryInstitutionCity,getMoveResultTitleKey,getMoveResultTextKey,getInstitutionTypeLabel,getRequirementInfo,getLocalizedRequirementTitle,getGenericRequirementBullets,getLocalizedRequirements,getGenericInstitutionEntrance,getLocalizedInstitution,getInstitutionSearchTextForLanguage,getInstitutionSearchText,institutionMatchesKeywords,institutionTextMatchesKeywords,institutionMatchesCity,institutionLanguageText,institutionCityLabel,institutionProgrammeCityMatches,getAvailableCityOptions,getInstitutionEnglishPrograms,parseInstitutionCostValue,getFilteredInstitutions,getWorkGlossary,getStudyGlossary,getLocalizedWorkPathData};
}
export type MoveModel=ReturnType<typeof createMoveModel>;
