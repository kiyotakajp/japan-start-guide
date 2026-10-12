const moveData = JSGGuideCatalog.study;

const startGoalBtn = document.getElementById("startGoalBtn");
const goalOptions = document.getElementById("goalOptions");
const studyOptions = document.getElementById("studyOptions");
const workEmptyBox = document.getElementById("workEmptyBox");
const workPathResult = document.getElementById("workPathResult");
const moveResult = document.getElementById("moveResult");

const resultBadge = document.getElementById("resultBadge");
const resultTitle = document.getElementById("resultTitle");
const resultText = document.getElementById("resultText");
const institutionGrid = document.getElementById("institutionGrid");
const institutionFilters = document.getElementById("institutionFilters");
const requirementsBox = document.getElementById("requirementsBox");
const backToStudyBtn = document.getElementById("backToStudyBtn");

let currentRequirementItems = [];

const favoritesStorageKey = "japanFavoriteInstitutions";
const selectedStudyStorageKey = "jsgSelectedStudyOption";

function getFallbackStudyCost(type) {
    const map = {
        language: 850000,
        university: 900000,
        college: 1050000
    };

    return map[type] || 800000;
}

function getAnnualStudyCost(type, school) {
    // Editorial examples must not be saved as a confirmed annual invoice.
    if (window.JSGInstitutionData?.get(school?.name)) return null;
    const rawCost = school && school.cost ? school.cost : "";
    const parsed = parseInstitutionCostValue(rawCost);

    if (Number.isFinite(parsed) && parsed >= 300000) {
        return parsed;
    }

    return getFallbackStudyCost(type);
}

function getPrimaryInstitutionCity(cityText) {
    return String(cityText || "")
        .split("/")
        .map(function (item) {
            return item.trim();
        })
        .filter(Boolean)[0] || "";
}

function loadSelectedStudyOption() {
    try {
        return JSON.parse(localStorage.getItem(selectedStudyStorageKey) || "null");
    } catch (error) {
        return null;
    }
}

function saveSelectedStudyOption(option) {
    localStorage.setItem(selectedStudyStorageKey, JSON.stringify(option));
    window.JapanStartAccount?.saveItem({
        itemType: "study",
        itemKey: String(option.id || `${option.type || "study"}:${option.name || option.title}`).slice(0, 160),
        title: String(option.title || option.name).slice(0, 180),
        metadata: {
            type: option.type || "",
            city: option.cityText || option.city || "",
            annualCost: option.annualCost ?? null,
            url: option.url || ""
        }
    });
    window.dispatchEvent(new CustomEvent("selectedStudyChanged", {
        detail: option
    }));
}

function setSelectedStudyButtonState() {
    const selected = loadSelectedStudyOption();

    document.querySelectorAll("[data-select-study-index]").forEach(function (button) {
        const buttonId = button.getAttribute("data-study-option-id");
        const isSelected = Boolean(selected && selected.id === buttonId);
        button.classList.toggle("selected", isSelected);
        button.textContent = isSelected ? t("selectedStudyChosenBtn") : t("selectStudyForProfileBtn");
    });
}

function t(key) {
    return window.appI18n ? window.appI18n.t(key) : key;
}

function getMoveResultTitleKey(type) {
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

function getMoveResultTextKey(type) {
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

function loadFavoriteInstitutions() {
    const savedFavorites = localStorage.getItem(favoritesStorageKey);

    if (!savedFavorites) {
        return [];
    }

    try {
        return JSON.parse(savedFavorites);
    } catch (error) {
        return [];
    }
}

function saveFavoriteInstitutions(favorites) {
    localStorage.setItem(favoritesStorageKey, JSON.stringify(favorites));
}

function getInstitutionTypeLabel(type) {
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

function setFavoriteButtonState(button, isFavorite) {
    button.textContent = "★";

    if (isFavorite) {
        button.classList.add("saved");
        button.setAttribute("aria-label", t("removeFavoriteBtn"));
        button.setAttribute("title", t("removeFavoriteBtn"));
    } else {
        button.classList.remove("saved");
        button.setAttribute("aria-label", t("addFavoriteBtn"));
        button.setAttribute("title", t("addFavoriteBtn"));
    }
}

function activateSelectedStudyButtons(type, scope = document) {
    scope.querySelectorAll("[data-select-study-index]").forEach(function (button) {
        const index = Number(button.getAttribute("data-select-study-index"));
        const data = moveData[type];

        if (!data || !data.institutions[index]) {
            return;
        }

        const school = data.institutions[index];

        button.addEventListener("click", function (event) {
            event.stopPropagation();

            const view = getLocalizedInstitution(school);
            const annualCost = getAnnualStudyCost(type, school);
            const selectedOption = {
                id: `${type}-${index}`,
                type: type,
                typeLabel: getInstitutionTypeLabel(type),
                name: school.name,
                title: view.name || school.name,
                city: getPrimaryInstitutionCity(school.city),
                cityText: view.city || school.city || "",
                annualCost: annualCost,
                costText: view.cost || school.cost || "",
                url: school.url || "",
                selectedAt: new Date().toISOString()
            };

            saveSelectedStudyOption(selectedOption);
            setSelectedStudyButtonState();
        });
    });

    setSelectedStudyButtonState();
}

function activateFavoriteButtons(type, scope = document) {
    const favoriteButtons = scope.querySelectorAll("[data-favorite-index]");
    let favorites = loadFavoriteInstitutions();

    favoriteButtons.forEach(function (button) {
        const index = Number(button.getAttribute("data-favorite-index"));
        const data = moveData[type];

        if (!data || !data.institutions[index]) {
            return;
        }

        const school = data.institutions[index];

        const isAlreadyFavorite = favorites.some(function (item) {
            return item.name === school.name && item.type === type;
        });

        setFavoriteButtonState(button, isAlreadyFavorite);

        button.addEventListener("click", function () {
            favorites = loadFavoriteInstitutions();

            const alreadyAdded = favorites.some(function (item) {
                return item.name === school.name && item.type === type;
            });

            if (alreadyAdded) {
                favorites = favorites.filter(function (item) {
                    return !(item.name === school.name && item.type === type);
                });

                saveFavoriteInstitutions(favorites);
                window.JapanStartAccount?.removeItem("school", `${type}:${school.name}`.slice(0, 160));
                setFavoriteButtonState(button, false);
                return;
            }

            favorites.push({
                type: type,
                typeLabel: getInstitutionTypeLabel(type),
                name: school.name,
                city: school.city,
                url: school.url
            });

            saveFavoriteInstitutions(favorites);
            window.JapanStartAccount?.saveItem({
                itemType: "school",
                itemKey: `${type}:${school.name}`.slice(0, 160),
                title: String(school.name).slice(0, 180),
                metadata: { type, city: school.city || "", url: school.url || "" }
            });
            setFavoriteButtonState(button, true);
        });
    });
}

function hideElement(element) {
    if (element) {
        element.classList.add("hidden-content");
    }
}

function showElement(element) {
    if (element) {
        element.classList.remove("hidden-content");
    }
}

function scrollToElement(element) {
    if (element) {
        element.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function clearActiveCards(selector) {
    document.querySelectorAll(selector).forEach(function (card) {
        card.classList.remove("active");
    });
}


const workPathData = {
    baito: {
        badge: "Подработка / アルバイト",
        title: "Подработка в Японии",
        lead: "Подработка — это частичная занятость. Для студента это способ покрыть часть расходов и прокачать японский, но главный статус всё равно учёба, а не работа.",
        warning: "Нельзя начинать работать, пока нет 資格外活動許可. Даже если работодатель говорит «ничего страшного», ответственность остаётся на тебе.",
        salary: {
            title: "Примерная зарплата",
            note: "Цифры ниже — ориентир. Реальная сумма зависит от города, смен, японского языка, опыта, ночных часов и конкретной компании.",
            stats: [
                {
                    label: "Обычная ставка",
                    value: "¥1,100–¥1,500 / час",
                    text: "В больших городах и в сервисе ставка часто выше минимальной. Ночные смены и опыт могут дать больше."
                },
                {
                    label: "Если работать 20 ч/нед",
                    value: "примерно ¥88,000–¥120,000 / мес",
                    text: "Это грубый расчёт до вычетов: ставка × часы × 4 недели."
                },
                {
                    label: "Максимум при 28 ч/нед",
                    value: "примерно ¥123,000–¥168,000 / мес",
                    text: "Но не стоит всегда забивать график до максимума: учёба и посещаемость важнее."
                }
            ],
            tips: [
                "Смотри не только ставку, но и транспорт, питание, ночные часы и нагрузку.",
                "Деньги с アルバイト могут учитываться при продлении визы, поэтому не превышай лимит часов.",
                "Если ставка ниже минимальной по префектуре — это красный флаг."
            ]
        },
        sections: [
            {
                title: "Что это такое",
                items: [
                    "Работа на неполный день: конбини, кафе, ресторан, отель, кухня, склад, уборка, доставка, помощь в магазине.",
                    "Обычно подходит студентам, но нужно соблюдать правила своей визы и школы.",
                    "Для студента важна посещаемость: если работа мешает учёбе, могут быть проблемы с продлением визы."
                ]
            },
            {
                title: "Главные правила",
                items: [
                    "Нужно получить разрешение 資格外活動許可 до начала работы.",
                    "Во время учёбы обычно до 28 часов в неделю, а на длинных каникулах — до 8 часов в день.",
                    "Нельзя работать в adult entertainment / 風俗関連 бизнесе и местах, которые могут попасть под такие правила."
                ]
            },
            {
                title: "Что подготовить",
                items: [
                    "在留カード, паспорт, студенческий билет, банковский счёт, телефон и расписание, когда ты реально можешь работать.",
                    "Японское резюме 履歴書 и короткую самопрезентацию на собеседование.",
                    "Проверить, стоит ли разрешение на обратной стороне 在留カード или есть отдельный документ."
                ]
            },
            {
                title: "Как найти подработку",
                items: [
                    "Ищи по словам: 留学生 アルバイト, 外国人 アルバイト, 英語 アルバイト, コンビニ アルバイト, レストラン アルバイト, ホテル アルバイト.",
                    "Добавляй район или станцию: например, 京都駅 アルバイト, 大阪 アルバイト, 烏丸 アルバイト. Так проще найти работу рядом с домом или школой.",
                    "Самые понятные места для старта: конбини, кафе, рестораны, отели, кухня, клининг, склад, магазины, места с иностранными клиентами.",
                    "Проверяй в описании слова 留学生歓迎, 外国人歓迎, 未経験OK, シフト自由, 交通費支給."
                ]
            },
            {
                title: "Рекомендации по поиску",
                items: [
                    "Перед откликом подготовь короткую самопрезентацию на японском: кто ты, где учишься, когда можешь работать и сколько часов в неделю.",
                    "Сразу говори, что ты 留学生 и работаешь только в пределах разрешённых часов. Это лучше сказать честно в самом начале.",
                    "Не выбирай работу слишком далеко: дорога после учёбы быстро забирает силы, даже если ставка чуть выше.",
                    "Сохраняй скрин вакансии, условия, переписку и 給与明細. Это пригодится, если возникнут вопросы по оплате или часам.",
                    "Если японский пока слабый, сначала ищи места, где уже берут иностранцев, или спрашивай школу/знакомых."
                ]
            },
            {
                title: "Подводные камни",
                items: [
                    "Не превышай лимит часов: иммиграция может проверить доходы, налоги и расписание.",
                    "Не соглашайся на работу без договора, наличкой без объяснений или с просьбой «не говорить школе». Это красный флаг.",
                    "Смотри дорогу до работы: дешёвая подработка далеко от дома может съедать силы и деньги на транспорт."
                ]
            }
        ],
        links: [
            {
                label: "TownWork — поиск アルバイト",
                url: "https://townwork.net/"
            },
            {
                label: "Baitoru — подработка по районам и сменам",
                url: "https://www.baitoru.com/"
            },
            {
                label: "Mynavi Baito — вакансии по станциям и условиям",
                url: "https://baito.mynavi.jp/"
            },
            {
                label: "Indeed Japan — общий поиск вакансий",
                url: "https://jp.indeed.com/"
            },
            {
                label: "GaijinPot Jobs — вакансии для иностранцев",
                url: "https://jobs.gaijinpot.com/"
            },
            {
                label: "Hello Work — официальный поиск работы",
                url: "https://www.hellowork.mhlw.go.jp/"
            }
        ],
        checklist: [
            "Получить 資格外活動許可",
            "Подготовить 履歴書",
            "Проверить лимит часов",
            "Не брать сомнительные смены",
            "Следить за посещаемостью школы"
        ]
    },
    ssw: {
        badge: "特定技能 / Токутей гино",
        title: "Токутей гино — специальный квалифицированный работник",
        lead: "特定技能 — это рабочий статус для сфер, где Японии нужны сотрудники. Он подходит тем, кто хочет работать в конкретной профессиональной сфере: гостиницы, общепит, уход, клининг, производство, строительство и другие направления.",
        warning: "Самое важное: 特定技能1号 можно использовать только до 5 лет суммарно. Это не статус «навсегда», поэтому заранее нужно думать, что делать дальше: переходить на 特定技能2号, другую рабочую визу или строить другой план.",
        salary: {
            title: "Примерная зарплата",
            note: "Для 特定技能 важно смотреть не только брутто, но и удержания: жильё, страховка, налоги, транспорт, питание и общежитие.",
            stats: [
                {
                    label: "Обычный диапазон",
                    value: "¥180,000–¥280,000 / мес",
                    text: "Частый ориентир для практических сфер. В строительстве, производстве, гостиницах и регионах суммы могут отличаться."
                },
                {
                    label: "Что должно быть по правилам",
                    value: "не ниже японцев на такой же работе",
                    text: "Зарплата иностранца по 特定技能 должна быть на уровне японских работников с похожей работой и условиями."
                },
                {
                    label: "На руки после вычетов",
                    value: "примерно ¥150,000–¥230,000 / мес",
                    text: "Очень зависит от жилья, страховки, налогов, переработок и условий компании."
                }
            ],
            tips: [
                "Проси показать не только 月給, но и удержания: 家賃, 社会保険, 税金, 食費, 寮費.",
                "Проверь, оплачиваются ли 残業, ночные смены и транспорт.",
                "Слишком высокая зарплата в рекламе без нормального контракта — повод насторожиться."
            ]
        },
        sections: [
            {
                title: "Что это такое",
                items: [
                    "Есть два типа: 特定技能1号 и 特定技能2号. 特定技能1号 — базовый путь для работы в разрешённых сферах. 特定技能2号 требует более высокого уровня навыков и доступен не для всех сфер.",
                    "Для 特定技能1号 срок пребывания ограничен: общий максимум — до 5 лет. Обычно статус продлевают частями: например, на 4 месяца, 6 месяцев, 1 год и т.д., но суммарно нельзя превысить 5 лет.",
                    "Для 特定技能2号 верхнего лимита по сроку пребывания нет, и в некоторых случаях можно привезти семью, но перейти на него сложнее, потому что нужны более высокие навыки и подходящая сфера."
                ]
            },
            {
                title: "Как получить",
                items: [
                    "Выбрать сферу 特定技能 и проверить, проводится ли по ней экзамен навыков. Экзамены и расписание обычно проверяют через официальный сайт Prometric для SSW.",
                    "Сдать экзамен по навыкам в выбранной сфере и подтвердить японский язык. Для японского обычно используют JLPT N4 или выше, либо JFT-Basic, но конкретные условия зависят от сферы.",
                    "Найти работодателя в Японии, подписать нормальный контракт и подать документы на COE или смену статуса проживания, если ты уже находишься в Японии."
                ]
            },
            {
                title: "Какие работы бывают",
                items: [
                    "Основные сферы: уход за пожилыми, гостиницы, общепит, производство еды, строительство, клининг зданий, сельское хозяйство, рыболовство, авиация, ремонт автомобилей и другие направления.",
                    "Это чаще практическая работа, где важны дисциплина, физическая выносливость, японский на рабочем месте и умение понимать инструкции.",
                    "Условия сильно зависят от компании, региона и поддержки работодателя: жильё, смены, переработки, зарплата, транспорт и помощь с документами могут сильно отличаться."
                ]
            },
            {
                title: "Как искать работу по 特定技能",
                items: [
                    "Ищи по словам: 特定技能 求人, 特定技能 外国人 求人, 特定技能 ビザサポート, 特定技能 介護 求人, 特定技能 外食 求人, 特定技能 宿泊 求人.",
                    "Смотри, указано ли в вакансии: 在留資格変更サポート, 登録支援機関, 寮あり, 交通費支給, 社会保険完備, 外国人歓迎.",
                    "Проверяй компанию и посредника: кто оформляет поддержку, какие удержания из зарплаты, есть ли жильё, сколько стоит общежитие и какие реальные смены.",
                    "Не соглашайся на вакансию, где обещают визу без экзамена, просят большую предоплату или не дают нормальный контракт до подачи документов."
                ]
            },
            {
                title: "Экзамены и японский язык",
                items: [
                    "Экзамен навыков зависит от сферы. Например, для гостиниц, общепита, ухода, производства и других сфер используются разные тесты, поэтому сначала нужно выбрать направление.",
                    "JFT-Basic — экзамен японского языка, который часто используют для 特定技能. Он проверяет базовый японский для повседневной жизни и работы.",
                    "JLPT N4 или выше тоже часто подходит как подтверждение японского, но для подачи всегда нужно проверять требования именно твоей сферы и работодателя."
                ]
            },
            {
                title: "Подводные камни",
                items: [
                    "Не думай, что 特定技能1号 автоматически ведёт к постоянной работе в Японии: из-за лимита 5 лет нужно заранее планировать следующий шаг.",
                    "Внимательно читай контракт: зарплата, жильё, смены, переработки, удержания, штрафы, поддержка и условия увольнения.",
                    "Осторожно с посредниками, которые обещают визу без экзамена, без нормального контракта или просят большие деньги заранее. Это красный флаг."
                ]
            }
        ],
        links: [
            {
                label: "Официально: что такое 特定技能",
                url: "https://www.ssw.go.jp/en/about/visa/"
            },
            {
                label: "Экзамены 特定技能 / Prometric",
                url: "https://www.prometric-jp.com/en/ssw/"
            },
            {
                label: "Расписание экзаменов 特定技能",
                url: "https://www.prometric-jp.com/en/ssw/schedule/"
            },
            {
                label: "Mynavi 2027 — поиск работы",
                url: "https://job.mynavi.jp/27/pc/common/displayRelayScreen/displayForLogin?__u=Lw"
            },
            {
                label: "YOLO Japan — вакансии для иностранцев",
                url: "https://www.yolo-japan.com/en/recruit/job"
            },
            {
                label: "GaijinPot Jobs — вакансии для иностранцев",
                url: "https://jobs.gaijinpot.com/"
            },
            {
                label: "Hello Work — официальный поиск работы",
                url: "https://www.hellowork.mhlw.go.jp/"
            },
            {
                label: "JFT-Basic — экзамен японского языка",
                url: "https://www.jpf.go.jp/jft-basic/e/about/index.html"
            },
            {
                label: "JFT-Basic — расписание и запись",
                url: "https://www.jpf.go.jp/jft-basic/e/schedule/flow.html"
            },
            {
                label: "JLPT — официальный сайт экзамена",
                url: "https://www.jlpt.jp/e/"
            },
            {
                label: "JLPT в Японии — запись и даты",
                url: "https://www.jlpt.jp/e/application/domestic_index.html"
            }
        ],
        checklist: [
            "Проверить лимит: 特定技能1号 максимум 5 лет",
            "Выбрать сферу 特定技能",
            "Открыть расписание экзаменов Prometric",
            "Сдать экзамен навыков",
            "Подтвердить японский: JLPT N4 или JFT-Basic",
            "Найти работодателя",
            "Проверить контракт и поддержку"
        ]
    },
    career: {
        badge: "就労ビザ / Работа",
        title: "Работа по рабочей визе",
        lead: "Этот путь подходит тем, кто хочет работать в компании: IT, офис, перевод, инженерия, маркетинг, дизайн, гостиничный менеджмент, международные продажи и другие профессиональные направления.",
        warning: "Рабочая виза обычно должна соответствовать твоему образованию, опыту и реальной должности. Нельзя просто взять любую работу, если она не подходит под статус.",
        salary: {
            title: "Примерная зарплата",
            note: "Для рабочей визы зарплата должна выглядеть реалистично для профессии и позволять нормально жить в Японии. Очень низкая зарплата может вызвать вопросы при продлении.",
            stats: [
                {
                    label: "Стартовая работа",
                    value: "¥220,000–¥300,000 / мес",
                    text: "Ориентир для начинающих офисных, гостиничных, IT и международных позиций."
                },
                {
                    label: "IT / опытный специалист",
                    value: "¥300,000–¥450,000+ / мес",
                    text: "Сильный японский, портфолио, опыт и редкие навыки могут сильно поднять зарплату."
                },
                {
                    label: "Средняя зарплата по стране",
                    value: "около ¥340,600 / мес",
                    text: "Это общий средний показатель для обычных работников, не гарантированный уровень для новичка."
                }
            ],
            tips: [
                "Смотри годовой доход 年収, бонусы 賞与, переработки 残業代 и испытательный срок 試用期間.",
                "Уточняй, фиксированная ли переработка уже включена в зарплату: 固定残業代.",
                "Если должность на бумаге не совпадает с реальной работой, это риск для визы."
            ]
        },
        sections: [
            {
                title: "Что нужно",
                items: [
                    "Работодатель в Японии, который готов оформить документы и заключить контракт.",
                    "Диплом, образование или опыт, которые связаны с должностью. Для IT и офисных виз это особенно важно.",
                    "Резюме, 職務経歴書, собеседование, подтверждение навыков и объяснение, почему ты подходишь на позицию."
                ]
            },
            {
                title: "Виза и документы",
                items: [
                    "Частый вариант для IT и офисной работы — 技術・人文知識・国際業務, но конкретный статус зависит от профессии.",
                    "Компания готовит часть документов, ты готовишь личные документы, дипломы, опыт и сведения о статусе проживания.",
                    "Если ты уже в Японии, обычно подаётся смена статуса. Если ты за границей — оформление через COE."
                ]
            },
            {
                title: "Где и как искать работу",
                items: [
                    "Для общего поиска используй Indeed Japan и Hello Work. Для IT и web-направлений смотри Green, Wantedly и LinkedIn.",
                    "Для вакансий, где ценится английский и международный опыт, ищи на Daijob, CareerCross и GaijinPot Jobs.",
                    "Ищи по словам: ビザサポート, visa sponsorship, 外国人採用, 英語, 未経験, 正社員, 契約社員, IT, エンジニア, ホテル, マーケティング.",
                    "Если ищешь IT, добавляй конкретный стек: JavaScript, Java, C#, React, インフラ, フロントエンド, バックエンド.",
                    "Сразу проверяй, готова ли компания оформить или поддержать рабочую визу. Без этого хорошая вакансия может не подойти."
                ]
            },
            {
                title: "Рекомендации по поиску",
                items: [
                    "Подготовь два документа: 履歴書 и 職務経歴書. Для IT или дизайна добавь портфолио, GitHub или сайт с проектами.",
                    "В описании вакансии смотри не только зарплату, но и тип договора: 正社員, 契約社員, 派遣, 業務委託.",
                    "Проверяй 固定残業代: иногда часть переработок уже включена в зарплату, и реальная нагрузка может быть выше, чем кажется.",
                    "На собеседовании объясняй, почему твое образование, опыт и навыки связаны с должностью. Для визы это важная логика.",
                    "Не ориентируйся только на одну платформу. Лучше откликаться через несколько сайтов, напрямую на сайты компаний и через карьерный центр школы."
                ]
            },
            {
                title: "Ограничения",
                items: [
                    "Работа должна соответствовать визе. Например, офисная/IT-виза обычно не предназначена для простой физической работы на линии или в зале ресторана.",
                    "При смене работы нужно уведомлять иммиграцию и следить, чтобы новая должность тоже подходила под статус.",
                    "Продление зависит от контракта, дохода, налогов, страховки, стабильности компании и соответствия работы визе."
                ]
            },
            {
                title: "Подводные камни",
                items: [
                    "Чёрные компании, неоплачиваемые переработки, слишком низкая зарплата и расплывчатые обязанности.",
                    "Должность на бумаге может отличаться от реальной работы — это риск для визы.",
                    "Если японский слабый, даже хорошему специалисту сложнее пройти собеседование и адаптироваться в коллективе."
                ]
            }
        ],
        links: [
            {
                label: "Indeed Japan — общий поиск работы",
                url: "https://jp.indeed.com/"
            },
            {
                label: "LinkedIn Jobs — международные и IT-вакансии",
                url: "https://www.linkedin.com/jobs/"
            },
            {
                label: "Wantedly — стартапы, IT и проекты",
                url: "https://www.wantedly.com/"
            },
            {
                label: "Green — IT / web / product вакансии",
                url: "https://www.green-japan.com/"
            },
            {
                label: "Daijob — bilingual jobs",
                url: "https://www.daijob.com/"
            },
            {
                label: "CareerCross — English/Japanese jobs",
                url: "https://www.careercross.com/"
            },
            {
                label: "GaijinPot Jobs — вакансии для иностранцев",
                url: "https://jobs.gaijinpot.com/"
            },
            {
                label: "Hello Work — официальный поиск работы",
                url: "https://www.hellowork.mhlw.go.jp/"
            }
        ],
        checklist: [
            "Определить профессию и тип визы",
            "Подготовить резюме и 職務経歴書",
            "Собрать дипломы/опыт",
            "Найти компанию-спонсора",
            "Проверить контракт и реальные обязанности"
        ]
    }
};

const workPathDataByLang = {
    ru: workPathData,
    en: {
        baito: {
            badge: "Part-time work / アルバイト",
            title: "Part-time work in Japan",
            lead: "Part-time work means working limited hours. For students, it can cover part of the costs and improve Japanese, but your main status is still study, not work.",
            warning: "Do not start working until you have Permission to Engage in Activity Other Than That Permitted. Even if an employer says it is fine, the responsibility is still yours.",
            salary: {
                title: "Approximate salary",
                note: "These numbers are only a guide. Real income depends on the city, shifts, Japanese level, experience, night hours, and the company.",
                stats: [
                    { label: "Regular hourly wage", value: "¥1,100–¥1,500 / hour", text: "In big cities and service jobs, the wage is often above minimum wage. Night shifts and experience can increase it." },
                    { label: "If you work 20 h/week", value: "about ¥88,000–¥120,000 / month", text: "A rough calculation before deductions: hourly wage × hours × 4 weeks." },
                    { label: "Maximum at 28 h/week", value: "about ¥123,000–¥168,000 / month", text: "Do not fill every week to the limit all the time: study and attendance are more important." }
                ],
                tips: [
                    "Check not only the hourly wage, but also transport, meals, night hours, and workload.",
                    "Income from アルバイト can matter when renewing a visa, so do not exceed the hour limit.",
                    "If the wage is below the prefectural minimum wage, treat it as a red flag."
                ]
            },
            sections: [
                { title: "What it is", items: [
                    "Part-time work: convenience store, cafe, restaurant, hotel, kitchen, warehouse, cleaning, delivery, or store support.",
                    "It usually suits students, but you must follow your visa and school rules.",
                    "Attendance matters for students: if work hurts your studies, visa renewal can become a problem."
                ] },
                { title: "Main rules", items: [
                    "Get Permission to Engage in Activity Other Than That Permitted before starting work.",
                    "During study, the usual limit is 28 hours per week; during long school breaks, up to 8 hours per day may be allowed.",
                    "You cannot work in adult entertainment / 風俗関連 businesses or places covered by those rules."
                ] },
                { title: "What to prepare", items: [
                    "Residence Card, passport, student ID, bank account, phone number, and a realistic work availability schedule.",
                    "A Japanese resume 履歴書 and a short self-introduction for interviews.",
                    "Check whether the permission is printed on the back of the Residence Card or issued as a separate document."
                ] },
                { title: "How to find part-time work", items: [
                    "Search with words like 留学生 アルバイト, 外国人 アルバイト, 英語 アルバイト, コンビニ アルバイト, レストラン アルバイト, ホテル アルバイト.",
                    "Add your area or station, for example 京都駅 アルバイト, 大阪 アルバイト, 烏丸 アルバイト. This helps find jobs near home or school.",
                    "Good first options: convenience stores, cafes, restaurants, hotels, kitchens, cleaning, warehouses, shops, and places with foreign customers.",
                    "Look for words such as 留学生歓迎, 外国人歓迎, 未経験OK, シフト自由, 交通費支給."
                ] },
                { title: "Search tips", items: [
                    "Before applying, prepare a short Japanese self-introduction: who you are, where you study, when you can work, and how many hours per week.",
                    "Say clearly that you are an international student and can work only within the permitted hours. It is better to be honest from the start.",
                    "Avoid jobs that are too far away: commuting after school quickly drains energy, even if the wage is slightly higher.",
                    "Save screenshots of the job post, conditions, messages, and pay slips 給与明細. They help if questions about pay or hours appear.",
                    "If your Japanese is still weak, start with places that already hire foreigners, or ask your school and acquaintances."
                ] },
                { title: "Pitfalls", items: [
                    "Do not exceed the hour limit: immigration can check income, taxes, and schedule.",
                    "Do not accept work without a contract, cash payments without explanation, or requests not to tell your school. That is a red flag.",
                    "Check the commute: a cheap part-time job far away can cost too much energy and transport money."
                ] }
            ],
            links: [
                { label: "TownWork — アルバイト search", url: "https://townwork.net/" },
                { label: "Baitoru — part-time jobs by area and shift", url: "https://www.baitoru.com/" },
                { label: "Mynavi Baito — jobs by station and conditions", url: "https://baito.mynavi.jp/" },
                { label: "Indeed Japan — general job search", url: "https://jp.indeed.com/" },
                { label: "GaijinPot Jobs — jobs for foreigners", url: "https://jobs.gaijinpot.com/" },
                { label: "Hello Work — official job search", url: "https://www.hellowork.mhlw.go.jp/" }
            ],
            checklist: [
                "Get Permission to Engage in Activity Other Than That Permitted",
                "Prepare a 履歴書",
                "Check the hour limit",
                "Avoid suspicious shifts",
                "Keep your school attendance stable"
            ]
        },
        ssw: {
            badge: "Specified Skilled Worker / 特定技能",
            title: "Specified Skilled Worker",
            lead: "特定技能 is a work status for fields where Japan needs workers. It fits people who want to work in a specific practical field: hotels, food service, care work, cleaning, manufacturing, construction, and others.",
            warning: "The most important point: 特定技能1号 can be used for up to 5 years in total. It is not a permanent path, so think ahead: 特定技能2号, another work visa, or a different plan.",
            salary: {
                title: "Approximate salary",
                note: "For 特定技能, check not only gross salary but also deductions: housing, insurance, taxes, transport, meals, and dorm fees.",
                stats: [
                    { label: "Common range", value: "¥180,000–¥280,000 / month", text: "A common guide for practical fields. Construction, manufacturing, hotels, and regions can differ." },
                    { label: "Legal idea", value: "not lower than Japanese workers in the same job", text: "A foreign worker under 特定技能 should receive pay comparable to Japanese workers with similar work and conditions." },
                    { label: "Take-home after deductions", value: "about ¥150,000–¥230,000 / month", text: "This depends heavily on housing, insurance, taxes, overtime, and company conditions." }
                ],
                tips: [
                    "Ask to see not only 月給, but also deductions: 家賃, 社会保険, 税金, 食費, 寮費.",
                    "Check whether 残業, night shifts, and transport are paid.",
                    "A very high advertised salary without a proper contract is a reason to be careful."
                ]
            },
            sections: [
                { title: "What it is", items: [
                    "There are two types: 特定技能1号 and 特定技能2号. 特定技能1号 is the basic route for work in approved fields. 特定技能2号 requires higher skills and is not available in every field.",
                    "For 特定技能1号, the total period of stay is limited to 5 years. Status is usually renewed in parts, for example 4 months, 6 months, or 1 year, but the total cannot exceed 5 years.",
                    "For 特定技能2号, there is no upper stay limit, and in some cases family members can be brought, but moving to it is harder because higher skills and the right field are required."
                ] },
                { title: "How to get it", items: [
                    "Choose a 特定技能 field and check whether a skills exam exists for it. Exam schedules are usually checked through the official Prometric SSW website.",
                    "Pass the skills exam in the chosen field and prove Japanese ability. JLPT N4 or higher, or JFT-Basic, is often used, but exact conditions depend on the field.",
                    "Find an employer in Japan, sign a proper contract, and apply for COE or status change if you are already in Japan."
                ] },
                { title: "Types of work", items: [
                    "Main fields include care work, hotels, food service, food manufacturing, construction, building cleaning, agriculture, fishery, aviation, car maintenance, and others.",
                    "This is usually practical work where discipline, physical stamina, workplace Japanese, and understanding instructions matter.",
                    "Conditions depend strongly on the company, region, and employer support: housing, shifts, overtime, salary, transport, and document support can vary a lot."
                ] },
                { title: "How to search for 特定技能 jobs", items: [
                    "Search with words like 特定技能 求人, 特定技能 外国人 求人, 特定技能 ビザサポート, 特定技能 介護 求人, 特定技能 外食 求人, 特定技能 宿泊 求人.",
                    "Check whether the listing mentions 在留資格変更サポート, 登録支援機関, 寮あり, 交通費支給, 社会保険完備, 外国人歓迎.",
                    "Check the company and agency: who provides support, what deductions are taken, whether housing exists, how much the dorm costs, and what shifts are really like.",
                    "Do not accept jobs that promise a visa without exams, ask for a large advance payment, or refuse to show a proper contract before application."
                ] },
                { title: "Exams and Japanese", items: [
                    "The skills exam depends on the field. Hotels, food service, care work, manufacturing, and other fields use different tests, so choose the field first.",
                    "JFT-Basic is a Japanese test often used for 特定技能. It checks basic Japanese for daily life and work.",
                    "JLPT N4 or higher is also often accepted as Japanese proof, but always check the conditions for your exact field and employer."
                ] },
                { title: "Pitfalls", items: [
                    "Do not assume 特定技能1号 automatically leads to permanent work in Japan. Because of the 5-year limit, plan the next step in advance.",
                    "Read the contract carefully: salary, housing, shifts, overtime, deductions, penalties, support, and resignation conditions.",
                    "Be careful with agencies that promise a visa without exams, without a proper contract, or ask for large money upfront. That is a red flag."
                ] }
            ],
            links: [
                { label: "Official: what 特定技能 is", url: "https://www.ssw.go.jp/en/about/visa/" },
                { label: "特定技能 exams / Prometric", url: "https://www.prometric-jp.com/en/ssw/" },
                { label: "特定技能 exam schedule", url: "https://www.prometric-jp.com/en/ssw/schedule/" },
                { label: "Mynavi 2027 — job search", url: "https://job.mynavi.jp/27/pc/common/displayRelayScreen/displayForLogin?__u=Lw" },
                { label: "YOLO Japan — jobs for foreigners", url: "https://www.yolo-japan.com/en/recruit/job" },
                { label: "GaijinPot Jobs — jobs for foreigners", url: "https://jobs.gaijinpot.com/" },
                { label: "Hello Work — official job search", url: "https://www.hellowork.mhlw.go.jp/" },
                { label: "JFT-Basic — Japanese test", url: "https://www.jpf.go.jp/jft-basic/e/about/index.html" },
                { label: "JFT-Basic — schedule and application", url: "https://www.jpf.go.jp/jft-basic/e/schedule/flow.html" },
                { label: "JLPT — official website", url: "https://www.jlpt.jp/e/" },
                { label: "JLPT in Japan — application and dates", url: "https://www.jlpt.jp/e/application/domestic_index.html" }
            ],
            checklist: [
                "Check the limit: 特定技能1号 is maximum 5 years",
                "Choose a 特定技能 field",
                "Open the Prometric exam schedule",
                "Pass the skills exam",
                "Prove Japanese: JLPT N4 or JFT-Basic",
                "Find an employer",
                "Check the contract and support"
            ]
        },
        career: {
            badge: "Work visa / 就労ビザ",
            title: "Working with a work visa",
            lead: "This path is for people who want to work at a company: IT, office work, translation, engineering, marketing, design, hotel management, international sales, and other professional fields.",
            warning: "A work visa usually must match your education, experience, and real job duties. You cannot take any job if it does not fit the status.",
            salary: {
                title: "Approximate salary",
                note: "For a work visa, the salary should look realistic for the profession and allow normal life in Japan. Very low income can raise questions during renewal.",
                stats: [
                    { label: "Entry-level job", value: "¥220,000–¥300,000 / month", text: "A guide for beginner office, hotel, IT, and international positions." },
                    { label: "IT / experienced specialist", value: "¥300,000–¥450,000+ / month", text: "Strong Japanese, portfolio, experience, and rare skills can raise salary significantly." },
                    { label: "National average", value: "about ¥340,600 / month", text: "This is a general average for regular employees, not a guaranteed level for beginners." }
                ],
                tips: [
                    "Check annual income 年収, bonuses 賞与, overtime pay 残業代, and probation period 試用期間.",
                    "Ask whether fixed overtime is already included in the salary: 固定残業代.",
                    "If the paper job title does not match real work, it is a visa risk."
                ]
            },
            sections: [
                { title: "What you need", items: [
                    "An employer in Japan who is ready to prepare documents and sign a contract.",
                    "A diploma, education, or experience connected to the position. This is especially important for IT and office visas.",
                    "Resume, 職務経歴書, interview, proof of skills, and an explanation of why you fit the position."
                ] },
                { title: "Visa and documents", items: [
                    "A common status for IT and office work is 技術・人文知識・国際業務, but the exact status depends on the profession.",
                    "The company prepares part of the documents; you prepare personal documents, diplomas, experience proof, and status information.",
                    "If you are already in Japan, you usually apply for a status change. If you are abroad, the process goes through COE."
                ] },
                { title: "Where and how to search", items: [
                    "For general search, use Indeed Japan and Hello Work. For IT and web jobs, check Green, Wantedly, and LinkedIn.",
                    "For jobs where English and international experience matter, search on Daijob, CareerCross, and GaijinPot Jobs.",
                    "Search with words like ビザサポート, visa sponsorship, 外国人採用, 英語, 未経験, 正社員, 契約社員, IT, エンジニア, ホテル, マーケティング.",
                    "If you search IT, add your stack: JavaScript, Java, C#, React, インフラ, フロントエンド, バックエンド.",
                    "Check early whether the company can sponsor or support a work visa. Without that, even a good job may not fit."
                ] },
                { title: "Search tips", items: [
                    "Prepare two documents: 履歴書 and 職務経歴書. For IT or design, add a portfolio, GitHub, or project website.",
                    "In a job post, check not only salary but also contract type: 正社員, 契約社員, 派遣, 業務委託.",
                    "Check 固定残業代: sometimes overtime is already included in salary, and real workload can be higher than it looks.",
                    "In interviews, explain why your education, experience, and skills connect to the job. This logic matters for the visa.",
                    "Do not rely on only one platform. Apply through several sites, company websites, and your school career center."
                ] },
                { title: "Limits", items: [
                    "The work must match the visa. For example, an office/IT visa is usually not for simple physical line work or restaurant floor work.",
                    "When changing jobs, notify immigration and make sure the new position also fits your status.",
                    "Renewal depends on contract, income, taxes, insurance, company stability, and whether the job matches the visa."
                ] },
                { title: "Pitfalls", items: [
                    "Black companies, unpaid overtime, very low salary, and vague duties.",
                    "The official job title can differ from the real work — this is a visa risk.",
                    "If Japanese is weak, even a good specialist may have a harder time passing interviews and adapting to the team."
                ] }
            ],
            links: [
                { label: "Indeed Japan — general job search", url: "https://jp.indeed.com/" },
                { label: "LinkedIn Jobs — international and IT jobs", url: "https://www.linkedin.com/jobs/" },
                { label: "Wantedly — startups, IT, and projects", url: "https://www.wantedly.com/" },
                { label: "Green — IT / web / product jobs", url: "https://www.green-japan.com/" },
                { label: "Daijob — bilingual jobs", url: "https://www.daijob.com/" },
                { label: "CareerCross — English/Japanese jobs", url: "https://www.careercross.com/" },
                { label: "GaijinPot Jobs — jobs for foreigners", url: "https://jobs.gaijinpot.com/" },
                { label: "Hello Work — official job search", url: "https://www.hellowork.mhlw.go.jp/" }
            ],
            checklist: [
                "Choose a profession and visa type",
                "Prepare a resume and 職務経歴書",
                "Collect diplomas and experience proof",
                "Find a sponsoring company",
                "Check the contract and real duties"
            ]
        }
    },
    jp: {
        baito: {
            badge: "アルバイト / Part-time work",
            title: "日本でのアルバイト",
            lead: "アルバイトは限られた時間で働くことです。学生にとって生活費の一部を補い、日本語を伸ばす助けになりますが、主な在留目的は仕事ではなく勉強です。",
            warning: "資格外活動許可を取る前に働いてはいけません。雇用主が「大丈夫」と言っても、最終的な責任は自分にあります。",
            salary: {
                title: "おおよその給料",
                note: "下の数字は目安です。実際の金額は都市、シフト、日本語力、経験、深夜時間、会社によって変わります。",
                stats: [
                    { label: "普通の時給", value: "¥1,100〜¥1,500 / 時間", text: "大都市やサービス業では最低賃金より高いことも多いです。深夜勤務や経験で上がる場合もあります。" },
                    { label: "週20時間働く場合", value: "約¥88,000〜¥120,000 / 月", text: "控除前の大まかな計算です：時給 × 時間 × 4週間。" },
                    { label: "週28時間の上限", value: "約¥123,000〜¥168,000 / 月", text: "毎週上限まで入れるのはおすすめしません。勉強と出席率のほうが大事です。" }
                ],
                tips: [
                    "時給だけでなく、交通費、食事、深夜手当、仕事の負担も確認しましょう。",
                    "アルバイト収入はビザ更新で見られることがあるので、時間制限を超えないようにしましょう。",
                    "時給が都道府県の最低賃金より低い場合は注意が必要です。"
                ]
            },
            sections: [
                { title: "どんな仕事か", items: [
                    "コンビニ、カフェ、レストラン、ホテル、キッチン、倉庫、清掃、配達、店舗サポートなどの短時間勤務です。",
                    "学生に向いていますが、ビザと学校のルールを守る必要があります。",
                    "学生は出席率が大切です。仕事で勉強に支障が出ると、ビザ更新で問題になる可能性があります。"
                ] },
                { title: "主なルール", items: [
                    "働き始める前に資格外活動許可を取得します。",
                    "授業期間中は通常週28時間まで、長期休暇中は1日8時間まで働ける場合があります。",
                    "風俗関連ビジネスや、その規則に当たる場所では働けません。"
                ] },
                { title: "準備するもの", items: [
                    "在留カード、パスポート、学生証、銀行口座、電話番号、実際に働ける時間の予定。",
                    "日本語の履歴書と、面接用の短い自己紹介。",
                    "資格外活動許可が在留カードの裏に書かれているか、別紙で出ているか確認します。"
                ] },
                { title: "アルバイトの探し方", items: [
                    "留学生 アルバイト、外国人 アルバイト、英語 アルバイト、コンビニ アルバイト、レストラン アルバイト、ホテル アルバイトなどで検索します。",
                    "京都駅 アルバイト、大阪 アルバイト、烏丸 アルバイトのように地域や駅名を入れると、家や学校の近くで探しやすくなります。",
                    "最初に分かりやすい職場は、コンビニ、カフェ、レストラン、ホテル、キッチン、清掃、倉庫、店舗、外国人客が多い場所です。",
                    "留学生歓迎、外国人歓迎、未経験OK、シフト自由、交通費支給などの言葉を確認しましょう。"
                ] },
                { title: "探すときのポイント", items: [
                    "応募前に、誰か、どこで勉強しているか、いつ働けるか、週何時間働けるかを日本語で言えるように準備します。",
                    "留学生で、許可された時間内だけ働くことを最初に正直に伝えましょう。",
                    "遠すぎる職場は避けたほうがいいです。時給が少し高くても、通勤で体力を使います。",
                    "求人のスクリーンショット、条件、やり取り、給与明細を保存しておくと安心です。",
                    "日本語がまだ弱い場合は、外国人を採用している職場や、学校・知り合いからの紹介を探しましょう。"
                ] },
                { title: "注意点", items: [
                    "時間制限を超えないこと。入管が収入、税金、シフトを確認する場合があります。",
                    "契約なし、理由のない現金払い、学校に言わないでと言われる仕事は避けましょう。",
                    "通勤時間を確認しましょう。遠いアルバイトは交通費と体力を大きく使います。"
                ] }
            ],
            links: [
                { label: "TownWork — アルバイト検索", url: "https://townwork.net/" },
                { label: "Baitoru — エリア・シフト別のアルバイト", url: "https://www.baitoru.com/" },
                { label: "Mynavi Baito — 駅・条件別の求人", url: "https://baito.mynavi.jp/" },
                { label: "Indeed Japan — 求人検索", url: "https://jp.indeed.com/" },
                { label: "GaijinPot Jobs — 外国人向け求人", url: "https://jobs.gaijinpot.com/" },
                { label: "Hello Work — 公式の仕事検索", url: "https://www.hellowork.mhlw.go.jp/" }
            ],
            checklist: [
                "資格外活動許可を取得する",
                "履歴書を準備する",
                "時間制限を確認する",
                "怪しいシフトを避ける",
                "学校の出席率を守る"
            ]
        },
        ssw: {
            badge: "特定技能 / Specified Skilled Worker",
            title: "特定技能",
            lead: "特定技能は、日本で人手が必要な分野で働くための在留資格です。宿泊、外食、介護、清掃、製造、建設など、具体的な職業分野で働きたい人に向いています。",
            warning: "一番大事なのは、特定技能1号は合計5年までという点です。永遠に使える資格ではないため、特定技能2号、別の就労ビザ、または別の計画を早めに考える必要があります。",
            salary: {
                title: "おおよその給料",
                note: "特定技能では、総支給だけでなく、家賃、保険、税金、交通費、食費、寮費などの控除も確認しましょう。",
                stats: [
                    { label: "よくある範囲", value: "¥180,000〜¥280,000 / 月", text: "実務系の分野でよくある目安です。建設、製造、宿泊、地域によって変わります。" },
                    { label: "ルール上の考え方", value: "同じ仕事の日本人より低くしない", text: "特定技能の外国人の給料は、同じような仕事・条件の日本人と同程度である必要があります。" },
                    { label: "控除後の手取り", value: "約¥150,000〜¥230,000 / 月", text: "家賃、保険、税金、残業、会社の条件で大きく変わります。" }
                ],
                tips: [
                    "月給だけでなく、家賃、社会保険、税金、食費、寮費などの控除を確認しましょう。",
                    "残業、夜勤、交通費が支払われるか確認しましょう。",
                    "きちんとした契約なしで高すぎる給料を宣伝している場合は注意が必要です。"
                ]
            },
            sections: [
                { title: "どんな資格か", items: [
                    "特定技能1号と特定技能2号があります。特定技能1号は認められた分野で働く基本ルートです。特定技能2号はより高い技能が必要で、すべての分野で使えるわけではありません。",
                    "特定技能1号の在留期間は合計5年までです。4か月、6か月、1年などで更新することが多いですが、合計で5年を超えることはできません。",
                    "特定技能2号には在留期間の上限がなく、分野によっては家族を呼べます。ただし、より高い技能と対応分野が必要です。"
                ] },
                { title: "取得方法", items: [
                    "特定技能の分野を選び、その分野の技能試験があるか確認します。試験日程はPrometricの公式SSWサイトで確認することが多いです。",
                    "選んだ分野の技能試験に合格し、日本語力を証明します。日本語はJLPT N4以上またはJFT-Basicが使われることが多いですが、条件は分野により異なります。",
                    "日本の雇用主を見つけ、正式な契約を結び、COEまたは在留資格変更の書類を出します。"
                ] },
                { title: "どんな仕事があるか", items: [
                    "主な分野は、介護、宿泊、外食、飲食料品製造、建設、ビルクリーニング、農業、漁業、航空、自動車整備などです。",
                    "実務系の仕事が多く、規律、体力、職場での日本語、指示を理解する力が大切です。",
                    "条件は会社、地域、雇用主の支援によって大きく変わります。住居、シフト、残業、給料、交通費、書類サポートを確認しましょう。"
                ] },
                { title: "特定技能の仕事の探し方", items: [
                    "特定技能 求人、特定技能 外国人 求人、特定技能 ビザサポート、特定技能 介護 求人、特定技能 外食 求人、特定技能 宿泊 求人などで検索します。",
                    "在留資格変更サポート、登録支援機関、寮あり、交通費支給、社会保険完備、外国人歓迎などの記載を確認しましょう。",
                    "会社と仲介者を確認します。誰が支援するか、控除はいくらか、住居はあるか、寮費はいくらか、実際のシフトはどうかを見ましょう。",
                    "試験なしでビザを約束する、先に大きなお金を要求する、申請前に正式な契約を出さない求人は避けましょう。"
                ] },
                { title: "試験と日本語", items: [
                    "技能試験は分野によって違います。宿泊、外食、介護、製造などで試験が異なるため、まず分野を選びます。",
                    "JFT-Basicは特定技能でよく使われる日本語試験です。日常生活と仕事で使う基礎日本語を確認します。",
                    "JLPT N4以上も日本語証明として使えることが多いですが、必ず自分の分野と雇用主の条件を確認しましょう。"
                ] },
                { title: "注意点", items: [
                    "特定技能1号が自動的に日本での長期就労につながるとは考えないほうがいいです。5年の制限があるため、次のステップを早めに考えましょう。",
                    "契約を細かく読みましょう。給料、住居、シフト、残業、控除、罰金、支援、退職条件を確認します。",
                    "試験なし、正式な契約なし、先に高額なお金を要求する仲介者には注意しましょう。"
                ] }
            ],
            links: [
                { label: "公式：特定技能とは", url: "https://www.ssw.go.jp/en/about/visa/" },
                { label: "特定技能試験 / Prometric", url: "https://www.prometric-jp.com/en/ssw/" },
                { label: "特定技能試験日程", url: "https://www.prometric-jp.com/en/ssw/schedule/" },
                { label: "Mynavi 2027 — 仕事検索", url: "https://job.mynavi.jp/27/pc/common/displayRelayScreen/displayForLogin?__u=Lw" },
                { label: "YOLO Japan — 外国人向け求人", url: "https://www.yolo-japan.com/en/recruit/job" },
                { label: "GaijinPot Jobs — 外国人向け求人", url: "https://jobs.gaijinpot.com/" },
                { label: "Hello Work — 公式の仕事検索", url: "https://www.hellowork.mhlw.go.jp/" },
                { label: "JFT-Basic — 日本語試験", url: "https://www.jpf.go.jp/jft-basic/e/about/index.html" },
                { label: "JFT-Basic — 日程と申込み", url: "https://www.jpf.go.jp/jft-basic/e/schedule/flow.html" },
                { label: "JLPT — 公式サイト", url: "https://www.jlpt.jp/e/" },
                { label: "JLPT日本国内 — 申込みと日程", url: "https://www.jlpt.jp/e/application/domestic_index.html" }
            ],
            checklist: [
                "特定技能1号は最大5年までと確認する",
                "特定技能の分野を選ぶ",
                "Prometricの試験日程を開く",
                "技能試験に合格する",
                "日本語を証明する：JLPT N4またはJFT-Basic",
                "雇用主を見つける",
                "契約と支援内容を確認する"
            ]
        },
        career: {
            badge: "就労ビザ / Work visa",
            title: "就労ビザで働く",
            lead: "会社で働きたい人向けのルートです。IT、オフィス、翻訳、エンジニア、マーケティング、デザイン、ホテルマネジメント、海外営業などの専門職が中心です。",
            warning: "就労ビザは、学歴、経験、実際の仕事内容と合っている必要があります。在留資格に合わない仕事はできません。",
            salary: {
                title: "おおよその給料",
                note: "就労ビザでは、給料が職種に対して自然で、日本で普通に生活できる金額であることが大切です。低すぎる給料は更新時に問題になる可能性があります。",
                stats: [
                    { label: "初めての仕事", value: "¥220,000〜¥300,000 / 月", text: "オフィス、ホテル、IT、国際系の初心者向けポジションの目安です。" },
                    { label: "IT / 経験者", value: "¥300,000〜¥450,000+ / 月", text: "日本語力、ポートフォリオ、経験、希少スキルがあると給料が上がりやすいです。" },
                    { label: "全国平均", value: "約¥340,600 / 月", text: "一般労働者の平均目安であり、初心者に保証される金額ではありません。" }
                ],
                tips: [
                    "年収、賞与、残業代、試用期間を確認しましょう。",
                    "固定残業代が給料に含まれているか確認しましょう。",
                    "書類上の職種と実際の仕事が違う場合、ビザ上のリスクがあります。"
                ]
            },
            sections: [
                { title: "必要なもの", items: [
                    "日本で書類作成と契約に協力してくれる雇用主。",
                    "仕事内容と関係する学歴、専攻、経験。ITやオフィス系のビザでは特に重要です。",
                    "履歴書、職務経歴書、面接、スキル証明、なぜその職種に合うかの説明。"
                ] },
                { title: "ビザと書類", items: [
                    "ITやオフィスワークで多い在留資格は技術・人文知識・国際業務ですが、正確な資格は職種によって変わります。",
                    "会社が一部の書類を準備し、本人は個人書類、卒業証明、経験証明、在留状況の情報を準備します。",
                    "すでに日本にいる場合は在留資格変更、海外にいる場合はCOE経由で進めることが多いです。"
                ] },
                { title: "どこでどう探すか", items: [
                    "一般的な仕事探しにはIndeed JapanとHello Workを使えます。ITやWeb系はGreen、Wantedly、LinkedInも見ましょう。",
                    "英語や国際経験が評価される求人はDaijob、CareerCross、GaijinPot Jobsで探せます。",
                    "ビザサポート、visa sponsorship、外国人採用、英語、未経験、正社員、契約社員、IT、エンジニア、ホテル、マーケティングなどで検索します。",
                    "ITならJavaScript、Java、C#、React、インフラ、フロントエンド、バックエンドなど具体的な技術も入れます。",
                    "会社が就労ビザを出せるか、または支援できるかを早めに確認しましょう。"
                ] },
                { title: "探すときのポイント", items: [
                    "履歴書と職務経歴書を準備します。ITやデザインならポートフォリオ、GitHub、制作サイトも用意しましょう。",
                    "求人では給料だけでなく、契約形態：正社員、契約社員、派遣、業務委託も確認します。",
                    "固定残業代を確認しましょう。残業代がすでに給料に含まれていて、実際の負担が重い場合があります。",
                    "面接では、学歴、経験、スキルが仕事内容とどうつながるかを説明しましょう。ビザでも大切な考え方です。",
                    "一つのサイトだけに頼らず、複数サイト、会社の公式採用ページ、学校のキャリアセンターも使いましょう。"
                ] },
                { title: "制限", items: [
                    "仕事は在留資格に合っている必要があります。例えば、オフィス・IT系のビザは単純なライン作業やレストランのホール業務には通常向きません。",
                    "転職したら入管へ届け出をし、新しい仕事も在留資格に合うか確認します。",
                    "更新は契約、収入、税金、保険、会社の安定性、仕事内容とビザの一致で判断されます。"
                ] },
                { title: "注意点", items: [
                    "ブラック企業、未払い残業、低すぎる給料、あいまいな仕事内容に注意しましょう。",
                    "書類上の職種と実際の仕事が違う場合、ビザのリスクになります。",
                    "日本語が弱いと、専門スキルがあっても面接や職場適応が難しくなります。"
                ] }
            ],
            links: [
                { label: "Indeed Japan — 求人検索", url: "https://jp.indeed.com/" },
                { label: "LinkedIn Jobs — 国際求人・IT求人", url: "https://www.linkedin.com/jobs/" },
                { label: "Wantedly — スタートアップ・IT・プロジェクト", url: "https://www.wantedly.com/" },
                { label: "Green — IT / Web / Product求人", url: "https://www.green-japan.com/" },
                { label: "Daijob — bilingual jobs", url: "https://www.daijob.com/" },
                { label: "CareerCross — English/Japanese jobs", url: "https://www.careercross.com/" },
                { label: "GaijinPot Jobs — 外国人向け求人", url: "https://jobs.gaijinpot.com/" },
                { label: "Hello Work — 公式の仕事検索", url: "https://www.hellowork.mhlw.go.jp/" }
            ],
            checklist: [
                "職種とビザの種類を決める",
                "履歴書と職務経歴書を準備する",
                "卒業証明・経験証明を集める",
                "ビザを支援できる会社を見つける",
                "契約と実際の仕事内容を確認する"
            ]
        }
    }
};

const workStaticText = {
    ru: {
        important: "Важно:",
        info: "Информация",
        flipPrompt: "Нажми на карточку, чтобы увидеть подробности.",
        flipAction: "перевернуть",
        usefulLinks: "Полезные ссылки",
        miniChecklist: "Мини-чеклист",
        checklistNote: "Нажимай на пункты — выполненные будут отмечаться зелёным цветом.",
        expandHint: "",
        openAction: "Открыть",
        closeAction: "Закрыть"
    },
    en: {
        important: "Important:",
        info: "Information",
        flipPrompt: "Click the card to see details.",
        flipAction: "flip",
        usefulLinks: "Useful links",
        miniChecklist: "Mini checklist",
        checklistNote: "Click the items — completed ones will be marked.",
        expandHint: "",
        openAction: "Open",
        closeAction: "Close"
    },
    jp: {
        important: "重要：",
        info: "情報",
        flipPrompt: "カードを押すと詳しい内容が見られます。",
        flipAction: "裏返す",
        usefulLinks: "役立つリンク",
        miniChecklist: "ミニチェックリスト",
        checklistNote: "項目を押すと、完了したものにマークが付きます。",
        expandHint: "",
        openAction: "開く",
        closeAction: "閉じる"
    }
};

function getWorkLanguage() {
    return window.appI18n && typeof window.appI18n.getLanguage === "function" ? window.appI18n.getLanguage() : "ru";
}

function workText(key) {
    const language = getWorkLanguage();
    return (workStaticText[language] && workStaticText[language][key]) || workStaticText.ru[key] || key;
}

function getLocalizedWorkPathData(pathKey) {
    const language = getWorkLanguage();
    return (workPathDataByLang[language] && workPathDataByLang[language][pathKey]) || workPathData[pathKey];
}


const workGlossaryByLang = {
    ru: {
        title: "Сложные слова в этом разделе",
        baito: [
            { term: "資格外活動許可", text: "Разрешение для студента работать вне основной цели студенческого статуса." },
            { term: "在留カード", text: "Карта проживания иностранца. На ней указан твой статус, срок и адрес." },
            { term: "履歴書", text: "Японское резюме для подработки или работы." },
            { term: "給与明細", text: "Расчётный лист зарплаты: сколько начислили и что удержали." }
        ],
        ssw: [
            { term: "特定技能1号", text: "Первый тип SSW. Можно работать в разрешённых сферах, но общий срок ограничен." },
            { term: "特定技能2号", text: "Более высокий тип SSW. Он сложнее, но даёт больше возможностей по сроку и семье." },
            { term: "JFT-Basic", text: "Тест базового японского для некоторых рабочих статусов и сфер." },
            { term: "COE", text: "Certificate of Eligibility — документ из Японии перед долгосрочной визой." }
        ],
        career: [
            { term: "在留資格", text: "Статус проживания. В Японии это важнее, чем слово «виза» в бытовом смысле." },
            { term: "技術・人文知識・国際業務", text: "Один из популярных рабочих статусов для IT, офиса, перевода, бизнеса и международной работы." },
            { term: "職務経歴書", text: "Подробное описание опыта работы, проектов и навыков." },
            { term: "在留資格変更", text: "Смена статуса проживания, например со студенческого на рабочий." }
        ]
    },
    en: {
        title: "Difficult words in this section",
        baito: [
            { term: "資格外活動許可", text: "Permission for students to work outside their main student activity." },
            { term: "在留カード", text: "Residence card showing your status, period of stay, and address." },
            { term: "履歴書", text: "Japanese resume for part-time or full-time work." },
            { term: "給与明細", text: "Payslip showing salary and deductions." }
        ],
        ssw: [
            { term: "特定技能1号", text: "SSW type 1. It allows work in covered fields, but the total period is limited." },
            { term: "特定技能2号", text: "SSW type 2. It is harder to obtain but gives more options for stay period and family." },
            { term: "JFT-Basic", text: "Basic Japanese test used for some work-status routes and fields." },
            { term: "COE", text: "Certificate of Eligibility, usually needed before a long-term visa application." }
        ],
        career: [
            { term: "在留資格", text: "Status of residence. Inside Japan, this is more important than the casual word visa." },
            { term: "技術・人文知識・国際業務", text: "A common work status for IT, office work, translation, business, and international services." },
            { term: "職務経歴書", text: "Detailed career history document showing experience, projects, and skills." },
            { term: "在留資格変更", text: "Changing status of residence, for example from student to work status." }
        ]
    },
    jp: {
        title: "このセクションの難しい言葉",
        baito: [
            { term: "資格外活動許可", text: "学生が本来の活動以外で働くための許可です。" },
            { term: "在留カード", text: "在留資格、在留期間、住所などが書かれているカードです。" },
            { term: "履歴書", text: "アルバイトや就職で使う日本の履歴書です。" },
            { term: "給与明細", text: "給料と控除額が書かれた明細です。" }
        ],
        ssw: [
            { term: "特定技能1号", text: "対象分野で働ける在留資格です。通算の在留期間に上限があります。" },
            { term: "特定技能2号", text: "より高い技能が必要な在留資格です。期間や家族帯同の面で選択肢が広がります。" },
            { term: "JFT-Basic", text: "仕事の在留資格や分野で使われることがある基礎日本語テストです。" },
            { term: "COE", text: "在留資格認定証明書です。長期ビザ申請の前に必要になることが多い書類です。" }
        ],
        career: [
            { term: "在留資格", text: "日本で何をしてよいかを示す資格です。日常的な『ビザ』という言葉より大切です。" },
            { term: "技術・人文知識・国際業務", text: "IT、オフィス、通訳、ビジネス、国際業務などでよく使われる在留資格です。" },
            { term: "職務経歴書", text: "経験、プロジェクト、スキルを詳しく書く書類です。" },
            { term: "在留資格変更", text: "学生から就労など、在留資格を変える手続きです。" }
        ]
    }
};

function getWorkGlossary(pathKey) {
    const language = getWorkLanguage();
    const pack = workGlossaryByLang[language] || workGlossaryByLang.ru;
    return {
        title: pack.title,
        terms: pack[pathKey] || []
    };
}

function renderWorkTermGuide(pathKey) {
    const glossary = getWorkGlossary(pathKey);

    if (!glossary.terms.length) {
        return "";
    }

    return `
        <details class="simple-term-box work-term-guide term-drawer">
            <summary class="simple-term-summary">
                <span class="simple-term-icon">🧩</span>
                <h4>${glossary.title}</h4>
                <span class="term-drawer-hint">${workText("openAction")}</span>
            </summary>
            <div class="term-drawer-content">
                <div class="simple-term-grid">
                    ${glossary.terms.map(function (item) {
        return `
                        <article class="simple-term-item">
                            <span class="simple-term-word">${item.term}</span>
                            <p>${item.text}</p>
                        </article>
                    `;
    }).join("")}
                </div>
            </div>
        </details>
    `;
}

function renderWorkSalaryCard(salary) {
    if (!salary) {
        return "";
    }

    return `
        <section class="work-salary-card">
            <div class="work-salary-head">
                <h4>${salary.title}</h4>
                <p>${salary.note}</p>
            </div>

            <div class="work-salary-grid">
                ${salary.stats.map(function (item) {
        return `
                    <article class="work-salary-stat">
                        <span>${item.label}</span>
                        <strong>${item.value}</strong>
                        <p>${item.text}</p>
                    </article>
                `;
    }).join("")}
            </div>

            <ul class="work-salary-tips">
                ${salary.tips.map(function (tip) {
        return `<li>${tip}</li>`;
    }).join("")}
            </ul>
        </section>
    `;
}

function renderWorkFlipCard(title, contentHtml, extraClass) {
    return `
        <section class="work-flip-card ${extraClass || ""}" tabindex="0" role="button" aria-pressed="false">
            <div class="work-flip-inner">
                <div class="work-flip-face work-flip-front">
                    <span class="work-flip-kicker">${workText("info")}</span>
                    <h4>${title}</h4>
                    <p>${workText("flipPrompt")}</p>
                    <span class="work-flip-hint">${workText("flipAction")}</span>
                </div>

                <div class="work-flip-face work-flip-back">
                    <div class="work-flip-back-top">
                        <h4>${title}</h4>
                    </div>

                    <div class="work-flip-content">
                        ${contentHtml}
                    </div>
                </div>
            </div>
        </section>
    `;
}


function renderWorkExpandCard(title, contentHtml, extraClass) {
    return `
        <section class="work-expand-card ${extraClass || ""}">
            <button class="work-expand-card-button" type="button" aria-expanded="false">
                <span class="work-expand-card-copy">
                    <span class="work-expand-card-title">${title}</span>
                </span>
                <span class="work-expand-open-pill">${workText("openAction")}</span>
            </button>

            <div class="work-expand-card-content" hidden>
                <div class="work-expand-card-inner">
                    ${contentHtml}
                </div>
            </div>
        </section>
    `;
}

function renderWorkSectionCard(section) {
    return renderWorkExpandCard(
        section.title,
        `
            <ul>
                ${section.items.map(function (item) {
            return `<li>${item}</li>`;
        }).join("")}
            </ul>
        `,
        "work-info-card"
    );
}

function renderWorkLinksCard(links) {
    if (!links || links.length === 0) {
        return "";
    }

    return renderWorkExpandCard(
        workText("usefulLinks"),
        `
            <div class="work-links-grid">
                ${links.map(function (link) {
            return `<a class="work-link-button" href="${link.url}" target="_blank" rel="noopener noreferrer">${link.label}</a>`;
        }).join("")}
            </div>
        `,
        "work-links work-expand-card-wide"
    );
}

function renderWorkChecklistCard(checklist) {
    return renderWorkExpandCard(
        workText("miniChecklist"),
        `
            <p class="work-checklist-note">${workText("checklistNote")}</p>
            <div class="work-checklist-items">
                ${checklist.map(function (item) {
            return `<button class="work-checklist-button" type="button" aria-pressed="false"><span class="work-check-icon">✓</span>${item}</button>`;
        }).join("")}
            </div>
        `,
        "work-checklist work-expand-card-wide"
    );
}

function activateWorkFlipCards(container) {
    container.querySelectorAll(".work-flip-card").forEach(function (card) {
        function toggleCard() {
            const isFlipped = card.classList.toggle("is-flipped");
            card.setAttribute("aria-pressed", isFlipped ? "true" : "false");
        }

        card.addEventListener("click", function (event) {
            if (event.target.closest("a") || event.target.closest("button")) {
                return;
            }

            toggleCard();
        });

        card.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleCard();
            }
        });
    });
}


function activateWorkExpandCards(container) {
    const expandableCards = Array.from(container.querySelectorAll(".work-expand-card"));

    function setCardState(card, isOpen) {
        const button = card.querySelector(".work-expand-card-button");
        const content = card.querySelector(".work-expand-card-content");
        const pill = card.querySelector(".work-expand-open-pill");

        if (!button || !content) {
            return;
        }

        card.classList.toggle("is-expanded", isOpen);
        button.setAttribute("aria-expanded", isOpen ? "true" : "false");

        if (pill) {
            pill.textContent = isOpen ? workText("closeAction") : workText("openAction");
        }

        // Instant open/close without slide animation.
        content.hidden = !isOpen;
        content.style.maxHeight = "";
        content.style.opacity = "";
        content.style.transform = "";
    }

    expandableCards.forEach(function (card) {
        const button = card.querySelector(".work-expand-card-button");
        const content = card.querySelector(".work-expand-card-content");

        if (!button || !content) {
            return;
        }

        setCardState(card, false);

        button.addEventListener("click", function () {
            const nextOpen = !card.classList.contains("is-expanded");
            setCardState(card, nextOpen);
        });
    });
}

function renderWorkPath(pathKey) {
    const data = getLocalizedWorkPathData(pathKey);

    if (!workPathResult || !data) {
        return;
    }

    workPathResult.innerHTML = `
        <div class="work-detail-card">
            <div class="work-detail-head">
                <h3>${data.title}</h3>
                <p>${data.lead}</p>
            </div>

            <div class="work-detail-warning">
                <strong>${workText("important")}</strong>
                <span>${data.warning}</span>
            </div>

            ${renderWorkTermGuide(pathKey)}

            ${renderWorkSalaryCard(data.salary)}

            <div class="work-expand-card-grid">
                ${data.sections.map(function (section) {
        return renderWorkSectionCard(section);
    }).join("")}
                ${renderWorkLinksCard(data.links)}
                ${renderWorkChecklistCard(data.checklist)}
            </div>
        </div>
    `;

    activateWorkFlipCards(workPathResult);
    activateWorkExpandCards(workPathResult);

    if (window.JSGWorkGuide) {
        const entry = document.createElement("div"); entry.className = "work-detail-warning work-route-entry";
        JSGWorkGuide.entry(entry, pathKey === "career" ? "company" : pathKey, window.appI18n?.getLanguage?.() || "ru");
        workPathResult.prepend(entry);
    }

    workPathResult.querySelectorAll(".work-checklist-button").forEach(function (button) {
        button.addEventListener("click", function () {
            const isDone = button.classList.toggle("is-done");
            button.setAttribute("aria-pressed", isDone ? "true" : "false");
        });
    });

    showElement(workPathResult);
    scrollToElement(workPathResult);
}

function resetWorkPathResult() {
    clearActiveCards("[data-work-path]");

    if (workPathResult) {
        workPathResult.innerHTML = "";
        hideElement(workPathResult);
    }
}

const requirementI18nByLang = {
    "titles": {
        "en": {
            "Паспорт": "Passport",
            "Фото": "Photo",
            "Анкета школы": "School application form",
            "Мотивационное письмо / причина обучения": "Motivation letter / reason for study",
            "Документ об окончании школы / колледжа / университета": "Graduation document from school / college / university",
            "Справка из банка спонсора или своя справка": "Sponsor bank statement or your own bank statement",
            "Документы о доходах спонсора": "Sponsor income documents",
            "Объяснение происхождения денег": "Explanation of source of funds",
            "JLPT не всегда обязателен, но N5–N4 сильно помогает": "JLPT is not always required, but N5–N4 helps a lot",
            "Для студенческой визы школа обычно подаёт документы на COE": "For a student visa, the school usually applies for COE",
            "Аттестат / диплом о 12 годах образования": "Certificate / diploma proving 12 years of education",
            "Оценки / выписка оценок": "Grades / transcript",
            "Перевод документов на английский или японский": "Document translation into English or Japanese",
            "Мотивационное эссе / объяснение цели поступления": "Motivation essay / admission purpose statement",
            "Рекомендательные письма, если требует программа": "Recommendation letters if required by the program",
            "Для программ на японском: часто нужен JLPT N1–N2 и/или EJU": "For Japanese-taught programs: JLPT N1–N2 and/or EJU are often required",
            "Для сильных японских программ: EJU по японскому часто важнее самого JLPT": "For strong Japanese programs, EJU Japanese is often more important than JLPT",
            "Для программ на английском: TOEFL / IELTS / SAT / ACT / IB / A-Level — зависит от университета": "For English-taught programs: TOEFL / IELTS / SAT / ACT / IB / A-Level depending on university",
            "Финансовые документы для визы и оплаты": "Financial documents for visa and payment",
            "После принятия — COE и студенческая виза": "After acceptance — COE and student visa",
            "Документы об окончании школы / колледжа / университета": "Education completion documents",
            "Подтверждение 12 лет образования": "Proof of 12 years of education",
            "Сертификат японского языка: часто JLPT N2 или эквивалент": "Japanese language certificate: often JLPT N2 or equivalent",
            "Иногда принимают EJU по японскому языку 200+ или BJT 400+": "Sometimes EJU Japanese 200+ or BJT 400+ is accepted",
            "Справка об окончании японской языковой школы, если поступаешь из Японии": "Japanese language school completion certificate if applying from Japan",
            "Посещаемость языковой школы часто важна: лучше держать 90%+": "Language school attendance is often important: aim for 90%+",
            "Мотивационное письмо": "Motivation letter",
            "Собеседование на японском": "Interview in Japanese",
            "Финансовые документы для оплаты учёбы и жизни": "Financial documents for tuition and living costs",
            "После принятия — оформление или продление студенческой визы": "After acceptance — student visa application or renewal"
        },
        "jp": {
            "Паспорт": "パスポート",
            "Фото": "写真",
            "Анкета школы": "学校の申請書",
            "Мотивационное письмо / причина обучения": "志望理由書 / 学習理由",
            "Документ об окончании школы / колледжа / университета": "学校・カレッジ・大学の卒業証明書類",
            "Справка из банка спонсора или своя справка": "スポンサーまたは本人の銀行残高証明",
            "Документы о доходах спонсора": "スポンサーの収入証明書類",
            "Объяснение происхождения денег": "資金の出所説明",
            "JLPT не всегда обязателен, но N5–N4 сильно помогает": "JLPTは必須でない場合もありますが、N5〜N4があると有利です",
            "Для студенческой визы школа обычно подаёт документы на COE": "留学ビザでは、通常学校がCOE申請を行います",
            "Аттестат / диплом о 12 годах образования": "12年の教育を証明する卒業証明書・学歴書類",
            "Оценки / выписка оценок": "成績表 / 成績証明書",
            "Перевод документов на английский или японский": "書類の英語または日本語訳",
            "Мотивационное эссе / объяснение цели поступления": "志望理由書 / 入学目的の説明",
            "Рекомендательные письма, если требует программа": "プログラムが求める場合の推薦状",
            "Для программ на японском: часто нужен JLPT N1–N2 и/или EJU": "日本語課程ではJLPT N1〜N2やEJUが必要なことが多いです",
            "Для сильных японских программ: EJU по японскому часто важнее самого JLPT": "難関の日本語課程では、JLPTよりEJU日本語が重要な場合があります",
            "Для программ на английском: TOEFL / IELTS / SAT / ACT / IB / A-Level — зависит от университета": "英語課程ではTOEFL / IELTS / SAT / ACT / IB / A-Levelなどが大学により必要です",
            "Финансовые документы для визы и оплаты": "ビザと支払いのための資金証明書類",
            "После принятия — COE и студенческая виза": "合格後：COEと留学ビザ",
            "Документы об окончании школы / колледжа / университета": "学校・カレッジ・大学の卒業書類",
            "Подтверждение 12 лет образования": "12年教育の証明",
            "Сертификат японского языка: часто JLPT N2 или эквивалент": "日本語能力証明：JLPT N2または同等が多いです",
            "Иногда принимают EJU по японскому языку 200+ или BJT 400+": "EJU日本語200点以上またはBJT400点以上が認められる場合があります",
            "Справка об окончании японской языковой школы, если поступаешь из Японии": "日本から出願する場合の日本語学校修了証明",
            "Посещаемость языковой школы часто важна: лучше держать 90%+": "日本語学校の出席率は重要です。90%以上を目指しましょう",
            "Мотивационное письмо": "志望理由書",
            "Собеседование на японском": "日本語面接",
            "Финансовые документы для оплаты учёбы и жизни": "学費と生活費のための資金証明書類",
            "После принятия — оформление или продление студенческой визы": "合格後：留学ビザ申請または更新"
        }
    },
    "summaries": {
        "en": {
            "language": {
                "language": "You can often start almost from zero, but N5–N4 makes life easier. If your goal is a university or professional college in Japanese, aim for N2 after language school; strong universities often require N1 + EJU.",
                "money": "You usually need to show enough funds for tuition and living costs. For one year, a safer range is roughly ¥1,800,000–¥2,500,000+, depending on school, city, and visa situation."
            },
            "university": {
                "language": "For Japanese-taught programs, the main target is JLPT N1/N2 + EJU. English programs are a separate route and should not be the main focus if you want to study in Japanese.",
                "money": "National universities are usually cheaper: about ¥535,800 per year + entrance fee. Private universities can cost around ¥1,200,000–¥2,000,000+ per year."
            },
            "college": {
                "language": "Most 専門学校 teach in Japanese. Official requirements may allow N2, EJU 200+, BJT 400+, or language school completion, but for IT/game/design N2+ is a realistic target.",
                "money": "Many professional colleges cost about ¥900,000–¥1,700,000+ for the first year. IT, game technology, and design are often closer to the upper end."
            }
        },
        "jp": {
            "language": {
                "language": "ほぼゼロから行ける学校もありますが、N5〜N4があると安心です。大学や専門学校を日本語で目指すなら、日本語学校後はN2、難関大学ならN1＋EJUが目安です。",
                "money": "通常、学費と生活費を払える資金証明が必要です。1年なら学校・都市・ビザ状況により、約¥1,800,000〜¥2,500,000以上の余裕があると安心です。"
            },
            "university": {
                "language": "日本語課程ではJLPT N1/N2＋EJUが主な目安です。英語課程は別ルートなので、日本語で学びたい場合は主目標にしない方がよいです。",
                "money": "国立大学は比較的安く、年約¥535,800＋入学料が目安です。私立大学は年約¥1,200,000〜¥2,000,000以上になることがあります。"
            },
            "college": {
                "language": "ほとんどの専門学校は日本語授業です。公式条件ではN2、EJU200点以上、BJT400点以上、日本語学校修了などが認められる場合がありますが、IT・ゲーム・デザインならN2以上が現実的です。",
                "money": "多くの専門学校は1年目で約¥900,000〜¥1,700,000以上です。IT、ゲーム技術、デザイン系は高めになりやすいです。"
            }
        }
    }
};

function getRequirementInfo(item) {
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


function getLocalizedRequirementTitle(item) {
    if (item && typeof item === "object") {
        return item.title;
    }

    return String(item || "");
}

function getGenericRequirementBullets(language) {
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

function getLocalizedRequirements(type) {
    const language = getInstitutionFilterLanguage();
    const data = moveData[type] && moveData[type].requirements;

    if (!data || language === "ru") {
        return data;
    }

    const titles = (requirementI18nByLang.titles[language] || {});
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

function renderRequirementButtons(items) {
    return items.map(function (item, index) {
        const activeClass = index === 0 ? "active" : "";

        return `
            <button class="requirement-button ${activeClass}" type="button" data-requirement-index="${index}">
                <span>${index + 1}</span>
                ${escapeInstitutionHtml(getLocalizedRequirementTitle(item))}
            </button>
        `;
    }).join("");
}

function renderRequirementDetail(item) {
    const info = getRequirementInfo(item);

    return `
        <div class="requirement-detail-card">
            <h4>${escapeInstitutionHtml(info.title)}</h4>

            <p>${escapeInstitutionHtml(info.description)}</p>

            <ul>
                ${info.bullets.map(function (bullet) {
        return `<li>${escapeInstitutionHtml(bullet)}</li>`;
    }).join("")}
            </ul>
        </div>
    `;
}

function activateRequirementButtons() {
    const buttons = document.querySelectorAll(".requirement-button");
    const detailWrap = document.getElementById("requirementDetailWrap");

    buttons.forEach(function (button) {
        button.addEventListener("click", function () {
            const index = Number(button.getAttribute("data-requirement-index"));
            const item = currentRequirementItems[index];

            buttons.forEach(function (btn) {
                btn.classList.remove("active");
            });

            button.classList.add("active");

            if (detailWrap && item) {
                detailWrap.innerHTML = renderRequirementDetail(item);
            }
        });
    });
}


function activateRequirementsToggle() {
    const toggleButton = document.getElementById("requirementsToggleBtn");
    const toggleContent = document.getElementById("requirementsToggleContent");
    const toggleState = document.getElementById("requirementsToggleState");

    if (!toggleButton || !toggleContent || !toggleState) {
        return;
    }

    toggleButton.addEventListener("click", function () {
        const isHidden = toggleContent.classList.contains("hidden-content");

        if (isHidden) {
            toggleContent.classList.remove("hidden-content");
            toggleButton.classList.add("active");
            toggleButton.setAttribute("aria-expanded", "true");
            toggleState.textContent = t("requirementsCloseBtn");
            return;
        }

        toggleContent.classList.add("hidden-content");
        toggleButton.classList.remove("active");
        toggleButton.setAttribute("aria-expanded", "false");
        toggleState.textContent = t("requirementsOpenBtn");
    });
}


/* ===== Institution search, filters and price sorting ===== */

let currentInstitutionType = "";

const institutionI18n = {
    "en": {
        "ISI Japanese Language School": {
            "level": "Beginner level is possible; for further admission it is better to aim for N2.",
            "cost": "Approx.: first year about ¥834,000–¥1,044,000 depending on campus and course.",
            "direction": "Japanese, JLPT, EJU, admission, career",
            "audience": "For students who want a large school with several campuses and a clear academic route.",
            "review": "Often mentioned as a large, easy-to-understand option. Plus: structure and campuses; minus: the atmosphere may be less personal.",
            "tags": [
                "large school",
                "admission",
                "many campuses"
            ]
        },
        "GenkiJACS": {
            "level": "Beginner to advanced; more conversation-focused.",
            "cost": "Approx.: standard course around ¥36,000 per week; check long-term prices separately.",
            "direction": "Conversation Japanese, culture, short- and long-term study",
            "audience": "For students who want small classes and more real-life Japanese, especially without a kanji background.",
            "review": "Often mentioned on Reddit for Western students and speaking practice. For university admission, check academic support separately.",
            "tags": [
                "small classes",
                "conversation Japanese",
                "Western students"
            ]
        },
        "Kudan Institute of Japanese Language": {
            "level": "Beginner to advanced; JLPT and conversation courses are available.",
            "cost": "Approx.: registration fee ¥20,000 + tuition from weekly courses; check long-term prices by intake.",
            "direction": "Conversation Japanese, JLPT, culture, homestay",
            "audience": "For students who want Tokyo, speaking practice, and cultural activities.",
            "review": "Often considered for practical Japanese and cultural experience. Before choosing, check fresh reviews for the exact course.",
            "tags": [
                "Tokyo",
                "homestay",
                "culture"
            ]
        },
        "KAI Japanese Language School": {
            "level": "Beginner to advanced; intensive study with digital learning.",
            "cost": "Approx.: depends on the course; check current tuition on the official site.",
            "direction": "Intensive Japanese, digital learning, preparation for further study",
            "audience": "For students who want a modern school in Tokyo and a systematic approach to Japanese.",
            "review": "Often appears in agency lists and discussions. It may be above average in price, so compare tuition and schedule carefully.",
            "tags": [
                "Tokyo",
                "intensive",
                "digital learning"
            ]
        },
        "ALA Academy of Language Arts": {
            "level": "Beginner to advanced; strong focus on practical Japanese.",
            "cost": "Approx.: from ¥205,000 for 3 months in some tables; check the current intake.",
            "direction": "Practical Japanese, conversation Japanese, long-term study",
            "audience": "For students who value speaking practice and a more home-like atmosphere.",
            "review": "Good for students who want not only tests but also practical communication. For an academic route, check admission support.",
            "tags": [
                "conversation Japanese",
                "Tokyo",
                "practice"
            ]
        },
        "Kyoto Minsai Japanese Language School": {
            "level": "Beginner to advanced; suitable for preparation for college / university.",
            "cost": "Approx.: entrance fee ¥55,000 + tuition around ¥750,000; check by course.",
            "direction": "Japanese, JLPT, admission, life in Kyoto",
            "audience": "For students who want Kyoto and a calmer environment than Tokyo.",
            "review": "Good for those who specifically want to study in Kyoto. Check student mix, schedule, and admission support separately.",
            "tags": [
                "Kyoto",
                "calmer than Tokyo",
                "admission"
            ]
        },
        "Akamonkai Japanese Language School": {
            "level": "Beginner to advanced; strong academic pace, JLPT / EJU.",
            "cost": "Approx.: 1 year around ¥810,000; 2 years around ¥1,530,000 in older tables; check current prices.",
            "direction": "JLPT, EJU, admission, job search",
            "audience": "For students who want a large school in Tokyo and are ready for a stricter academic pace.",
            "review": "Often discussed on Reddit, with mixed reviews. Read recent reviews and conditions carefully before choosing.",
            "tags": [
                "Tokyo",
                "EJU",
                "academic pace"
            ]
        },
        "Yoshida Institute of Japanese Language": {
            "level": "Beginner to advanced; preparation for further education.",
            "cost": "Approx.: around ¥807,000 per year in guides; check current tuition.",
            "direction": "Japanese, admission to university or professional college",
            "audience": "For students who want to study near Waseda and prepare for further admission.",
            "review": "A more academic option. Compare it with other Tokyo schools by schedule and EJU support.",
            "tags": [
                "Tokyo",
                "Waseda",
                "admission"
            ]
        },
        "Coto Japanese Academy": {
            "level": "Beginner to advanced; conversation and business Japanese.",
            "cost": "Approx.: depends on format; often short-term or regular lessons, not always a student visa route.",
            "direction": "Conversation Japanese, regular lessons, business Japanese",
            "audience": "For people already in Japan who want to improve spoken Japanese.",
            "review": "Often recommended on Reddit for speaking practice. For student visa and academic admission, check conditions separately.",
            "tags": [
                "conversation Japanese",
                "Tokyo",
                "Yokohama"
            ]
        },
        "Tokyo Central Japanese Language School — TCJ": {
            "level": "Beginner to advanced; JLPT / EJU / admission.",
            "cost": "Approx.: check the current intake.",
            "direction": "Japanese, JLPT, EJU, admission",
            "audience": "For students who want to study in central Tokyo and prepare for further admission.",
            "review": "A classic Tokyo option. Check recent reviews about teachers and student composition in advance.",
            "tags": [
                "Tokyo",
                "JLPT",
                "admission"
            ]
        },
        "ARC Tokyo Japanese Language School": {
            "level": "Beginner to advanced; admission and career route.",
            "cost": "Approx.: check the current price list.",
            "direction": "Japanese, admission, career preparation",
            "audience": "For students who want a school with different goals: JLPT, admission, and work.",
            "review": "A suitable academic option. Check reviews for the exact campus before choosing.",
            "tags": [
                "Tokyo",
                "Kyoto",
                "career"
            ]
        },
        "Shinjuku Japanese Language Institute — SNG / SJLI": {
            "level": "Beginner to advanced; Ezoe method and JLPT preparation.",
            "cost": "Approx.: check the current tuition on the official site.",
            "direction": "Japanese, JLPT, speaking foundation, long-term study",
            "audience": "For students who want Tokyo and a school often discussed among foreigners.",
            "review": "Positive reviews and recommendations appear on Reddit, but compare intensity, homework, and visa support.",
            "tags": [
                "Tokyo",
                "Shinjuku",
                "JLPT"
            ]
        },
        "KCP International Japanese Language School": {
            "level": "Beginner to advanced; academic Japanese and JLPT.",
            "cost": "Approx.: depends on length and program; check long-term prices separately.",
            "direction": "Intensive Japanese, academic path, cultural program",
            "audience": "For students who want a structured intensive school in Tokyo and a serious language base.",
            "review": "Often appears in long-term study lists; assess the pace and workload in advance.",
            "tags": [
                "Tokyo",
                "intensive",
                "academic Japanese"
            ]
        },
        "Naganuma School — Tokyo School of Japanese Language": {
            "level": "Beginner to advanced; business Japanese is available.",
            "cost": "Approx.: check by course and length.",
            "direction": "Japanese, business Japanese, admission, adult learners",
            "audience": "For students who want a more classic school with business Japanese and a serious atmosphere.",
            "review": "Recommended in Reddit discussions for adult students and business Japanese.",
            "tags": [
                "Tokyo",
                "business Japanese",
                "adults"
            ]
        },
        "Nihongo Center": {
            "level": "Beginner to advanced; JLPT and practical Japanese.",
            "cost": "Approx.: check by length and visa course.",
            "direction": "Japanese, Kyoto life, JLPT, practical communication",
            "audience": "For students who want to study in Kyoto and live in a calmer cultural environment.",
            "review": "Often considered in Kyoto together with Kyoto Minsai and ARC Kyoto.",
            "tags": [
                "Kyoto",
                "JLPT",
                "culture"
            ]
        },
        "Communica Institute": {
            "level": "Beginner to advanced; Japanese for admission and communication.",
            "cost": "Approx.: check the long-term course.",
            "direction": "Japanese, academic Japanese, life in Kansai",
            "audience": "For students who want Kansai but not necessarily Kyoto or Osaka.",
            "review": "A good option to compare if you want Kansai and a calmer city than Osaka.",
            "tags": [
                "Kobe",
                "Kansai",
                "academic Japanese"
            ]
        },
        "YAMASA Institute": {
            "level": "Beginner to advanced; intensive Japanese courses.",
            "cost": "Approx.: depends on program and housing; check the official site.",
            "direction": "Intensive Japanese, long-term study, life outside Tokyo",
            "audience": "For students who want fewer distractions, a calm city, and a dense language environment.",
            "review": "A useful option for those who do not want Tokyo and are looking for a study-focused atmosphere.",
            "tags": [
                "Aichi",
                "intensive",
                "not Tokyo"
            ]
        },
        "Kyoto University": {
            "level": "Japanese track: usually EJU + high Japanese; aim for JLPT N1. Kyoto iUP in English is a separate bonus.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Engineering, natural sciences, economics, humanities, informatics, research",
            "audience": "For very strong students who want a top national university and are ready for high competition.",
            "tags": [
                "Kyoto",
                "top",
                "Japanese N1"
            ]
        },
        "The University of Tokyo": {
            "level": "Japanese track: EJU + very high Japanese, usually N1 level. PEAK in English is a separate route.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Science, engineering, humanities, economics, law, medicine, research",
            "audience": "For candidates with a very strong academic base and readiness to study in Japanese among Japanese students.",
            "tags": [
                "Tokyo",
                "top",
                "EJU"
            ]
        },
        "Osaka University": {
            "level": "Japanese track: EJU + high Japanese, usually N1/N2 depending on faculty.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Engineering, foreign languages, science, medicine, economics, humanities",
            "audience": "For students who want a strong national university in Kansai and are ready for a Japanese academic environment.",
            "tags": [
                "Osaka",
                "national",
                "Japanese track"
            ]
        },
        "Tohoku University": {
            "level": "Japanese track: EJU + high Japanese; aim for N1. FGL in English is a bonus.",
            "cost": "Approx.: national university; check current tuition because rules for international students may change.",
            "direction": "Engineering, natural sciences, medicine, economics, agriculture, research",
            "audience": "For strong students interested in research and engineering outside Tokyo.",
            "tags": [
                "Sendai",
                "research",
                "engineering"
            ]
        },
        "Nagoya University": {
            "level": "Japanese track: official pages mention JLPT N1 or equivalent; G30 in English is a bonus.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Engineering, automotive engineering, science, law, economics, biology",
            "audience": "For students who want a strong national university in Chubu and are interested in engineering/science.",
            "tags": [
                "Nagoya",
                "N1",
                "engineering"
            ]
        },
        "Kyushu University": {
            "level": "Japanese track: EJU + high Japanese, usually N1/N2; English programs exist separately.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Engineering, information science, economics, agriculture, design, science",
            "audience": "For students who want a strong national university and a more affordable city than Tokyo.",
            "tags": [
                "Fukuoka",
                "national",
                "design"
            ]
        },
        "Hokkaido University": {
            "level": "Japanese track: EJU + high Japanese; aim for N1/N2. English programs exist separately.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Science, engineering, agriculture, veterinary medicine, humanities, economics",
            "audience": "For students who want a national university, campus life, and a calmer environment in Hokkaido.",
            "tags": [
                "Sapporo",
                "campus",
                "N1/N2"
            ]
        },
        "University of Tsukuba": {
            "level": "Japanese track: EJU + Japanese N1/N2; English programs exist separately.",
            "cost": "Approx.: national university — about ¥535,800/year + entrance fee around ¥282,000.",
            "direction": "Informatics, design, sports, interdisciplinary sciences, engineering, education",
            "audience": "For students who want a research environment, a campus city, and not necessarily Tokyo.",
            "tags": [
                "Tsukuba",
                "science",
                "campus"
            ]
        },
        "Waseda University": {
            "level": "Japanese track: usually high Japanese + EJU/internal selection; English programs exist separately.",
            "cost": "Approx.: private university, often around ¥1,200,000–¥1,800,000+ per year.",
            "direction": "Political science, economics, culture, social sciences, engineering, international programs",
            "audience": "For students who want a prestigious private university in Tokyo and are ready for higher tuition.",
            "tags": [
                "Tokyo",
                "private",
                "Japanese/English"
            ]
        },
        "Keio University": {
            "level": "Japanese track: high Japanese, usually N1/N2 + faculty requirements. PEARL/GIGA in English is a bonus.",
            "cost": "Approx.: private university, usually more expensive than national universities; check by faculty.",
            "direction": "Economics, business, law, engineering, informatics, policy, medicine",
            "audience": "For students who want a strong private university and are ready to compete with Japanese applicants.",
            "tags": [
                "Tokyo",
                "private",
                "business"
            ]
        },
        "Sophia University": {
            "level": "Japanese track: high Japanese, usually N1/N2; English-taught programs exist separately.",
            "cost": "Approx.: private university; depends on faculty and program.",
            "direction": "Humanities, international relations, economics, management, science and technology",
            "audience": "For students who want an international environment in Tokyo, but still need strong Japanese for the Japanese track.",
            "tags": [
                "Tokyo",
                "international environment",
                "private"
            ]
        },
        "Ritsumeikan University": {
            "level": "Japanese track: usually EJU + Japanese N1/N2; English-taught programs are an additional option.",
            "cost": "Approx.: private university; tuition depends on the program; tuition reduction systems exist.",
            "direction": "Information systems, international relations, policy, economics, engineering, design",
            "audience": "A good option for life in Kyoto/Osaka and choosing between Japanese and English tracks.",
            "tags": [
                "Kyoto",
                "Osaka",
                "IT"
            ]
        },
        "Doshisha University": {
            "level": "Japanese track: high Japanese, often EJU/JLPT N1/N2; English programs exist separately.",
            "cost": "Approx.: private university; check by faculty.",
            "direction": "Economics, commerce, law, culture, social sciences, science and engineering",
            "audience": "For students who want a reputable private university in Kyoto and urban student life.",
            "tags": [
                "Kyoto",
                "private",
                "Japanese track"
            ]
        },
        "Meiji University": {
            "level": "Japanese track: high Japanese, usually EJU/JLPT N1/N2 depending on faculty.",
            "cost": "Approx.: private university; check by faculty.",
            "direction": "Business, politics, economics, informatics, engineering, agriculture, humanities",
            "audience": "For students who want a typical Japanese university environment in Tokyo and are ready to study in Japanese.",
            "tags": [
                "Tokyo",
                "private",
                "EJU"
            ]
        },
        "Hosei University": {
            "level": "Japanese track: EJU/JLPT N1/N2; separate English options exist.",
            "cost": "Approx.: private university; check by faculty.",
            "direction": "Economics, business, law, IT, design, international studies",
            "audience": "For students who want a private university in Tokyo and various faculties in Japanese.",
            "tags": [
                "Tokyo",
                "private",
                "IT"
            ]
        },
        "Ritsumeikan Asia Pacific University — APU": {
            "level": "Japanese and English tracks exist; Japanese track requires strong Japanese, English track requires English.",
            "cost": "Approx.: private university; check tuition and scholarships by admission year.",
            "direction": "International relations, management, sustainability, tourism, business",
            "audience": "For students who want an international environment and a cheaper city than Tokyo, with a choice of study language.",
            "tags": [
                "Oita",
                "international environment",
                "business"
            ]
        },
        "Kyoto Computer Gakuin — KCG": {
            "level": "Japanese-taught; usually N2 or N3 depending on course, but for IT it is better to aim for N2+.",
            "cost": "Approx.: first year around ¥1,400,000; scholarships and payment support are available.",
            "direction": "IT, informatics, embedded systems, AI, design, tourism information technology",
            "audience": "For students who want IT in Kyoto and a practical route after language school.",
            "tags": [
                "Kyoto",
                "IT",
                "N2 recommended"
            ]
        },
        "HAL Tokyo": {
            "level": "Japanese-taught; usually JLPT N1/N2 or equivalent / Japanese language school background.",
            "cost": "Approx.: check the current academic year.",
            "direction": "Game, CG, music, car design, robotics, IT, AI",
            "audience": "For students who want a large college in Tokyo with game, IT, and design fields.",
            "tags": [
                "Tokyo",
                "game",
                "N2+"
            ]
        },
        "HAL Osaka": {
            "level": "Japanese-taught; usually N2 or equivalent; for difficult fields N1 is closer to reality.",
            "cost": "Approx.: check the current intake and major.",
            "direction": "Game, CG, IT, AI, robotics, music, design",
            "audience": "For students who want HAL but prefer living in Osaka rather than Tokyo.",
            "tags": [
                "Osaka",
                "game",
                "CG"
            ]
        },
        "ECC Computer Professional Training College": {
            "level": "Japanese-taught; usually N2 or equivalent, sometimes via language school conditions.",
            "cost": "Approx.: first year around ¥890,000–¥1,300,000 after tuition reduction systems.",
            "direction": "IT, game, CG, web, design, system engineering",
            "audience": "A good option in Osaka for practical IT / game fields.",
            "tags": [
                "Osaka",
                "IT",
                "game"
            ]
        },
        "Nihon Kogakuin College": {
            "level": "Japanese-taught; usually N2 or equivalent for most majors.",
            "cost": "Approx.: check by department.",
            "direction": "IT, game, CG, design, anime, music, engineering, sports, medical fields",
            "audience": "A large college with many majors and campuses.",
            "tags": [
                "Tokyo",
                "animation",
                "IT"
            ]
        },
        "Tokyo Design Technology Center — TECH.C.": {
            "level": "Japanese-taught; JLPT N1/N2, EJU 200+, BJT 400+, or 1 year of Japanese language school.",
            "cost": "Approx.: first year around ¥1,700,800 in reference data.",
            "direction": "Game, e-sports, AI, robots, creative, design, IT",
            "audience": "For game technology, e-sports, AI, robotics, and creative fields.",
            "tags": [
                "Tokyo",
                "AI",
                "game"
            ]
        },
        "Tokyo Communication Arts College — TCA": {
            "level": "Japanese-taught; Japanese is needed for professional subjects, N2+ is recommended.",
            "cost": "Approx.: first year around ¥1,700,800–¥1,800,800.",
            "direction": "Game, CG, animation, design, manga, illustration, digital entertainment",
            "audience": "For students interested in creative industries, games, animation, and design in Tokyo.",
            "tags": [
                "Tokyo",
                "CG",
                "animation"
            ]
        },
        "OCA Osaka Design & Technology College": {
            "level": "Japanese-taught; high Japanese is needed for major classes, N2 is a good target.",
            "cost": "Approx.: check by course; many programs are 3–4 years.",
            "direction": "Game, e-sports, cybersecurity, AI, IT, CG, illustration, anime, virtual characters",
            "audience": "For students who want Osaka and creative-tech fields.",
            "tags": [
                "Osaka",
                "AI",
                "IT"
            ]
        },
        "Tokyo Design Academy": {
            "level": "Japanese-taught; Japanese is needed for design work and presentations, N2 is a good target.",
            "cost": "Approx.: tuition for some courses around ¥1,050,000; total first-year cost may be around ¥1,352,000.",
            "direction": "Graphic design, illustration, interior, fashion, manga, visual design",
            "audience": "For students who want design, illustration, and visual fields in Tokyo.",
            "tags": [
                "Tokyo",
                "design",
                "illustration"
            ]
        },
        "Japan Electronics College": {
            "level": "Japanese-taught; IT/CG/game require strong Japanese, N2+ is a good target.",
            "cost": "Approx.: check by department and admission year.",
            "direction": "IT, AI, network, security, game, CG, animation, electronics",
            "audience": "For students who want a technical college in Tokyo with IT, network, CG, and game fields.",
            "tags": [
                "Tokyo",
                "IT",
                "security"
            ]
        },
        "Tokyo College of Anime and e-Sports": {
            "level": "Japanese-taught; Japanese is needed for professional training, N2 is recommended.",
            "cost": "Approx.: first year around ¥1,650,800 in reference data.",
            "direction": "Anime, voice acting, e-sports, game technology",
            "audience": "For students who want anime, e-sports, or the game industry.",
            "tags": [
                "Tokyo",
                "anime",
                "e-sports"
            ]
        },
        "Osaka Animation College": {
            "level": "Japanese-taught; Japanese is needed for creative tasks and communication, N2 is a good target.",
            "cost": "Approx.: first year ¥1,350,000 + textbooks and materials.",
            "direction": "Anime, voice acting, manga, illustration, creative fields",
            "audience": "For students who want creative fields in Osaka.",
            "tags": [
                "Osaka",
                "anime",
                "manga"
            ]
        },
        "Tokyo Mode Gakuen": {
            "level": "Japanese-taught; design/fashion require strong spoken and written Japanese, N2 is a good target.",
            "cost": "Approx.: check by major and admission year.",
            "direction": "Fashion, design, graphic, interior, beauty, creative business",
            "audience": "For students who want fashion, design, and creative business in Tokyo.",
            "tags": [
                "Tokyo",
                "fashion",
                "design"
            ]
        },
        "Osaka Mode Gakuen": {
            "level": "Japanese-taught; N2 is a good target for major classes and presentations.",
            "cost": "Approx.: check by major and admission year.",
            "direction": "Fashion, design, graphic, interior, beauty, creative business",
            "audience": "For students who want creative/design fields in Osaka.",
            "tags": [
                "Osaka",
                "fashion",
                "design"
            ]
        },
        "Tokyo Business Academy": {
            "level": "Japanese-taught; N2 is a good target for business subjects and presentations.",
            "cost": "Approx.: check by department and admission year.",
            "direction": "Business, office work, pet business, flowers, sports, management",
            "audience": "For students who want a business/service route in Tokyo rather than IT.",
            "tags": [
                "Tokyo",
                "business",
                "service"
            ]
        },
        "Tsuji Culinary Institute": {
            "level": "Japanese-taught; Japanese is needed for practice, kitchen terms, and safety, N2 is a good target.",
            "cost": "Approx.: check by course; culinary schools often require extra materials and uniforms.",
            "direction": "Cooking, pastry, Japanese cuisine, culinary management",
            "audience": "For students who want a profession in cooking, restaurants, and hotel service.",
            "tags": [
                "Osaka",
                "Tokyo",
                "culinary"
            ]
        },
        "O-HARA Gakuen": {
            "city": "Tokyo / Yokohama / Osaka / other cities",
            "level": "Japanese-taught; N2 is a good target for business, accounting, IT, and service fields.",
            "cost": "Approx.: varies greatly by campus and course; check current information.",
            "direction": "Business, accounting, public service, IT, hotel, tourism, sports, medical office",
            "audience": "For students who want a practical field and a choice of campuses across Japan.",
            "tags": [
                "many campuses",
                "business",
                "IT"
            ]
        }
    },
    "jp": {
        "ISI Japanese Language School": {
            "level": "初級から可能です。進学を目指すならN2を目標にすると安心です。",
            "cost": "目安：1年目はキャンパス・コースにより約¥834,000〜¥1,044,000。",
            "direction": "日本語、JLPT、EJU、進学、キャリア",
            "audience": "複数キャンパスがある大きな学校で、進学ルートを分かりやすく進めたい人向け。",
            "review": "大きく分かりやすい選択肢としてよく話題に出ます。体系的ですが、雰囲気はやや大規模です。",
            "tags": [
                "大規模校",
                "進学",
                "複数キャンパス"
            ]
        },
        "GenkiJACS": {
            "level": "初級〜上級。会話重視の形式です。",
            "cost": "目安：標準コースは週約¥36,000。長期料金は別途確認が必要です。",
            "direction": "会話日本語、文化、短期・長期学習",
            "audience": "少人数クラスで、生きた日本語を多く練習したい人向け。漢字圏でない人にも向きます。",
            "review": "Redditでは会話練習や欧米学生向けとしてよく名前が出ます。進学支援は別途確認が必要です。",
            "tags": [
                "少人数",
                "会話日本語",
                "欧米学生向け"
            ]
        },
        "Kudan Institute of Japanese Language": {
            "level": "初級〜上級。JLPT対策と会話コースがあります。",
            "cost": "目安：登録料¥20,000＋週単位コースの授業料。長期料金は入学時期ごとに確認。",
            "direction": "会話日本語、JLPT、文化、ホームステイ",
            "audience": "東京で会話練習と文化体験をしたい人向け。",
            "review": "実用的な日本語と文化体験の選択肢として見られます。コース別の最新レビュー確認がおすすめです。",
            "tags": [
                "Tokyo",
                "ホームステイ",
                "文化"
            ]
        },
        "KAI Japanese Language School": {
            "level": "初級〜上級。集中型でデジタル学習を取り入れています。",
            "cost": "目安：コースにより異なります。最新の授業料は公式サイトで確認。",
            "direction": "集中日本語、デジタル学習、進学準備",
            "audience": "東京で現代的な学校と体系的な日本語学習を求める人向け。",
            "review": "留学エージェントや比較記事でよく出ます。料金が高めの場合もあるので、費用と時間割を比較しましょう。",
            "tags": [
                "Tokyo",
                "集中型",
                "デジタル学習"
            ]
        },
        "ALA Academy of Language Arts": {
            "level": "初級〜上級。実用日本語を重視します。",
            "cost": "目安：資料によって3か月¥205,000〜。最新募集要項を確認。",
            "direction": "実用日本語、会話日本語、長期学習",
            "audience": "会話力とアットホームな雰囲気を重視する人向け。",
            "review": "試験だけでなく実際のコミュニケーションを伸ばしたい人に向きます。進学支援は確認が必要です。",
            "tags": [
                "会話日本語",
                "Tokyo",
                "実践"
            ]
        },
        "Kyoto Minsai Japanese Language School": {
            "level": "初級〜上級。専門学校・大学進学準備にも使えます。",
            "cost": "目安：入学金¥55,000＋授業料約¥750,000。コース別に確認。",
            "direction": "日本語、JLPT、進学、京都生活",
            "audience": "京都で、東京より落ち着いた環境を求める人向け。",
            "review": "京都で学びたい人に向きます。国籍バランス、時間割、進学支援を確認しましょう。",
            "tags": [
                "Kyoto",
                "東京より落ち着く",
                "進学"
            ]
        },
        "Akamonkai Japanese Language School": {
            "level": "初級〜上級。学習ペースは強めでJLPT/EJU対策向け。",
            "cost": "目安：1年約¥810,000、2年約¥1,530,000という旧料金表もあります。最新確認が必要です。",
            "direction": "JLPT、EJU、進学、就職準備",
            "audience": "東京の大規模校で、しっかりした学習ペースに対応できる人向け。",
            "review": "Redditでよく話題になりますが評価は混在します。最新レビューと条件を必ず確認しましょう。",
            "tags": [
                "Tokyo",
                "EJU",
                "学習ペース強め"
            ]
        },
        "Yoshida Institute of Japanese Language": {
            "level": "初級〜上級。進学準備向けです。",
            "cost": "目安：ガイドでは年間約¥807,000。最新料金を確認。",
            "direction": "日本語、大学・専門学校進学",
            "audience": "早稲田周辺で学び、次の進学を目指す人向け。",
            "review": "進学寄りの選択肢です。東京の他校と時間割・EJU支援を比較するとよいです。",
            "tags": [
                "Tokyo",
                "Waseda",
                "進学"
            ]
        },
        "Coto Japanese Academy": {
            "level": "初級〜上級。会話とビジネス日本語向け。",
            "cost": "目安：形式により異なります。短期・定期レッスン中心で、留学ビザ目的とは限りません。",
            "direction": "会話日本語、定期レッスン、ビジネス日本語",
            "audience": "すでに日本にいて、会話力を伸ばしたい人向け。",
            "review": "Redditでは会話練習用としてよくすすめられます。留学ビザや進学目的は条件確認が必要です。",
            "tags": [
                "会話日本語",
                "Tokyo",
                "Yokohama"
            ]
        },
        "Tokyo Central Japanese Language School — TCJ": {
            "level": "初級〜上級。JLPT/EJU/進学向け。",
            "cost": "目安：最新募集要項を確認。",
            "direction": "日本語、JLPT、EJU、進学",
            "audience": "東京中心部で学び、進学を目指す人向け。",
            "review": "東京の定番校の一つです。教師や学生構成の最新レビュー確認がおすすめです。",
            "tags": [
                "Tokyo",
                "JLPT",
                "進学"
            ]
        },
        "ARC Tokyo Japanese Language School": {
            "level": "初級〜上級。進学とキャリア準備。",
            "cost": "目安：最新料金表を確認。",
            "direction": "日本語、進学、キャリア準備",
            "audience": "JLPT、進学、就職など複数目的に対応する学校を探す人向け。",
            "review": "進学系の選択肢として使えます。キャンパス別の口コミ確認がおすすめです。",
            "tags": [
                "Tokyo",
                "Kyoto",
                "キャリア"
            ]
        },
        "Shinjuku Japanese Language Institute — SNG / SJLI": {
            "level": "初級〜上級。江副式メソッドとJLPT対策があります。",
            "cost": "目安：公式サイトで最新授業料を確認。",
            "direction": "日本語、JLPT、会話基礎、長期学習",
            "audience": "東京で、外国人の間でも話題になる学校を選びたい人向け。",
            "review": "Redditでは良い口コミもありますが、授業の強度、宿題、ビザ支援を比較しましょう。",
            "tags": [
                "Tokyo",
                "Shinjuku",
                "JLPT"
            ]
        },
        "KCP International Japanese Language School": {
            "level": "初級〜上級。アカデミック日本語とJLPT向け。",
            "cost": "目安：期間・プログラムにより異なります。長期料金は別途確認。",
            "direction": "集中日本語、進学ルート、文化プログラム",
            "audience": "東京で体系的な集中校としっかりした日本語基礎を求める人向け。",
            "review": "長期学習候補としてよく出ます。ペースと課題量を事前に確認しましょう。",
            "tags": [
                "Tokyo",
                "集中型",
                "アカデミック日本語"
            ]
        },
        "Naganuma School — Tokyo School of Japanese Language": {
            "level": "初級〜上級。ビジネス日本語もあります。",
            "cost": "目安：コースと期間ごとに確認。",
            "direction": "日本語、ビジネス日本語、進学、大人向け",
            "audience": "伝統的で落ち着いた雰囲気、ビジネス日本語を求める人向け。",
            "review": "大人の学生やビジネス日本語向けとしてRedditでおすすめされることがあります。",
            "tags": [
                "Tokyo",
                "ビジネス日本語",
                "大人向け"
            ]
        },
        "Nihongo Center": {
            "level": "初級〜上級。JLPTと実用日本語向け。",
            "cost": "目安：期間とビザコースごとに確認。",
            "direction": "日本語、京都生活、JLPT、実用会話",
            "audience": "京都で、落ち着いた文化的環境に住みたい人向け。",
            "review": "京都ではKyoto MinsaiやARC Kyotoと一緒に比較されることが多いです。",
            "tags": [
                "Kyoto",
                "JLPT",
                "文化"
            ]
        },
        "Communica Institute": {
            "level": "初級〜上級。進学と会話のための日本語。",
            "cost": "目安：長期コースを確認。",
            "direction": "日本語、アカデミック日本語、関西生活",
            "audience": "関西に住みたいが、京都・大阪にこだわらない人向け。",
            "review": "関西で、大阪より落ち着いた都市を探す人の比較候補です。",
            "tags": [
                "Kobe",
                "Kansai",
                "アカデミック日本語"
            ]
        },
        "YAMASA Institute": {
            "level": "初級〜上級。集中日本語コース。",
            "cost": "目安：プログラムと住居により異なります。公式サイトで確認。",
            "direction": "集中日本語、長期学習、東京以外の生活",
            "audience": "誘惑が少ない落ち着いた都市で、日本語漬けの環境を求める人向け。",
            "review": "東京を避け、学習に集中できる雰囲気を探す人に合います。",
            "tags": [
                "Aichi",
                "集中型",
                "東京以外"
            ]
        },
        "Kyoto University": {
            "level": "日本語課程：通常EJU＋高い日本語力が必要。JLPT N1を目標。英語のKyoto iUPは別ルート。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "工学、自然科学、経済、人文、情報、研究",
            "audience": "トップ国立大学を目指し、高い競争に対応できる非常に強い学生向け。",
            "tags": [
                "Kyoto",
                "トップ",
                "日本語N1"
            ]
        },
        "The University of Tokyo": {
            "level": "日本語課程：EJU＋非常に高い日本語力、通常N1レベル。英語PEAKは別ルート。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "理学、工学、人文、経済、法学、医学、研究",
            "audience": "強い学力を持ち、日本人学生の中で日本語で学ぶ覚悟がある人向け。",
            "tags": [
                "Tokyo",
                "トップ",
                "EJU"
            ]
        },
        "Osaka University": {
            "level": "日本語課程：EJU＋高い日本語力。学部によりN1/N2が目安。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "工学、外国語、理学、医学、経済、人文",
            "audience": "関西の強い国立大学で、日本語のアカデミック環境に挑戦したい人向け。",
            "tags": [
                "Osaka",
                "国立",
                "日本語課程"
            ]
        },
        "Tohoku University": {
            "level": "日本語課程：EJU＋高い日本語力。N1を目標。英語FGLは追加ルート。",
            "cost": "目安：国立大学。外国人向け規則が変わる可能性があるため最新確認。",
            "direction": "工学、自然科学、医学、経済、農学、研究",
            "audience": "東京以外で研究・工学に興味がある強い学生向け。",
            "tags": [
                "Sendai",
                "研究",
                "工学"
            ]
        },
        "Nagoya University": {
            "level": "日本語課程：公式ページではJLPT N1または同等レベルが目安。英語G30は追加ルート。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "工学、自動車工学、理学、法学、経済、生物",
            "audience": "中部の強い国立大学で、工学・理系に興味がある人向け。",
            "tags": [
                "Nagoya",
                "N1",
                "工学"
            ]
        },
        "Kyushu University": {
            "level": "日本語課程：EJU＋高い日本語力、通常N1/N2。英語課程は別にあります。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "工学、情報科学、経済、農学、デザイン、理学",
            "audience": "強い国立大学と、東京より生活費を抑えやすい都市を求める人向け。",
            "tags": [
                "Fukuoka",
                "国立",
                "デザイン"
            ]
        },
        "Hokkaido University": {
            "level": "日本語課程：EJU＋高い日本語力。N1/N2を目標。英語課程は別にあります。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "理学、工学、農学、獣医学、人文、経済",
            "audience": "国立大学、キャンパスライフ、北海道の落ち着いた環境を求める人向け。",
            "tags": [
                "Sapporo",
                "キャンパス",
                "N1/N2"
            ]
        },
        "University of Tsukuba": {
            "level": "日本語課程：EJU＋日本語N1/N2。英語課程は別にあります。",
            "cost": "目安：国立大学 — 年約¥535,800＋入学料約¥282,000。",
            "direction": "情報、デザイン、スポーツ、学際科学、工学、教育",
            "audience": "研究環境、キャンパス都市、東京以外の選択肢を求める人向け。",
            "tags": [
                "Tsukuba",
                "科学",
                "キャンパス"
            ]
        },
        "Waseda University": {
            "level": "日本語課程：高い日本語力＋EJU/学内選考が多いです。英語課程は別にあります。",
            "cost": "目安：私立大学で、年約¥1,200,000〜¥1,800,000以上の場合が多いです。",
            "direction": "政治、経済、文化、社会科学、工学、国際プログラム",
            "audience": "東京の有名私立大学を目指し、高い学費にも対応できる人向け。",
            "tags": [
                "Tokyo",
                "私立",
                "日本語/英語"
            ]
        },
        "Keio University": {
            "level": "日本語課程：高い日本語力、通常N1/N2＋学部条件。英語PEARL/GIGAは追加ルート。",
            "cost": "目安：私立大学で国立より高め。学部ごとに確認。",
            "direction": "経済、ビジネス、法学、工学、情報、政策、医学",
            "audience": "強い私立大学で、日本人受験生と競争する覚悟がある人向け。",
            "tags": [
                "Tokyo",
                "私立",
                "ビジネス"
            ]
        },
        "Sophia University": {
            "level": "日本語課程：高い日本語力、通常N1/N2。英語課程は別にあります。",
            "cost": "目安：私立大学。学部・プログラムにより異なります。",
            "direction": "人文、国際関係、経済、経営、理工",
            "audience": "東京の国際的な環境を求める人向け。ただし日本語課程では強い日本語が必要です。",
            "tags": [
                "Tokyo",
                "国際的環境",
                "私立"
            ]
        },
        "Ritsumeikan University": {
            "level": "日本語課程：通常EJU＋日本語N1/N2。英語課程も追加選択肢。",
            "cost": "目安：私立大学。プログラムにより異なり、学費減免制度があります。",
            "direction": "情報システム、国際関係、政策、経済、工学、デザイン",
            "audience": "京都・大阪で生活し、日本語と英語のルートを比較したい人向け。",
            "tags": [
                "Kyoto",
                "Osaka",
                "IT"
            ]
        },
        "Doshisha University": {
            "level": "日本語課程：高い日本語力、EJU/JLPT N1/N2が多いです。英語課程は別にあります。",
            "cost": "目安：私立大学。学部ごとに確認。",
            "direction": "経済、商学、法学、文化、社会科学、理工",
            "audience": "京都の評価が高い私立大学と都市型の学生生活を求める人向け。",
            "tags": [
                "Kyoto",
                "私立",
                "日本語課程"
            ]
        },
        "Meiji University": {
            "level": "日本語課程：高い日本語力。学部によりEJU/JLPT N1/N2が目安。",
            "cost": "目安：私立大学。学部ごとに確認。",
            "direction": "ビジネス、政治、経済、情報、工学、農学、人文",
            "audience": "東京で一般的な日本の大学環境に入り、日本語で学びたい人向け。",
            "tags": [
                "Tokyo",
                "私立",
                "EJU"
            ]
        },
        "Hosei University": {
            "level": "日本語課程：EJU/JLPT N1/N2。英語オプションも別にあります。",
            "cost": "目安：私立大学。学部ごとに確認。",
            "direction": "経済、ビジネス、法学、IT、デザイン、国際研究",
            "audience": "東京の私立大学で、日本語の複数学部を検討したい人向け。",
            "tags": [
                "Tokyo",
                "私立",
                "IT"
            ]
        },
        "Ritsumeikan Asia Pacific University — APU": {
            "level": "日本語・英語の両ルートがあります。日本語ルートは強い日本語、英語ルートは英語が必要です。",
            "cost": "目安：私立大学。学費と奨学金は入学年度ごとに確認。",
            "direction": "国際関係、経営、持続可能性、観光、ビジネス",
            "audience": "国際的な環境と、東京より生活費を抑えやすい都市、学習言語の選択肢を求める人向け。",
            "tags": [
                "Oita",
                "国際的環境",
                "ビジネス"
            ]
        },
        "Kyoto Computer Gakuin — KCG": {
            "level": "日本語授業。通常N2またはコースによりN3ですが、ITならN2以上を目標にしたいです。",
            "cost": "目安：1年目約¥1,400,000。奨学金や支払いサポートがあります。",
            "direction": "IT、情報、組込みシステム、AI、デザイン、観光情報技術",
            "audience": "京都でITを学び、日本語学校後に実践的な進路を取りたい人向け。",
            "tags": [
                "Kyoto",
                "IT",
                "N2推奨"
            ]
        },
        "HAL Tokyo": {
            "level": "日本語授業。通常JLPT N1/N2または同等レベル・日本語学校経験が必要です。",
            "cost": "目安：最新年度の情報を確認。",
            "direction": "ゲーム、CG、音楽、自動車デザイン、ロボット、IT、AI",
            "audience": "東京でゲーム・IT・デザイン系の大きな専門学校を探す人向け。",
            "tags": [
                "Tokyo",
                "ゲーム",
                "N2以上"
            ]
        },
        "HAL Osaka": {
            "level": "日本語授業。通常N2または同等レベル。難しい分野ではN1に近い力が現実的です。",
            "cost": "目安：最新募集と学科ごとに確認。",
            "direction": "ゲーム、CG、IT、AI、ロボット、音楽、デザイン",
            "audience": "HALに行きたいが、東京ではなく大阪で生活したい人向け。",
            "tags": [
                "Osaka",
                "ゲーム",
                "CG"
            ]
        },
        "ECC Computer Professional Training College": {
            "level": "日本語授業。通常N2または同等レベル。日本語学校経由の条件もあります。",
            "cost": "目安：学費減免後、1年目約¥890,000〜¥1,300,000。",
            "direction": "IT、ゲーム、CG、Web、デザイン、システムエンジニアリング",
            "audience": "大阪で実践的なIT・ゲーム分野を目指す人向け。",
            "tags": [
                "Osaka",
                "IT",
                "ゲーム"
            ]
        },
        "Nihon Kogakuin College": {
            "level": "日本語授業。多くの学科で通常N2または同等レベル。",
            "cost": "目安：学科ごとに確認。",
            "direction": "IT、ゲーム、CG、デザイン、アニメ、音楽、工学、スポーツ、医療系",
            "audience": "多くの学科とキャンパスを持つ大規模専門学校を求める人向け。",
            "tags": [
                "Tokyo",
                "アニメ",
                "IT"
            ]
        },
        "Tokyo Design Technology Center — TECH.C.": {
            "level": "日本語授業。JLPT N1/N2、EJU 200点以上、BJT 400点以上、または日本語学校1年など。",
            "cost": "目安：参考データでは1年目約¥1,700,800。",
            "direction": "ゲーム、eスポーツ、AI、ロボット、クリエイティブ、デザイン、IT",
            "audience": "ゲーム技術、eスポーツ、AI、ロボット、クリエイティブ分野向け。",
            "tags": [
                "Tokyo",
                "AI",
                "ゲーム"
            ]
        },
        "Tokyo Communication Arts College — TCA": {
            "level": "日本語授業。専門科目には日本語が必要で、N2以上が望ましいです。",
            "cost": "目安：1年目約¥1,700,800〜¥1,800,800。",
            "direction": "ゲーム、CG、アニメ、デザイン、マンガ、イラスト、デジタルエンタメ",
            "audience": "東京でクリエイティブ業界、ゲーム、アニメ、デザインを目指す人向け。",
            "tags": [
                "Tokyo",
                "CG",
                "アニメ"
            ]
        },
        "OCA Osaka Design & Technology College": {
            "level": "日本語授業。専門授業には高い日本語力が必要で、N2が目安です。",
            "cost": "目安：コースごとに確認。3〜4年制の分野が多いです。",
            "direction": "ゲーム、eスポーツ、サイバーセキュリティ、AI、IT、CG、イラスト、アニメ、バーチャルキャラクター",
            "audience": "大阪でクリエイティブ×技術系を学びたい人向け。",
            "tags": [
                "Osaka",
                "AI",
                "IT"
            ]
        },
        "Tokyo Design Academy": {
            "level": "日本語授業。デザイン作業と発表には日本語が必要で、N2が目安です。",
            "cost": "目安：一部コースの授業料は約¥1,050,000、1年目総額は約¥1,352,000の場合があります。",
            "direction": "グラフィックデザイン、イラスト、インテリア、ファッション、マンガ、ビジュアルデザイン",
            "audience": "東京でデザイン、イラスト、ビジュアル分野を学びたい人向け。",
            "tags": [
                "Tokyo",
                "デザイン",
                "イラスト"
            ]
        },
        "Japan Electronics College": {
            "level": "日本語授業。IT/CG/ゲームでは強い日本語力が必要で、N2以上が目安です。",
            "cost": "目安：学科と入学年度ごとに確認。",
            "direction": "IT、AI、ネットワーク、セキュリティ、ゲーム、CG、アニメ、電子",
            "audience": "東京でIT、ネットワーク、CG、ゲームを学ぶ技術系専門学校を探す人向け。",
            "tags": [
                "Tokyo",
                "IT",
                "セキュリティ"
            ]
        },
        "Tokyo College of Anime and e-Sports": {
            "level": "日本語授業。専門学習には日本語が必要で、N2が望ましいです。",
            "cost": "目安：参考データでは1年目約¥1,650,800。",
            "direction": "アニメ、声優、eスポーツ、ゲーム技術",
            "audience": "アニメ、eスポーツ、ゲーム業界を目指す人向け。",
            "tags": [
                "Tokyo",
                "アニメ",
                "eスポーツ"
            ]
        },
        "Osaka Animation College": {
            "level": "日本語授業。制作課題とコミュニケーションには日本語が必要で、N2が目安です。",
            "cost": "目安：1年目¥1,350,000＋教科書・教材費。",
            "direction": "アニメ、声優、マンガ、イラスト、クリエイティブ分野",
            "audience": "大阪でクリエイティブ分野を学びたい人向け。",
            "tags": [
                "Osaka",
                "アニメ",
                "マンガ"
            ]
        },
        "Tokyo Mode Gakuen": {
            "level": "日本語授業。デザイン・ファッションでは会話と文章の強い日本語力が必要で、N2が目安です。",
            "cost": "目安：分野と入学年度ごとに確認。",
            "direction": "ファッション、デザイン、グラフィック、インテリア、美容、クリエイティブビジネス",
            "audience": "東京でファッション、デザイン、クリエイティブビジネスを目指す人向け。",
            "tags": [
                "Tokyo",
                "ファッション",
                "デザイン"
            ]
        },
        "Osaka Mode Gakuen": {
            "level": "日本語授業。専門授業と発表にはN2が目安です。",
            "cost": "目安：分野と入学年度ごとに確認。",
            "direction": "ファッション、デザイン、グラフィック、インテリア、美容、クリエイティブビジネス",
            "audience": "大阪でクリエイティブ・デザイン分野を目指す人向け。",
            "tags": [
                "Osaka",
                "ファッション",
                "デザイン"
            ]
        },
        "Tokyo Business Academy": {
            "level": "日本語授業。ビジネス科目と発表にはN2が目安です。",
            "cost": "目安：学科と入学年度ごとに確認。",
            "direction": "ビジネス、事務、ペットビジネス、フラワー、スポーツ、マネジメント",
            "audience": "ITではなく、東京でビジネス・サービス系を目指す人向け。",
            "tags": [
                "Tokyo",
                "ビジネス",
                "サービス"
            ]
        },
        "Tsuji Culinary Institute": {
            "level": "日本語授業。実習、料理用語、安全管理に日本語が必要で、N2が目安です。",
            "cost": "目安：コースごとに確認。料理系は教材・制服など別費用が多いです。",
            "direction": "調理、製菓、和食、フードマネジメント",
            "audience": "料理、レストラン、ホテルサービス分野で職業を目指す人向け。",
            "tags": [
                "Osaka",
                "Tokyo",
                "料理"
            ]
        },
        "O-HARA Gakuen": {
            "city": "東京 / 横浜 / 大阪 / その他の都市",
            "level": "日本語授業。ビジネス、会計、IT、サービス分野ではN2が目安です。",
            "cost": "目安：キャンパスとコースで大きく異なるため最新確認。",
            "direction": "ビジネス、会計、公務員、IT、ホテル、観光、スポーツ、医療事務",
            "audience": "実践的な分野と日本各地のキャンパス選択肢を求める人向け。",
            "tags": [
                "複数キャンパス",
                "ビジネス",
                "IT"
            ]
        }
    }
};

const institutionFilterState = {
    search: "",
    teaching: "all",
    advancedOpen: false,
    englishHelpOpen: false,
    city: "all",
    field: [],
    level: [],
    extra: [],
    sort: "default"
};
let institutionContext = JSGStudyContext.read(location.search) || JSGStudyContext.normalize();
let applyingStudyContext = false;
institutionFilterState.city = institutionContext.city === "any" ? "all" : institutionContext.city;
institutionFilterState.teaching = institutionContext.teaching === "any" ? "all" : institutionContext.teaching;
function currentStudyContext() {
    return JSGStudyContext.normalize({ ...institutionContext, city: institutionFilterState.city, teaching: institutionFilterState.teaching });
}
function isLanguagePreparation(type) { return JSGStudyContext.languageFirst(type, institutionContext.path); }
function institutionEnglishMode(type) { return institutionFilterState.teaching === "english" && !isLanguagePreparation(type); }
function studyContextCopy() { return JSGStudyContext.labels[getInstitutionFilterLanguage()]; }

const institutionFilterText = {
    ru: {
        title: "Найти подходящее учебное заведение",
        searchLabel: "Поиск",
        searchPlaceholder: "Название, город, IT, design, JLPT...",
        cityLabel: "Город",
        fieldLabel: "Направление",
        levelLabel: "Японский",
        extraLabel: "Дополнительно",
        multiHint: "Можно выбрать несколько направлений и уровней: подойдёт любой из выбранных внутри группы. Город и дополнительные условия учитываются вместе.",
        sourceHint: "Языковые условия — по описаниям в каталоге, не проверка права на поступление. У разных программ одной школы требования могут отличаться.",
        anyExtra: "Не важно",
        sortLabel: "Цена",
        all: "Все",
        reset: "Сбросить фильтры",
        results: "Найдено:",
        noResultsTitle: "Ничего не найдено",
        noResultsText: "Попробуй убрать часть фильтров или выбрать другой город / направление.",
        sortDefault: "По умолчанию",
        sortCheap: "Сначала дешевле",
        sortExpensive: "Сначала дороже",
        fieldConversation: "Разговорный японский",
        fieldJlpt: "JLPT",
        fieldEju: "EJU / поступление",
        fieldVisa: "Студенческая виза",
        fieldShort: "Короткий курс",
        fieldIT: "IT",
        fieldEngineering: "Инженерия",
        fieldBusiness: "Бизнес / экономика",
        fieldScience: "Наука",
        fieldInternational: "Международные отношения",
        fieldDesign: "Дизайн",
        fieldGame: "Game",
        fieldAI: "AI",
        fieldCyber: "Кибербезопасность",
        fieldAnime: "Аниме / манга",
        fieldTourism: "Туризм / отель",
        fieldAutomotive: "Автомобили",
        levelBeginner: "N5–N4 / с нуля",
        levelN3: "N3",
        levelN2: "N2",
        levelN1: "N1",
        levelEju: "EJU",
        levelEnglish: "Английский как бонус"
    },
    en: {
        title: "Find a suitable institution",
        searchLabel: "Search",
        searchPlaceholder: "Name, city, IT, design, JLPT...",
        cityLabel: "City",
        fieldLabel: "Field",
        levelLabel: "Japanese",
        extraLabel: "Additional options",
        multiHint: "Choose multiple fields and levels: any selected option within each group can match. City and additional conditions must also match.",
        sourceHint: "Language conditions come from catalogue descriptions, not an eligibility assessment. Programmes at the same institution may have different requirements.",
        anyExtra: "No preference",
        sortLabel: "Price",
        all: "All",
        reset: "Reset filters",
        results: "Found:",
        noResultsTitle: "No results found",
        noResultsText: "Try removing some filters or choosing another city / field.",
        sortDefault: "Default order",
        sortCheap: "Cheaper first",
        sortExpensive: "More expensive first",
        fieldConversation: "Conversation Japanese",
        fieldJlpt: "JLPT",
        fieldEju: "EJU / admission",
        fieldVisa: "Student visa",
        fieldShort: "Short course",
        fieldIT: "IT",
        fieldEngineering: "Engineering",
        fieldBusiness: "Business / economics",
        fieldScience: "Science",
        fieldInternational: "International relations",
        fieldDesign: "Design",
        fieldGame: "Game",
        fieldAI: "AI",
        fieldCyber: "Cybersecurity",
        fieldAnime: "Anime / manga",
        fieldTourism: "Tourism / hotel",
        fieldAutomotive: "Automotive",
        levelBeginner: "N5–N4 / beginner",
        levelN3: "N3",
        levelN2: "N2",
        levelN1: "N1",
        levelEju: "EJU",
        levelEnglish: "English as bonus"
    },
    jp: {
        title: "学校を探す",
        searchLabel: "検索",
        searchPlaceholder: "学校名、都市、IT、デザイン、JLPT...",
        cityLabel: "都市",
        fieldLabel: "分野",
        levelLabel: "日本語",
        extraLabel: "追加条件",
        multiHint: "分野とレベルは複数選択できます。各グループ内ではいずれかに一致、都市と追加条件は同時に適用されます。",
        sourceHint: "言語条件は掲載情報に基づき、出願資格の判定ではありません。同じ学校でも課程ごとに条件が異なります。",
        anyExtra: "指定なし",
        sortLabel: "費用",
        all: "すべて",
        reset: "条件をリセット",
        results: "件数:",
        noResultsTitle: "結果がありません",
        noResultsText: "条件を少し減らすか、別の都市・分野で検索してください。",
        sortDefault: "標準順",
        sortCheap: "安い順",
        sortExpensive: "高い順",
        fieldConversation: "会話日本語",
        fieldJlpt: "JLPT",
        fieldEju: "EJU / 進学",
        fieldVisa: "留学ビザ",
        fieldShort: "短期コース",
        fieldIT: "IT",
        fieldEngineering: "工学",
        fieldBusiness: "ビジネス / 経済",
        fieldScience: "理系",
        fieldInternational: "国際関係",
        fieldDesign: "デザイン",
        fieldGame: "ゲーム",
        fieldAI: "AI",
        fieldCyber: "サイバーセキュリティ",
        fieldAnime: "アニメ / マンガ",
        fieldTourism: "観光 / ホテル",
        fieldAutomotive: "自動車",
        levelBeginner: "N5〜N4 / 初級",
        levelN3: "N3",
        levelN2: "N2",
        levelN1: "N1",
        levelEju: "EJU",
        levelEnglish: "英語は追加条件"
    }
};

const institutionFieldFilters = {
    language: [
        { value: "conversation", labelKey: "fieldConversation", keywords: ["разговор", "conversation", "会話", "практи", "общение", "homestay", "culture", "культура"] },
        { value: "jlpt", labelKey: "fieldJlpt", keywords: ["jlpt", "n5", "n4", "n3", "n2", "n1"] },
        { value: "eju", labelKey: "fieldEju", keywords: ["eju", "進学", "поступление", "университет", "college", "академ"] },
        { value: "visa", labelKey: "fieldVisa", keywords: ["студенческая виза", "student visa", "long-term", "долгоср", "долгосрочное"] },
        { value: "short", labelKey: "fieldShort", keywords: ["корот", "short", "недел", "week", "кратк"] }
    ],
    university: [
        { value: "it", labelKey: "fieldIT", keywords: ["it", "информ", "computer", "information", "情報", "data", "данн", "software"] },
        { value: "engineering", labelKey: "fieldEngineering", keywords: ["engineering", "инжен", "工学", "машин", "robot", "robotics", "aerospace"] },
        { value: "business", labelKey: "fieldBusiness", keywords: ["business", "эконом", "econom", "management", "управ", "経済", "経営"] },
        { value: "science", labelKey: "fieldScience", keywords: ["science", "наука", "естествен", "理", "biology", "chemistry", "biology", "биолог", "медицина"] },
        { value: "international", labelKey: "fieldInternational", keywords: ["international", "международ", "global", "relations", "国際", "японоведение", "japanese studies"] }
    ],
    college: [
        { value: "it", labelKey: "fieldIT", keywords: ["it", "web", "software", "system", "систем", "информ", "program", "программ"] },
        { value: "game", labelKey: "fieldGame", keywords: ["game", "игр", "ゲーム", "esports", "киберспорт"] },
        { value: "ai", labelKey: "fieldAI", keywords: ["ai", "искусственный интеллект", "人工知能", "data", "данн"] },
        { value: "cyber", labelKey: "fieldCyber", keywords: ["cyber", "security", "кибер", "セキュリティ"] },
        { value: "design", labelKey: "fieldDesign", keywords: ["design", "дизайн", "デザイン", "illustration", "иллюстра", "graphics", "cg"] },
        { value: "anime", labelKey: "fieldAnime", keywords: ["anime", "аниме", "manga", "манга", "animation", "анимац", "voice", "озвуч"] },
        { value: "tourism", labelKey: "fieldTourism", keywords: ["tourism", "hotel", "гост", "туризм", "観光", "ホテル"] },
        { value: "business", labelKey: "fieldBusiness", keywords: ["business", "бизнес", "経営", "accounting", "会計"] },
        { value: "automotive", labelKey: "fieldAutomotive", keywords: ["auto", "car", "автом", "自動車", "vehicle"] },
        { value: "engineering", labelKey: "fieldEngineering", keywords: ["engineering", "инжен", "robot", "робот", "工学"] }
    ]
};

const institutionLevelFilters = [
    { value: "beginner", labelKey: "levelBeginner", keywords: ["n5", "n4", "началь", "beginner", "初級", "с нуля", "zero"] },
    { value: "n3", labelKey: "levelN3", keywords: ["n3"] },
    { value: "n2", labelKey: "levelN2", keywords: ["n2"] },
    { value: "n1", labelKey: "levelN1", keywords: ["n1"] }
];
// EJU and English are independent conditions, not alternative Japanese levels.
const institutionExtraFilters = [
    { value: "eju", labelKey: "levelEju", keywords: ["eju"] }
];

const institutionExplorerText = {
    ru: {
        title: "Где хочешь учиться?", intro: "Язык, город и твои интересы.",
        teachingLabel: "Язык обучения", teachingAll: "Все варианты", teachingAllHint: "Посмотреть весь каталог",
        teachingEnglish: "Учиться на английском", teachingEnglishHint: "Программы и условия",
        searchPlaceholder: "Название школы или программы…", searchLabel: "Поиск по названию", sortLabel: "Порядок результатов", sortName: "По названию А–Я",
        fieldLabel: "Что интересно", fieldHint: "Можно выбрать несколько. Подойдёт любое из выбранных направлений.",
        advanced: "Японский и вступительные экзамены", levelLabel: "Уровень японского в описании", extraLabel: "Экзамены",
        activeLabel: "Твой выбор", removeFilter: "Убрать условие", clearSearch: "Очистить поиск",
        results: "Найдено:", catalogueCount: "В этом каталоге", programmesLabel: "Бакалавриат на английском",
        englishNote: "Здесь — конкретные программы, а не все факультеты вуза. Японский и EJU из расширенных фильтров к этой подборке не применяются: смотри правила выбранной программы.",
        englishIntro: "Подтверждённые примеры, не полный список. Город и направление — у одной программы. Фильтры японского и EJU здесь не применяются.",
        englishDetails: "Язык, поступление и цены: что важно знать",
        englishPriceNote: "Цены других факультетов не используем для сортировки английских программ. Тариф, IELTS/TOEFL, документы и набор проверь по ссылке в карточке.",
        englishDisclaimer: "Языковые занятия могут входить в учебный план. Английский язык обучения не означает поступление без отбора или гарантированное место.",
        programmeSource: "Программа и условия ↗", checked: "Проверено", programmeMore: "Все программы и условия — в подробностях",
        programmeCostNote: "Ниже — общая информация о вузе. Приведённые там цены и требования могут относиться к другим факультетам; английскую программу проверяй по ссылке выше.",
        noResultsText: "Убери одно из выбранных условий или сбрось фильтры — каталог снова появится.",
        noEnglish: "В этой части каталога пока нет подтверждённых программ обучения на английском. Это не означает, что их не существует.",
        showEnglishUniversities: "Посмотреть вузы с английскими программами", anyCity: "Любой город",
        multiHint: "Внутри направления и японского — любое выбранное условие; между группами — совпадение всех условий. Число у кнопки учитывает остальные группы.",
        sourceHint: "Японский и экзамены ищем по описаниям каталога. Это не проверка права на поступление."
    },
    en: {
        title: "Find your place to study", intro: "Choose how you want to study. Everything else is optional.",
        teachingLabel: "Teaching language", teachingAll: "All options", teachingAllHint: "Explore the full catalogue",
        teachingEnglish: "Study in English", teachingEnglishHint: "Programmes and requirements",
        searchPlaceholder: "School or programme name…", searchLabel: "Search by name", sortLabel: "Sort results", sortName: "Name A–Z",
        fieldLabel: "Your interests", fieldHint: "Choose more than one. Any selected field can match.",
        advanced: "Japanese and entrance examinations", levelLabel: "Japanese level in the description", extraLabel: "Examinations",
        activeLabel: "Your choices", removeFilter: "Remove condition", clearSearch: "Clear search",
        results: "Found:", catalogueCount: "In this catalogue", programmesLabel: "English-taught bachelor's programmes",
        englishNote: "These are specific programmes, not every faculty at a university. Japanese and EJU from advanced filters do not apply to this selection: check each programme's rules.",
        englishIntro: "Verified examples, not a complete list. City and field match the same programme. Japanese and EJU filters do not apply here.",
        englishDetails: "Language, admission and fees: what to know",
        englishPriceNote: "We do not sort English programmes by other faculties' fees. Follow the card link for fees, IELTS/TOEFL, documents and intakes.",
        englishDisclaimer: "Language classes may be part of the curriculum. English teaching does not mean admission without selection or a guaranteed place.",
        programmeSource: "Programme and admission rules ↗", checked: "Checked", programmeMore: "All programmes and conditions in the details",
        programmeCostNote: "Below is general university information. Its fees and requirements may concern other faculties; use the programme link above for English-track details.",
        noResultsText: "Remove a selected condition or reset the filters to see the catalogue again.",
        noEnglish: "This part of the catalogue has no verified English-taught programmes yet. This does not mean none exist.",
        showEnglishUniversities: "Explore universities with English programmes", anyCity: "Any city",
        multiHint: "Any selected field or Japanese level can match within its group; all groups apply together. Button counts include the other groups.",
        sourceHint: "Japanese and examination filters use catalogue descriptions, not an eligibility assessment."
    },
    jp: {
        title: "自分に合う学びの場を探す", intro: "学び方を選択。その他の条件は任意です。",
        teachingLabel: "授業言語", teachingAll: "すべての選択肢", teachingAllHint: "カタログ全体を見る",
        teachingEnglish: "英語で学ぶ", teachingEnglishHint: "課程と出願条件",
        searchPlaceholder: "学校名・課程名…", searchLabel: "名前で検索", sortLabel: "表示順", sortName: "名前順",
        fieldLabel: "興味のある分野", fieldHint: "複数選択可。選んだ分野のいずれかに一致します。",
        advanced: "日本語・入学試験", levelLabel: "紹介文に記載の日本語レベル", extraLabel: "試験",
        activeLabel: "選択中の条件", removeFilter: "条件を解除", clearSearch: "検索をクリア",
        results: "件数:", catalogueCount: "このカタログ内", programmesLabel: "英語で学ぶ学士課程",
        englishNote: "大学の全学部ではなく、個別の課程を紹介しています。詳細条件の日本語・EJUはこの一覧に適用しません。各課程の要項を確認してください。",
        englishIntro: "確認済みの例であり、全課程の一覧ではありません。都市・分野は同じ課程で照合。日本語・EJU条件は適用しません。",
        englishDetails: "言語・入学・学費について",
        englishPriceNote: "他学部の料金で英語課程を並べ替えません。学費・IELTS/TOEFL・書類・募集時期はカードのリンクで確認。",
        englishDisclaimer: "語学授業を履修する場合があります。英語で学べることは、無試験入学や合格の保証ではありません。",
        programmeSource: "課程・出願条件 ↗", checked: "確認日", programmeMore: "全課程・条件は詳細へ",
        programmeCostNote: "以下は大学の一般情報です。料金・要件が別学部のものの場合があります。英語課程は上記リンクで確認してください。",
        noResultsText: "条件を1つ解除するか、リセットして再度表示できます。",
        noEnglish: "このカテゴリには確認済み英語課程がまだありません。存在しないという意味ではありません。",
        showEnglishUniversities: "英語課程のある大学を見る", anyCity: "都市を指定しない",
        multiHint: "分野・日本語はグループ内のいずれか、グループ間はすべての条件に一致します。ボタンの件数は他のグループの条件を含みます。",
        sourceHint: "日本語・試験は掲載の説明文で検索します。出願資格の判定ではありません。"
    }
};
for (const language of ["ru", "en", "jp"]) Object.assign(institutionFilterText[language], institutionExplorerText[language]);

function getInstitutionFilterLanguage() {
    return window.appI18n ? window.appI18n.getLanguage() : "ru";
}

function filterText(key) {
    const language = getInstitutionFilterLanguage();
    return (institutionFilterText[language] && institutionFilterText[language][key]) || institutionFilterText.ru[key] || key;
}

function normalizeInstitutionText(value) {
    return String(value || "").toLowerCase();
}
function escapeInstitutionHtml(value) {
    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}




function getGenericInstitutionEntrance(language) {
    if (language === "jp") {
        return "書類、日本語力、試験または面接などを確認します。詳しい条件は学校・学部・コースにより異なります。";
    }

    if (language === "en") {
        return "Documents, Japanese level, exams or interview may be checked. Exact requirements depend on the school, faculty, or course.";
    }

    return "";
}

function getLocalizedInstitution(school) {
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

function getInstitutionSearchTextForLanguage(school, language) {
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

function getInstitutionSearchText(school) {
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

function institutionMatchesKeywords(school, keywords) {
    const text = getInstitutionSearchText(school);
    return institutionTextMatchesKeywords(text, keywords);
}

function institutionTextMatchesKeywords(text, keywords) {
    return keywords.some(function (keyword) {
        const value = normalizeInstitutionText(keyword);
        // IT must not match UniversITy, AI must not match trAIning, and N1
        // must not match N10. Longer stems still support translated descriptions.
        return /^[a-z0-9]{1,3}$/.test(value)
            ? new RegExp(`(^|[^a-z0-9])${value}(?=$|[^a-z0-9])`, "i").test(text)
            : text.includes(value);
    });
}

function institutionMatchesCity(school, option) {
    // Campus locations only: a comparison with Tokyo in a review is not a campus.
    const cities = window.JSGGuideCatalog.schoolCities(school).map(normalizeInstitutionText);
    return option.keywords.some(keyword => cities.includes(normalizeInstitutionText(keyword)));
}

function institutionLanguageText(school) {
    const requirements = window.JSGInstitutionData?.get(school.name)?.requirements?.text;
    return normalizeInstitutionText([
        school.level, school.entrance, school.direction, ...(school.tags || []),
        ...["en", "jp"].flatMap(language => {
            const pack = school.i18n?.[language] || institutionI18n[language]?.[school.name] || {};
            return [pack.level, pack.entrance, pack.direction, ...(pack.tags || [])];
        }), ...Object.values(requirements || {})
    ].join(" "));
}

function institutionCityLabel(city) {
    const names = { hokkaido: ["Хоккайдо (регион)", "Hokkaido (region)", "北海道"], beppu: ["Беппу", "Beppu", "別府"], oita: ["Оита", "Oita", "大分"], shiga: ["Сига (регион)", "Shiga (region)", "滋賀"], akita: ["Акита", "Akita", "秋田"], tsukuba: ["Цукуба", "Tsukuba", "つくば"], kanagawa: ["Канагава (регион)", "Kanagawa (region)", "神奈川"] };
    return names[city.toLowerCase()]?.[{ ru: 0, en: 1, jp: 2 }[getInstitutionFilterLanguage()]] || window.JSGGuideCatalog.cityLabel(city, getInstitutionFilterLanguage());
}

function institutionProgrammeCityMatches(city, selected) {
    // Region selections include the verified programme campus within that region.
    return city.toLowerCase() === selected || (selected === "hokkaido" && city === "Sapporo") || (selected === "oita" && city === "Beppu");
}

function getAvailableCityOptions(type) {
    const data = moveData[type];
    if (!data) return [];
    const cities = new Set(data.institutions.flatMap(school => window.JSGGuideCatalog.schoolCities(school)));
    for (const programme of window.JSGEnglishPrograms?.programmes || []) {
        if (programme.schoolId.startsWith(`${type}-`)) programme.cities.forEach(city => cities.add(city));
    }
    return [...cities].map(city => ({ value: city.toLowerCase(), label: institutionCityLabel(city), keywords: [city.toLowerCase()] }))
        .sort((a, b) => a.label.localeCompare(b.label, getInstitutionFilterLanguage() === "jp" ? "ja" : getInstitutionFilterLanguage()));
}

function getInstitutionEnglishPrograms(type, school, state = institutionFilterState, matching = false) {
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

function parseInstitutionCostValue(costText) {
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

function getFilteredInstitutions(type, state = institutionFilterState) {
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
        const reference = record && window.JSGInstitutionData.estimate(school.name, city, 12);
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

function institutionFilterIcon(kind) {
    const paths = { search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>', compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5z"/>' };
    return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${paths[kind] || paths.compass}</svg>`;
}

function renderFilterChip(option, selectedValues, groupName, type) {
    const active = option.value === "all" ? selectedValues.length === 0 : selectedValues.includes(option.value);
    const count = getFilteredInstitutions(type, { ...institutionFilterState, [groupName]: option.value === "all" ? [] : [option.value] }).length;
    return `<button class="institution-filter-chip ${active ? "active" : ""}" type="button" aria-pressed="${active}" data-filter-group="${groupName}" data-filter-value="${option.value}"><span>${filterText(option.labelKey)}</span><small aria-hidden="true">${count}</small></button>`;
}

function institutionActiveFilters(type) {
    const state = institutionFilterState, entries = [];
    if (state.search.trim()) entries.push({ group: "search", value: "", label: `${filterText("searchLabel")}: ${state.search}` });
    if (state.teaching === "english") entries.push({ group: "teaching", value: "", label: filterText("teachingEnglish") });
    if (["japanese", "both"].includes(state.teaching)) entries.push({ group: "teaching", value: "", label: studyContextCopy()[state.teaching] });
    if (institutionContext.path !== "all") entries.push({ group: "path", value: "", label: studyContextCopy()[institutionContext.path] });
    if (state.city !== "all") entries.push({ group: "city", value: "", label: getAvailableCityOptions(type).find(option => option.value === state.city)?.label || state.city });
    const groups = [["field", institutionFieldFilters[type] || []]];
    if (state.teaching !== "english") groups.push(["level", institutionLevelFilters], ["extra", institutionExtraFilters]);
    for (const [group, options] of groups) for (const option of options) if (state[group].includes(option.value)) entries.push({ group, value: option.value, label: filterText(option.labelKey) });
    return entries;
}

function renderInstitutionFilters(type, resultCount) {
    if (!institutionFilters) return;
    const state = institutionFilterState;
    const cityOptions = getAvailableCityOptions(type);
    if (state.city !== "all" && !cityOptions.some(option => option.value === state.city)) cityOptions.push({ value: state.city, label: institutionCityLabel(state.city) });
    const fieldOptions = institutionFieldFilters[type] || [];
    const english = institutionEnglishMode(type);
    const englishCount = new Set((window.JSGEnglishPrograms?.programmes || []).filter(p => p.schoolId.startsWith(`${type}-`)).map(p => p.schoolId)).size;
    const entries = institutionActiveFilters(type);
    const group = (label, name, options, allKey = "all") => `<div class="institution-chip-group"><span>${filterText(label)}</span><div role="group" aria-label="${filterText(label)}" aria-describedby="institutionMultiHint">${[{ value: "all", labelKey: allKey }, ...options].map(option => renderFilterChip(option, state[name], name, type)).join("")}</div></div>`;

    institutionFilters.innerHTML = `
        <div class="institution-filter-head">
            <div class="institution-explorer-title"><span class="institution-explorer-symbol">${institutionFilterIcon("compass")}</span><div><h3>${filterText("title")}</h3><p>${filterText("intro")}</p></div></div>
            <div class="institution-filter-count" role="status" aria-live="polite" aria-atomic="true">${filterText("results")} <strong>${resultCount}</strong></div>
        </div>
        <div class="institution-teaching-options" role="group" aria-label="${filterText("teachingLabel")}">
            <button id="institutionTeachingAll" class="institution-teaching-option" type="button" data-teaching="all" aria-pressed="${state.teaching === "all"}">
                <span class="institution-teaching-symbol" aria-hidden="true">${institutionFilterIcon("compass")}</span><span><strong>${filterText("teachingAll")}</strong><small>${filterText("teachingAllHint")}</small></span><span class="institution-mode-count" aria-hidden="true">${moveData[type].institutions.length}</span>
            </button>
            <button id="institutionTeachingEnglish" class="institution-teaching-option" type="button" data-teaching="english" aria-pressed="${state.teaching === "english"}">
                <span class="institution-teaching-symbol" aria-hidden="true">EN</span><span><strong>${filterText("teachingEnglish")}</strong><small>${filterText("teachingEnglishHint")}</small></span><span class="institution-mode-count" aria-hidden="true">${englishCount}</span>
            </button>
            ${["japanese", "both"].map(mode => `<button id="institutionTeaching-${mode}" class="institution-teaching-option" type="button" data-teaching="${mode}" aria-pressed="${state.teaching === mode}"><span class="institution-teaching-symbol" aria-hidden="true">${mode === "japanese" ? "JP" : "↔"}</span><span><strong>${studyContextCopy()[mode]}</strong></span></button>`).join("")}
        </div>
        ${isLanguagePreparation(type) ? `<p class="institution-filter-hint">${studyContextCopy().first}</p>` : ""}
        <div class="route-catalog-actions institution-handoff"><a class="btn btn-secondary" data-study-map href="${escapeInstitutionHtml(JSGStudyContext.mapUrl(currentStudyContext()))}">${studyContextCopy().map}</a><a class="btn btn-secondary" data-study-route href="${escapeInstitutionHtml(JSGStudyContext.routeUrl(currentStudyContext()))}">${studyContextCopy().route}</a></div>
        <div class="institution-filter-grid institution-explorer-search">
            <label class="institution-filter-field institution-search-field"><span>${filterText("searchLabel")}</span><span class="institution-search-input">${institutionFilterIcon("search")}<input type="search" id="institutionSearchInput" maxlength="120" autocomplete="off" placeholder="${filterText("searchPlaceholder")}" value="${escapeInstitutionHtml(state.search)}"></span></label>
            <label class="institution-filter-field"><span>${filterText("cityLabel")}</span><select id="institutionCitySelect"><option value="all">${filterText("anyCity")}</option>${cityOptions.map(option => `<option value="${escapeInstitutionHtml(option.value)}" ${option.value === state.city ? "selected" : ""}>${escapeInstitutionHtml(option.label)}</option>`).join("")}</select></label>
            <label class="institution-filter-field"><span>${filterText("sortLabel")}</span><select id="institutionSortSelect">
                <option value="default" ${state.sort === "default" ? "selected" : ""}>${filterText("sortDefault")}</option>
                <option value="name" ${state.sort === "name" ? "selected" : ""}>${filterText("sortName")}</option>
                <option value="priceAsc" ${state.sort === "priceAsc" ? "selected" : ""} ${english || state.teaching === "both" ? "disabled" : ""}>${filterText("sortCheap")}</option>
                <option value="priceDesc" ${state.sort === "priceDesc" ? "selected" : ""} ${english || state.teaching === "both" ? "disabled" : ""}>${filterText("sortExpensive")}</option>
            </select></label>
        </div>
        <div class="institution-interest-section">${group("fieldLabel", "field", fieldOptions)}<p class="institution-filter-hint">${filterText("fieldHint")}</p></div>
        ${english ? `<div class="institution-english-note"><span aria-hidden="true">EN</span><div><p id="institutionMultiHint">${filterText("englishIntro")}</p><details id="institutionEnglishHelp" ${state.englishHelpOpen ? "open" : ""}><summary id="institutionEnglishHelpSummary">${filterText("englishDetails")}</summary><p>${filterText("englishNote")}</p><p>${filterText("englishPriceNote")}</p></details></div></div>` : `
        <details class="institution-advanced" id="institutionAdvanced" ${state.advancedOpen ? "open" : ""}>
            <summary id="institutionAdvancedSummary"><span>${filterText("advanced")}</span><span class="institution-advanced-count">${state.level.length + state.extra.length || "+"}</span></summary>
            <div class="institution-advanced-body">
                ${group("levelLabel", "level", institutionLevelFilters)}
                ${group("extraLabel", "extra", institutionExtraFilters, "anyExtra")}
                <p class="institution-filter-hint" id="institutionMultiHint">${filterText("multiHint")}</p>
                <p class="institution-filter-hint institution-filter-source" id="institutionSourceHint">${filterText("sourceHint")}</p>
            </div>
        </details>`}
        <div class="institution-selection-row">
            <div class="institution-active-filters" role="group" aria-label="${filterText("activeLabel")}">
                ${entries.map((entry, index) => `<button type="button" class="institution-active-chip" id="institutionRemove-${entry.group}-${entry.value || "value"}" data-remove-filter="${index}" aria-label="${escapeInstitutionHtml(`${filterText("removeFilter")}: ${entry.label}`)}"><span>${escapeInstitutionHtml(entry.label)}</span><span aria-hidden="true">×</span></button>`).join("")}
            </div>
            <button class="institution-reset-btn" type="button" id="institutionResetFilters">${filterText("reset")}</button>
        </div>`;
    activateInstitutionFilterControls(type);
}

function renderInstitutionEnglishInfo(type, school, expanded = false) {
    const english = institutionEnglishMode(type) || institutionFilterState.teaching === "both";
    const programmes = getInstitutionEnglishPrograms(type, school, institutionFilterState, english);
    if (!programmes.length) return "";
    const language = getInstitutionFilterLanguage();
    if (!expanded && !english) return `<span class="institution-english-badge"><span aria-hidden="true">EN</span>${filterText("programmesLabel")}</span>`;
    const shown = expanded ? programmes : programmes.slice(0, 2);
    return `<section class="institution-programmes" aria-label="${filterText("programmesLabel")}">
        <span class="institution-english-badge"><span aria-hidden="true">EN</span>${filterText("programmesLabel")}</span>
        ${shown.map(programme => `<div class="institution-programme" data-english-programme="${escapeInstitutionHtml(programme.id)}">
            <h4>${escapeInstitutionHtml(programme.name)}</h4>
            <p class="institution-programme-city">${programme.cities.map(city => escapeInstitutionHtml(window.JSGGuideCatalog.cityLabel(city, language))).join(" · ")}</p>
            <p>${escapeInstitutionHtml(programme.summary[language])}</p>
            <a href="${escapeInstitutionHtml(programme.admissions)}" target="_blank" rel="noopener noreferrer">${filterText("programmeSource")}</a>
            ${expanded ? `<small>${filterText("checked")}: ${escapeInstitutionHtml(programme.checked)} · <a href="${escapeInstitutionHtml(programme.source)}" target="_blank" rel="noopener noreferrer">${t("officialSiteBtn")}</a></small>` : ""}
        </div>`).join("")}
        ${programmes.length > shown.length ? `<p class="institution-filter-hint">${filterText("programmeMore")}</p>` : ""}
        ${expanded ? `<p class="institution-filter-hint">${filterText("englishDisclaimer")}</p><p class="institution-filter-hint">${filterText("programmeCostNote")}</p>` : ""}
    </section>`;
}

function renderInstitutionDetails(type, school) {
    const view = getLocalizedInstitution(school);
    const costCities = window.JSGGuideCatalog.schoolCities(school);
    const costCity = costCities.find(city => city.toLowerCase() === institutionFilterState.city.toLowerCase()) || (institutionFilterState.city === "all" && costCities.length === 1 ? costCities[0] : "");
    const costUrl = JSGStudyContext.routeUrl({ ...currentStudyContext(), city: costCity || currentStudyContext().city }, `${type}-${school.originalIndex}`, costCity);
    const costLabel = { ru: "Посчитать стоимость обучения", en: "Estimate study costs", jp: "学費を概算する" }[getInstitutionFilterLanguage()] || "Estimate study costs";

    return `
        ${renderInstitutionEnglishInfo(type, school, true)}
        <div class="institution-tags institution-tags-expanded">
            ${view.tags.map(function (tag) {
        return `<span>${escapeInstitutionHtml(tag)}</span>`;
    }).join("")}
        </div>

        <div class="institution-info">
            <p><strong>${t("labelLanguage")}</strong> ${escapeInstitutionHtml(view.level)}</p>
            <p><strong>${t("labelCost")}</strong> ${escapeInstitutionHtml(view.cost)}</p>
            ${view.entrance ? `<p><strong>${t("labelEntrance")}</strong> ${escapeInstitutionHtml(view.entrance)}</p>` : ""}
            <p><strong>${t("labelAudience")}</strong> ${escapeInstitutionHtml(view.audience)}</p>
            <p><strong>${t("labelReview")}</strong> ${escapeInstitutionHtml(view.review || t("defaultReview"))}</p>
        </div>
        ${window.JSGInstitutionData?.detailsHtml(school.name, costCity, getInstitutionFilterLanguage()) || ""}

        <div class="institution-actions">
            <a class="btn btn-secondary institution-cost-link" href="${escapeInstitutionHtml(costUrl)}">${type === "language" ? costLabel : studyContextCopy().route}</a>
            <button class="institution-select-study-btn" type="button" data-select-study-index="${school.originalIndex}" data-study-option-id="${type}-${school.originalIndex}">
                ${t("selectStudyForProfileBtn")}
            </button>

            <button class="institution-favorite-btn" type="button" data-favorite-index="${school.originalIndex}">
                ${t("addFavoriteBtn")}
            </button>

            <a href="${school.url}" target="_blank" rel="noopener noreferrer" class="institution-link">
                ${t("officialSiteBtn")}
            </a>
        </div>
    `;
}

let activeInstitutionDetails = null;

function getInstitutionDialog() {
    const dialog = document.getElementById("institutionDialog");
    if (!dialog || dialog.dataset.ready) return dialog;
    dialog.dataset.ready = "true";
    dialog.addEventListener("close", function () {
        // A queued close event must not reset a subsequently reopened dialog.
        if (dialog.open) return;
        const openerId = activeInstitutionDetails?.id;
        activeInstitutionDetails = null;
        document.querySelectorAll("[data-institution-toggle]").forEach(function (button) {
            button.setAttribute("aria-expanded", "false");
            if (button.dataset.institutionId === openerId) button.focus({ preventScroll: true });
        });
    });
    let backdropPress = false;
    function isBackdrop(event) {
        const rect = dialog.getBoundingClientRect();
        return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
    }
    dialog.addEventListener("pointerdown", function (event) { backdropPress = isBackdrop(event); });
    dialog.addEventListener("click", function (event) {
        if (backdropPress && isBackdrop(event)) dialog.close();
        backdropPress = false;
    });
    return dialog;
}

function openInstitutionDetails(type, school) {
    const dialog = getInstitutionDialog();
    if (!dialog) return;
    const view = getLocalizedInstitution(school);
    const id = `${type}-${school.originalIndex}`;
    const wasOpen = dialog.open;
    const focusKey = dialog.contains(document.activeElement)
        ? document.activeElement.dataset.institutionFocus : null;
    const scrollTop = dialog.scrollTop;
    activeInstitutionDetails = { type, id, name: school.name };
    dialog.innerHTML = `
        <header class="institution-dialog-header">
            <div>
                <span class="institution-tile-type">${getInstitutionTypeLabel(type)}</span>
                <h2 id="institutionDialogTitle" tabindex="-1" data-institution-focus="title">${escapeInstitutionHtml(view.name)}</h2>
                <p class="institution-tile-city">${escapeInstitutionHtml(view.city)}</p>
            </div>
            <button class="institution-dialog-close" type="button" aria-label="${workText("closeAction")}" data-institution-close data-institution-focus="close">×</button>
        </header>
        <div class="institution-dialog-content">
            <p class="institution-dialog-direction"><strong>${t("labelDirection")}</strong> ${escapeInstitutionHtml(view.direction)}</p>
            ${renderInstitutionDetails(type, school)}
        </div>
    `;
    dialog.querySelector("[data-institution-close]").addEventListener("click", function () { dialog.close(); });
    for (const [selector, key] of [["[data-select-study-index]", "select"], ["[data-favorite-index]", "favorite"], [".institution-link", "website"]]) {
        dialog.querySelector(selector).dataset.institutionFocus = key;
    }
    activateSelectedStudyButtons(type, dialog);
    activateFavoriteButtons(type, dialog);
    document.querySelectorAll("[data-institution-toggle]").forEach(function (button) {
        button.setAttribute("aria-expanded", String(button.dataset.institutionId === id));
    });
    if (!wasOpen) dialog.showModal();
    const focusTarget = [...dialog.querySelectorAll("[data-institution-focus]")].find(function (node) {
        return node.dataset.institutionFocus === (focusKey || "title");
    });
    focusTarget.focus({ preventScroll: true });
    dialog.scrollTop = wasOpen ? scrollTop : 0;
}

function renderInstitutionCards(type, institutions) {
    if (!institutionGrid) {
        return;
    }

    const dialog = getInstitutionDialog();
    const openSchool = activeInstitutionDetails?.type === type && institutions.find(function (school) {
        return school.name === activeInstitutionDetails.name;
    });
    if (!openSchool && dialog?.open) dialog.close();

    if (institutions.length === 0) {
        institutionGrid.innerHTML = `
            <div class="institution-empty-state">
                <span class="institution-empty-symbol" aria-hidden="true">${institutionFilterIcon("search")}</span>
                <h3>${filterText("noResultsTitle")}</h3>
                <p>${filterText(institutionFilterState.teaching === "english" && type !== "university" ? "noEnglish" : "noResultsText")}</p>
                <button type="button" class="btn btn-secondary" id="institutionEmptyReset">${filterText("reset")}</button>
                ${institutionFilterState.teaching === "english" && type !== "university" ? `<button type="button" class="btn" id="institutionShowEnglish">${filterText("showEnglishUniversities")}</button>` : ""}
            </div>
        `;
        document.getElementById("institutionEmptyReset").addEventListener("click", () => {
            resetInstitutionFilters(); updateInstitutionResults(type); document.getElementById("institutionSearchInput")?.focus({ preventScroll: true });
        });
        document.getElementById("institutionShowEnglish")?.addEventListener("click", () => {
            document.querySelector('[data-study="university"]')?.click();
            institutionFilterState.teaching = "english";
            updateInstitutionResults("university");
            document.getElementById("institutionTeachingEnglish")?.focus({ preventScroll: true });
        });
        return;
    }

    let cardsHtml = "";

    institutions.forEach(function (school, visibleIndex) {
        const view = getLocalizedInstitution(school);
        const cover = { language: "language-school-bg", university: "university-bg", college: "senmon-bg" }[type];
        const english = institutionEnglishMode(type) || (institutionFilterState.teaching === "both" && getInstitutionEnglishPrograms(type, school, institutionFilterState, true).length > 0);
        const programmeCities = [...new Set(getInstitutionEnglishPrograms(type, school, institutionFilterState, true).flatMap(programme => programme.cities))];

        cardsHtml += `
            <article class="institution-card institution-tile" data-institution-card-index="${visibleIndex}">
                <div class="institution-tile-cover" aria-hidden="true">
                    <img src="assets/images/institutions/${cover}.webp" alt="" width="1200" height="675" loading="lazy" decoding="async">
                </div>
                <div class="institution-tile-body">
                    <span class="institution-tile-type">${getInstitutionTypeLabel(type)}</span>
                    <h3>${escapeInstitutionHtml(view.name)}</h3>
                    <p class="institution-tile-city">${english ? programmeCities.map(city => escapeInstitutionHtml(window.JSGGuideCatalog.cityLabel(city, getInstitutionFilterLanguage()))).join(" · ") : escapeInstitutionHtml(view.city)}</p>
                    ${renderInstitutionEnglishInfo(type, school)}
                    ${english ? "" : `<p class="institution-tile-direction"><strong>${t("labelDirection")}</strong> ${escapeInstitutionHtml(view.direction)}</p>`}
                    <footer class="institution-tile-footer">
                        <button class="btn btn-secondary" type="button" data-institution-toggle data-institution-id="${type}-${school.originalIndex}" aria-haspopup="dialog" aria-expanded="false" aria-controls="institutionDialog">
                            <span>${t("institutionDetailsBtn")}</span><span aria-hidden="true">↗</span>
                        </button>
                    </footer>
                </div>
            </article>
        `;
    });

    institutionGrid.innerHTML = cardsHtml;
    institutionGrid.querySelectorAll("[data-institution-card-index]").forEach(function (card) {
        const school = institutions[Number(card.dataset.institutionCardIndex)];
        card.querySelector("[data-institution-toggle]").addEventListener("click", function () {
            openInstitutionDetails(type, school);
        });
    });
    if (openSchool && dialog?.open) openInstitutionDetails(type, openSchool);
}

function updateInstitutionResults(type) {
    const advanced = document.getElementById("institutionAdvanced");
    if (advanced) institutionFilterState.advancedOpen = advanced.open;
    const help = document.getElementById("institutionEnglishHelp");
    if (help) institutionFilterState.englishHelpOpen = help.open;
    const active = document.activeElement;
    const focused = institutionFilters?.contains(active) ? { id: active.id, group: active.dataset.filterGroup, value: active.dataset.filterValue, start: active.selectionStart, end: active.selectionEnd } : null;
    const filteredInstitutions = getFilteredInstitutions(type);
    renderInstitutionFilters(type, filteredInstitutions.length);
    renderInstitutionCards(type, filteredInstitutions);
    const url = new URL(location.href);
    const contextParams = JSGStudyContext.params(currentStudyContext());
    for (const key of ["path", "teaching", "city", "goal", "preparation"]) {
        url.searchParams.delete(key);
        if (contextParams.has(key)) url.searchParams.set(key, contextParams.get(key));
    }
    if (url.searchParams.has("school") && !filteredInstitutions.some(school => `${type}-${school.originalIndex}` === url.searchParams.get("school"))) url.searchParams.delete("school");
    history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    for (const link of document.querySelectorAll('#siteNavigation a[href]')) {
        if (new URL(link.href, location.href).pathname === '/map.html') link.href = JSGStudyContext.mapUrl(currentStudyContext());
    }
    if (focused) {
        const target = (focused.id ? document.getElementById(focused.id) : [...institutionFilters.querySelectorAll("[data-filter-group]")].find(button => button.dataset.filterGroup === focused.group && button.dataset.filterValue === focused.value)) || document.getElementById("institutionSearchInput");
        target?.focus({ preventScroll: true });
        if (focused.id === "institutionSearchInput" && Number.isInteger(focused.start)) target?.setSelectionRange(focused.start, focused.end);
    }
}

function resetInstitutionFilters() {
    institutionContext = JSGStudyContext.normalize();
    document.getElementById("institutionAdvanced")?.removeAttribute("open");
    document.getElementById("institutionEnglishHelp")?.removeAttribute("open");
    institutionFilterState.search = "";
    institutionFilterState.teaching = "all";
    institutionFilterState.advancedOpen = false;
    institutionFilterState.englishHelpOpen = false;
    institutionFilterState.city = "all";
    institutionFilterState.field = [];
    institutionFilterState.level = [];
    institutionFilterState.extra = [];
    institutionFilterState.sort = "default";
}

function activateInstitutionFilterControls(type) {
    const citySelect = document.getElementById("institutionCitySelect");
    const sortSelect = document.getElementById("institutionSortSelect");
    const resetButton = document.getElementById("institutionResetFilters");
    const search = document.getElementById("institutionSearchInput");
    const applySearch = () => {
        institutionFilterState.search = search.value.slice(0, 120);
        updateInstitutionResults(type);
    };
    search?.addEventListener("input", event => { if (!event.isComposing) applySearch(); });
    search?.addEventListener("compositionend", applySearch);
    const advanced = document.getElementById("institutionAdvanced");
    advanced?.addEventListener("toggle", () => { if (advanced.isConnected) institutionFilterState.advancedOpen = advanced.open; });
    institutionFilters.querySelectorAll("[data-teaching]").forEach(button => button.addEventListener("click", () => {
        institutionFilterState.teaching = button.dataset.teaching;
        if (["english", "both"].includes(institutionFilterState.teaching) && institutionFilterState.sort.startsWith("price")) institutionFilterState.sort = "default";
        updateInstitutionResults(type);
    }));
    const entries = institutionActiveFilters(type);
    institutionFilters.querySelectorAll("[data-remove-filter]").forEach(button => button.addEventListener("click", () => {
        const entry = entries[Number(button.dataset.removeFilter)];
        if (!entry) return;
        if (entry.group === "path") institutionContext = { ...institutionContext, path: "all" };
        else if (["field", "level", "extra"].includes(entry.group)) institutionFilterState[entry.group] = institutionFilterState[entry.group].filter(value => value !== entry.value);
        else institutionFilterState[entry.group] = entry.group === "search" ? "" : "all";
        updateInstitutionResults(type);
    }));
    if (citySelect) {
        citySelect.addEventListener("change", function () {
            institutionFilterState.city = citySelect.value;
            updateInstitutionResults(type);
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener("change", function () {
            institutionFilterState.sort = sortSelect.value;
            updateInstitutionResults(type);
        });
    }

    institutionFilters.querySelectorAll("[data-filter-group]").forEach(function (button) {
        button.addEventListener("click", function () {
            const group = button.getAttribute("data-filter-group");
            const value = button.getAttribute("data-filter-value");

            if (!["field", "level", "extra"].includes(group)) return;
            const selected = institutionFilterState[group];
            institutionFilterState[group] = value === "all" ? [] : selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];

            updateInstitutionResults(type);
        });
    });

    if (resetButton) {
        resetButton.addEventListener("click", function () {
            resetInstitutionFilters();
            updateInstitutionResults(type);
        });
    }
}


const studyGlossaryByLang = {
    ru: {
        title: "Сложные слова в этом пути",
        language: [
            { term: "日本語学校", text: "Языковая школа, где иностранцы интенсивно учат японский." },
            { term: "JLPT", text: "Экзамен по японскому языку: N5, N4, N3, N2, N1." },
            { term: "EJU", text: "Экзамен для поступления иностранцев в японские университеты." },
            { term: "COE", text: "Документ из Японии, который обычно нужен перед долгосрочной визой." }
        ],
        university: [
            { term: "学士課程", text: "Бакалавриат, обычно 4 года обучения в университете." },
            { term: "EJU", text: "Экзамен, который часто нужен для поступления на японские программы." },
            { term: "JLPT N1/N2", text: "Ориентир по японскому языку для учёбы на японском." },
            { term: "英語プログラム", text: "Программа обучения на английском языке." }
        ],
        college: [
            { term: "専門学校", text: "Профессиональный колледж с упором на практические навыки." },
            { term: "BJT", text: "Тест японского для делового общения. Иногда принимается как подтверждение уровня." },
            { term: "EJU 200+", text: "Ориентир по баллам EJU по японскому, который могут принимать некоторые школы." },
            { term: "実践的", text: "Практический, то есть ближе к реальной работе и навыкам." }
        ]
    },
    en: {
        title: "Difficult words in this path",
        language: [
            { term: "日本語学校", text: "Japanese language school where international students study Japanese intensively." },
            { term: "JLPT", text: "Japanese-language test: N5, N4, N3, N2, N1." },
            { term: "EJU", text: "Exam often used by international students for Japanese university admission." },
            { term: "COE", text: "Document from Japan usually needed before a long-term visa application." }
        ],
        university: [
            { term: "学士課程", text: "Bachelor’s program, usually four years at university." },
            { term: "EJU", text: "Exam often required for Japanese-taught university programs." },
            { term: "JLPT N1/N2", text: "Japanese-level target for studying in Japanese." },
            { term: "英語プログラム", text: "Degree program taught in English." }
        ],
        college: [
            { term: "専門学校", text: "Vocational college focused on practical skills." },
            { term: "BJT", text: "Business Japanese test. Some schools accept it as proof of Japanese level." },
            { term: "EJU 200+", text: "A Japanese-score guideline that some schools may accept." },
            { term: "実践的", text: "Practical, closer to real work and usable skills." }
        ]
    },
    jp: {
        title: "この進路の難しい言葉",
        language: [
            { term: "日本語学校", text: "留学生が日本語を集中的に学ぶ学校です。" },
            { term: "JLPT", text: "日本語能力試験です。N5からN1まであります。" },
            { term: "EJU", text: "日本の大学を目指す留学生向けの試験です。" },
            { term: "COE", text: "在留資格認定証明書です。長期ビザ申請の前に必要になることが多い書類です。" }
        ],
        university: [
            { term: "学士課程", text: "大学の学部課程です。多くの場合4年間です。" },
            { term: "EJU", text: "日本語課程の大学入試で使われることが多い試験です。" },
            { term: "JLPT N1/N2", text: "日本語で学ぶ場合の日本語力の目安です。" },
            { term: "英語プログラム", text: "英語で授業を受ける学位プログラムです。" }
        ],
        college: [
            { term: "専門学校", text: "実践的な職業スキルを学ぶ学校です。" },
            { term: "BJT", text: "ビジネス日本語のテストです。日本語力の証明として使われることがあります。" },
            { term: "EJU 200+", text: "学校によって認められることがある日本語の点数目安です。" },
            { term: "実践的", text: "実際の仕事や使えるスキルに近いという意味です。" }
        ]
    }
};

function getStudyGlossary(type) {
    const language = getInstitutionFilterLanguage();
    const pack = studyGlossaryByLang[language] || studyGlossaryByLang.ru;
    return {
        title: pack.title,
        terms: pack[type] || []
    };
}

function renderStudyTermGuide(type) {
    const glossary = getStudyGlossary(type);

    if (!glossary.terms.length) {
        return "";
    }

    return `
        <section class="simple-term-box study-term-guide">
            <div class="simple-term-head">
                <span class="simple-term-icon">🧩</span>
                <h4>${glossary.title}</h4>
            </div>
            <div class="simple-term-grid">
                ${glossary.terms.map(function (item) {
        return `
                    <article class="simple-term-item">
                        <span class="simple-term-word">${item.term}</span>
                        <p>${item.text}</p>
                    </article>
                `;
    }).join("")}
            </div>
        </section>
    `;
}

function renderInstitutions(type) {
    const data = moveData[type];

    if (!data) {
        return;
    }

    if (currentInstitutionType !== type) {
        currentInstitutionType = type;
        // Switching stage keeps city and teaching preferences, but not type-specific facets.
        institutionFilterState.search = "";
        institutionFilterState.field = [];
        institutionFilterState.level = [];
        institutionFilterState.extra = [];
        const chain = institutionContext.path === `language-${type}` || type === "language" && isLanguagePreparation(type) || institutionContext.path === "study-work";
        if (!chain && !applyingStudyContext) institutionContext = { ...institutionContext, path: type };
    }

    if (resultBadge) {
        resultBadge.textContent = getInstitutionTypeLabel(type);
    }
    resultTitle.textContent = t(getMoveResultTitleKey(type));
    resultText.textContent = t(getMoveResultTextKey(type));

    updateInstitutionResults(type);

    const requirements = getLocalizedRequirements(type);

    currentRequirementItems = requirements.items;

    requirementsBox.innerHTML = `
        <button id="requirementsToggleBtn" class="requirements-toggle-btn" type="button" aria-expanded="false">
            <div class="requirements-toggle-main">
                <span class="requirements-toggle-icon">📄</span>
                <div class="requirements-toggle-copy">
                    <span class="requirements-toggle-kicker">${t("requirementsBadge")}</span>
                    <strong>${getInstitutionTypeLabel(type)}</strong>
                </div>
            </div>

            <span id="requirementsToggleState" class="requirements-toggle-state">${t("requirementsOpenBtn")}</span>
        </button>

        <div id="requirementsToggleContent" class="requirements-toggle-content hidden-content">
            <div class="requirements-header">
                <h3>${t("requirementsBadge")}: ${getInstitutionTypeLabel(type)}</h3>

                <p class="section-text">
                    ${t("requirementsText")}
                </p>
            </div>

            ${renderStudyTermGuide(type)}

            <div class="requirements-grid">
                <div class="requirements-list">
                    <h4>${t("requirementsMainList")}</h4>

                    <div class="requirement-buttons">
                        ${renderRequirementButtons(requirements.items)}
                    </div>
                </div>

                <div id="requirementDetailWrap">
                    ${renderRequirementDetail(requirements.items[0])}
                </div>
            </div>

            <div class="requirements-summary-grid">
                <div class="requirements-note">
                    <h4>${t("requirementsLanguageTitle")}</h4>
                    <p>${requirements.language}</p>
                </div>

                <div class="requirements-note">
                    <h4>${t("requirementsMoneyTitle")}</h4>
                    <p>${requirements.money}</p>
                </div>
            </div>
        </div>
    `;

    activateRequirementButtons();
    activateRequirementsToggle();

    showElement(moveResult);
    scrollToElement(moveResult);
}

if (startGoalBtn) {
    startGoalBtn.addEventListener("click", function () {
        showElement(goalOptions);
        hideElement(studyOptions);
        hideElement(workEmptyBox);
        hideElement(moveResult);
        resetWorkPathResult();

        scrollToElement(goalOptions);
    });
}

document.querySelectorAll("[data-goal]").forEach(function (button) {
    button.addEventListener("click", function () {
        const goal = button.getAttribute("data-goal");

        clearActiveCards("[data-goal]");
        button.classList.add("active");

        hideElement(workEmptyBox);
        hideElement(studyOptions);
        hideElement(moveResult);
        resetWorkPathResult();

        if (goal === "study") {
            showElement(studyOptions);
            scrollToElement(studyOptions);
        }

        if (goal === "work") {
            showElement(workEmptyBox);
            scrollToElement(workEmptyBox);
        }
    });
});

document.querySelectorAll("[data-work-path]").forEach(function (button) {
    button.addEventListener("click", function () {
        const pathKey = button.getAttribute("data-work-path");

        clearActiveCards("[data-work-path]");
        button.classList.add("active");

        renderWorkPath(pathKey);
    });
});

document.querySelectorAll("[data-study]").forEach(function (button) {
    button.addEventListener("click", function () {
        const type = button.getAttribute("data-study");

        clearActiveCards("[data-study]");
        button.classList.add("active");

        renderInstitutions(type);
    });
});

if (backToStudyBtn) {
    backToStudyBtn.addEventListener("click", function () {
        hideElement(moveResult);
        showElement(studyOptions);
        scrollToElement(studyOptions);
    });
}

window.addEventListener("languageChanged", function () {
    const openedResult = moveResult && !moveResult.classList.contains("hidden-content");
    const activeStudyCard = document.querySelector("[data-study].active");

    if (openedResult && activeStudyCard) {
        const type = activeStudyCard.getAttribute("data-study");
        renderInstitutions(type);
    }

    const openedWorkResult = workPathResult && !workPathResult.classList.contains("hidden-content") && workPathResult.innerHTML.trim();
    const activeWorkCard = document.querySelector("[data-work-path].active");

    if (openedWorkResult && activeWorkCard) {
        renderWorkPath(activeWorkCard.getAttribute("data-work-path"));
    }
});

/* ===== Student life after arrival ===== */

const studentLifeDataByLang = {
    ru: {
    arrival: {
        emoji: "🧭",
        title: "Первые шаги после приезда",
        lead: "Самая важная логика: сначала легализовать адрес и базовые документы, потом уже работа, банк, телефон и квартира. Не откладывай мэрию: после того как определился с жильём, регистрацию адреса нужно сделать в течение 14 дней.",
        warningTitle: "Короткий порядок действий",
        warningText: "В аэропорту проверь 在留カード и, если планируешь работать, подай заявление на 資格外活動許可. Если не сделал это в аэропорту, нельзя начинать подработку — сначала нужно получить разрешение через иммиграционное бюро.",
        steps: [
            "В аэропорту получить 在留カード, если её выдают в аэропорту прибытия.",
            "Сохранить адрес временного/постоянного жилья и документы от школы.",
            "В течение 14 дней после заселения прийти в 市役所 / 区役所 и подать 転入届.",
            "В мэрии оформить 国民健康保険 и уточнить снижение платежей для студента с низким доходом.",
            "Если тебе 20+ лет — оформить 国民年金 и сразу подать 学生納付特例, чтобы не платить пенсию во время учёбы, если подходишь по условиям.",
            "Дождаться уведомления My Number, затем подать заявку на My Number Card.",
            "Открыть банк, телефон/SIM, IC-карту, настроить оплату коммуналки и страховки.",
            "Найти подработку только после получения разрешения на работу."
        ],
        cards: [
            {
                title: "Что взять в мэрию",
                text: "Обычно нужны паспорт, 在留カード, адрес проживания, документы школы и ручка. Лучше взять всё, что есть: договор жилья, студенческий билет, COE/копии документов и телефон с переводчиком.",
                bullets: [
                    "Паспорт и 在留カード — обязательно.",
                    "Адрес нужно писать точно: дом, комната, почтовый индекс.",
                    "После регистрации адреса можно получать услуги: страховку, пенсию, My Number, справки.",
                    "Попроси сразу объяснить, как оплачивать 国民健康保険: конбини, банк, автосписание."
                ]
            },
            {
                title: "Главная ошибка новичка",
                text: "Не начинать работу до разрешения. Даже если работодатель говорит “ничего страшного”, ответственность будет на тебе как на владельце студенского статуса.",
                bullets: [
                    "Без 資格外活動許可 студент не имеет права работать.",
                    "Нельзя превышать лимит часов.",
                    "Нельзя работать в запрещённых сферах, связанных с adult entertainment business.",
                    "Нарушения могут повлиять на продление визы."
                ]
            }
        ],
        links: [
            { label: "Immigration Services Agency — процедуры в муниципалитете", url: "https://www.moj.go.jp/isa/content/001453455.pdf" },
            { label: "Study in Japan — part-time work", url: "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/" }
        ]
    },
    cityhall: {
        emoji: "🏢",
        title: "Мэрия, регистрация адреса и страховка",
        lead: "市役所 / 区役所 — это первое место, куда студент должен сходить после заселения. Там ты регистрируешь адрес, оформляешь медицинскую страховку, пенсию и начинаешь процесс My Number.",
        warningTitle: "Срок",
        warningText: "После того как у тебя появился адрес в Японии, подай 転入届 в течение 14 дней. Без регистрации адреса сложнее оформить страховку, банк, телефон, My Number и другие услуги.",
        steps: [
            "Подать 転入届 — уведомление о въезде/переезде в город.",
            "Поставить адрес на 在留カード.",
            "Оформить 国民健康保険 — национальную медицинскую страховку.",
            "Уточнить, нужно ли подать 所得申告 / income declaration, чтобы страховой взнос был рассчитан как для человека с низким доходом.",
            "Получить информацию о платежах: когда придут счета, где платить и можно ли сделать автосписание.",
            "Попросить 住民票, если она нужна для банка, телефона, школы или аренды жилья."
        ],
        cards: [
            {
                title: "国民健康保険 — что это",
                text: "Это государственная медицинская страховка для жителей Японии, включая иностранцев, которые остаются в Японии больше 3 месяцев. Она нужна, чтобы не платить полную стоимость лечения.",
                bullets: [
                    "Обычно страховка покрывает 70% медицинских расходов, а ты платишь 30%.",
                    "Покрываются обычные больницы, клиники, часть стоматологии и лекарства по страховке.",
                    "Не всё покрывается: косметика, некоторые справки, отдельная палата, часть специальных процедур оплачиваются отдельно.",
                    "Если доход низкий, спроси про 減額 / 軽減 — снижение страховых взносов."
                ]
            },
            {
                title: "Когда получаешь страховку",
                text: "Обычно оформление делается в мэрии после регистрации адреса. Способ подтверждения страховки зависит от текущей системы и города: My Number Card как страховка, 資格確認書 или другой документ о праве на страхование.",
                bullets: [
                    "После 2024 года обычные пластиковые страховые карты постепенно заменены системой My Number Card / 資格確認書.",
                    "Если My Number Card ещё нет, в мэрии уточни, какой документ показывать в больнице.",
                    "До визита в больницу проверь, что ты реально числишься в страховке.",
                    "Счета за страховку обычно приходят позже по почте."
                ]
            },
            {
                title: "Снижение платежей для студентов",
                text: "Размер 国民健康保険 зависит от прошлого дохода и правил конкретного города. У студентов в первый год часто низкий доход в Японии, поэтому важно правильно подать данные о доходе.",
                bullets: [
                    "Скажи в мэрии: 留学生で収入が少ないです。保険料の減額はできますか。",
                    "Даже если доход был 0, иногда нужно подать декларацию о доходе, чтобы система увидела низкий доход.",
                    "В Киото для частных иностранных студентов встречаются отдельные субсидии, но их нужно оформлять отдельно и каждый год проверять условия.",
                    "Если начнёшь много работать, в следующем году страховка может стать дороже."
                ]
            }
        ],
        links: [
            { label: "Study in Japan — National Health Insurance", url: "https://www.studyinjapan.go.jp/en/life/insurance/" },
            { label: "Digital Agency — My Number as health insurance card", url: "https://www.digital.go.jp/en/policies/mynumber/insurance-card" },
            { label: "Kyoto University — city/ward office procedures", url: "https://kuiso.oc.kyoto-u.ac.jp/en/life/resident/" }
        ]
    },
    workpermit: {
        emoji: "🪪",
        title: "Разрешение на подработку: 資格外活動許可",
        lead: "Студенческая виза даёт право учиться, но не даёт автоматическое право работать. Для подработки нужно разрешение на деятельность вне статуса — 資格外活動許可.",
        warningTitle: "Где сделать",
        warningText: "Лучший вариант — подать заявление в аэропорту при въезде, когда получаешь 在留カード. Если забыл, подай заявление в региональном иммиграционном бюро до начала работы.",
        steps: [
            "При въезде с новым студенческим статусом спросить в аэропорту про 資格外活動許可.",
            "Если не сделал в аэропорту — найти ближайшее 出入国在留管理局.",
            "Подготовить паспорт, 在留カード и заявление.",
            "Получить штамп/отметку разрешения.",
            "Показать работодателю, что разрешение есть.",
            "Следить за часами: во время учёбы обычно до 28 часов в неделю."
        ],
        cards: [
            {
                title: "Если сделал в аэропорту",
                text: "Это самый удобный вариант. Ты получаешь право искать подработку почти сразу после оформления базовых процедур. Всё равно сначала проверь, что отметка реально стоит на 在留カード или в документах.",
                bullets: [
                    "Проверь обратную сторону 在留カード.",
                    "Сделай фото разрешения для себя.",
                    "Скажи работодателю, что ты студент и у тебя есть 資格外活動許可.",
                    "Не начинай работу, если не уверен, что разрешение оформлено."
                ]
            },
            {
                title: "Если забыл в аэропорту",
                text: "Это не катастрофа. Просто нельзя работать, пока разрешение не получено. Нужно идти в иммиграционное бюро и подавать заявление там.",
                bullets: [
                    "Не выходи на смену “пока ждёшь”.",
                    "Проверь часы работы иммиграционного бюро и список документов.",
                    "Срок обработки может занять время, поэтому лучше сделать заранее.",
                    "После получения разрешения следи за лимитом часов."
                ]
            },
            {
                title: "Что нельзя",
                text: "Нельзя работать в adult entertainment businesses и связанных с ними местах. Обычная работа в кафе, ресторане, конбини, отеле или складе обычно нормальна, но нужно проверять конкретное место.",
                bullets: [
                    "Не работай в hostess/host club, cabaret, sex-related business.",
                    "С осторожностью относись к ночным барам, snack bar, pachinko, game center и другим местам под 風営法.",
                    "Если это обычный ресторан или бар без adult entertainment — чаще всего это другая категория, но лучше уточнять у работодателя.",
                    "При сомнении спроси у школы или иммиграционного бюро."
                ]
            }
        ],
        links: [
            { label: "Study in Japan — rules for part-time jobs", url: "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/" },
            { label: "University of Tokyo — part-time jobs and visa rules", url: "https://www.u-tokyo.ac.jp/adm/inbound/en/life-visa-pj.html" }
        ]
    },
    mynumber: {
        emoji: "🔢",
        title: "My Number: как получить и зачем он нужен",
        lead: "My Number — это индивидуальный номер жителя Японии. Он нужен для налогов, соцстрахования, работы, банка, некоторых госуслуг и дальнейших процедур.",
        warningTitle: "Сначала адрес",
        warningText: "My Number появляется после регистрации адреса в мэрии. Сначала 転入届, потом уведомление My Number приходит по почте на зарегистрированный адрес.",
        steps: [
            "Зарегистрировать адрес в мэрии.",
            "Дождаться 個人番号通知書 / уведомления с My Number по почте.",
            "Подать заявку на My Number Card: через QR-код, онлайн, по почте или через фотобудку, если доступно.",
            "Получить уведомление о готовности карты.",
            "Забрать карту в мэрии, установив PIN-коды.",
            "При желании зарегистрировать карту как マイナ保険証 для медицинской страховки."
        ],
        cards: [
            {
                title: "Для чего нужен My Number",
                text: "Номер часто нужен в ситуациях, где государство или компания должны связать твои налоги, страховку и личные данные.",
                bullets: [
                    "При устройстве на работу.",
                    "Для налоговых и социальных документов.",
                    "Для банка и денежных переводов.",
                    "Для онлайн-заявок через マイナポータル.",
                    "Для использования карты как медицинской страховки."
                ]
            },
            {
                title: "My Number Card и срок действия",
                text: "У иностранцев срок действия карты связан со сроком пребывания. Если продлил визу/статус, не забудь продлить My Number Card в мэрии до окончания срока.",
                bullets: [
                    "Продление 在留カード не всегда автоматически продлевает My Number Card.",
                    "Проверь срок действия на карте.",
                    "Перед окончанием срока сходи в мэрию.",
                    "Не выбрасывай письма от мэрии — там могут быть важные уведомления."
                ]
            }
        ],
        links: [
            { label: "Official My Number Card website", url: "https://www.kojinbango-card.go.jp/en/" },
            { label: "Tokyo TIPS — My Number explanation", url: "https://tabunka.tokyo-tsunagari.or.jp/useful/guide_eng/proce/05.html" }
        ]
    },
    pension: {
        emoji: "📄",
        title: "Пенсия: как не платить студенту, если доход низкий",
        lead: "В Японии жители от 20 до 59 лет, включая иностранцев, должны быть в системе National Pension. Но студент может подать на 学生納付特例 — это не полный отказ, а отсрочка платежей на время учёбы.",
        warningTitle: "Важно",
        warningText: "Не просто игнорируй письма по пенсии. Если тебе 20+, лучше сразу оформить 学生納付特例 или другую льготу. Иначе могут копиться неоплаченные счета.",
        steps: [
            "После регистрации адреса в мэрии подойти к окну 国民年金.",
            "Сказать: 学生なので、学生納付特例を申請したいです。",
            "Подготовить 在留カード, My Number/уведомление, студенческий билет или 在学証明書.",
            "Подать заявление на учебный год.",
            "Каждый год подавать заново, если продолжаешь учиться.",
            "Сохранять решение о принятии заявления."
        ],
        cards: [
            {
                title: "学生納付特例 — что это",
                text: "Это система, при которой студент с невысоким доходом может отложить оплату пенсионных взносов. Период засчитывается как период участия для права на пенсию, но не увеличивает будущую сумму пенсии, если потом не доплатить.",
                bullets: [
                    "Это не автоматическая льгота — нужно подать заявление.",
                    "Семейный доход обычно не важен, смотрят в основном доход самого заявителя.",
                    "Если позже захочешь, можно доплатить за прошлые периоды в течение установленного срока.",
                    "Если не подавать и не платить, это будет считаться неоплатой."
                ]
            },
            {
                title: "Лимит дохода для студента",
                text: "Официальная формула для 学生納付特例: доход за предыдущий год должен быть не выше 1,280,000 йен + 380,000 йен × количество иждивенцев + социальные страховые вычеты и др.",
                bullets: [
                    "Для одинокого студента без иждивенцев ориентир — 所得 до 1,280,000 йен.",
                    "Зарплата и 所得 — не одно и то же: из зарплаты вычитаются специальные вычеты.",
                    "Если работаешь много, перед подачей лучше уточнить в мэрии, проходишь ли по лимиту.",
                    "Если превысить лимит, льготу могут не дать, и придётся платить пенсионные взносы."
                ]
            },
            {
                title: "Малоимущий статус и снижения",
                text: "В Японии нет одного простого слова “малоимущий” для всех платежей. Для страховки, пенсии, налогов и учебных льгот критерии разные. Но почти везде важен доход за предыдущий год.",
                bullets: [
                    "Для 国民健康保険 снижение зависит от города и дохода домохозяйства.",
                    "Для пенсии у студентов есть отдельная система 学生納付特例.",
                    "Для налогов и муниципальных льгот может быть важен годовой доход и статус на 1 января.",
                    "Если доход вырос, в следующем году могут вырасти страховка, налоги и исчезнуть часть льгот."
                ]
            }
        ],
        links: [
            { label: "Japan Pension Service — exemption and student special payment", url: "https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_exemption.html" },
            { label: "Japan Pension Service — student special payment system", url: "https://www.nenkin.go.jp/service/kokunen/menjo/20150514.html" }
        ]
    },
    parttime: {
        emoji: "💼",
        title: "Подработка: где искать, сколько можно работать и доходы",
        lead: "Подработка помогает закрывать часть расходов, но для студента главный статус — учёба. Работа не должна мешать школе и не должна нарушать лимиты иммиграции.",
        warningTitle: "Лимит часов",
        warningText: "Обычно студент с разрешением может работать до 28 часов в неделю. Во время долгих школьных каникул — до 8 часов в день, но важно следить и за правилами школы, и за общим рабочим временем.",
        steps: [
            "Получить 資格外活動許可.",
            "Подготовить японское резюме 履歴書.",
            "Искать работу через школу, знакомых, TownWork, Baitoru, Indeed, YOLO Japan, GaijinPot Jobs, Hello Work.",
            "На собеседовании сразу сказать, что ты 留学生 и можешь работать только в пределах разрешённых часов.",
            "Вести таблицу часов по неделям, особенно если работаешь в двух местах.",
            "Сохранять payslip / 給与明細 и следить за годовым доходом."
        ],
        cards: [
            {
                title: "Где иностранцу проще начать",
                text: "Самые реальные варианты для студента: кафе, рестораны, отели, конбини, склад, уборка, кухня, ресепшен с японским, помощь иностранцам, языковая практика, IT-помощь на начальном уровне.",
                bullets: [
                    "Если японский слабый — кухня, отельная уборка, склад, back-office.",
                    "Если японский N3–N2 — зал, ресепшен, конбини, продажи, гостиничный сервис.",
                    "Если есть английский/русский — туризм, переводы, сопровождение, контент, поддержка иностранцев.",
                    "Через знакомых и школу часто найти легче, чем через сайты."
                ]
            },
            {
                title: "Доход: как считать безопасно",
                text: "Смотри не только на месяц, но и на год. Доход за год влияет на налоги, страховку, пенсионные льготы и иногда на учебные/муниципальные льготы.",
                bullets: [
                    "¥1,100 × 20 часов × 4 недели ≈ ¥88,000 в месяц.",
                    "¥1,200 × 28 часов × 4 недели ≈ ¥134,400 в месяц.",
                    "Если весь год работать близко к максимуму, годовой доход может стать заметным для страховки и налогов.",
                    "Для сохранения низких платежей лучше заранее считать доход с января по декабрь."
                ]
            },
            {
                title: "Что будет, если превысить доход или часы",
                text: "Превышение часов — это иммиграционный риск. Превышение дохода — финансовый риск: могут увеличиться страховка, налоги, а пенсионную льготу могут не одобрить.",
                bullets: [
                    "За превышение часов могут быть проблемы с продлением статуса.",
                    "Если доход вырос, в следующем году 国民健康保険 может стать дороже.",
                    "Если доход выше лимита 学生納付特例, пенсию могут попросить платить.",
                    "Если работаешь в нескольких местах, часы складываются."
                ]
            }
        ],
        links: [
            { label: "Study in Japan — part-time jobs", url: "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/" },
            { label: "TownWork", url: "https://townwork.net/" },
            { label: "Baitoru", url: "https://www.baitoru.com/" },
            { label: "YOLO Japan", url: "https://www.yolo-japan.com/en/recruit/job" }
        ]
    },
    housing: {
        emoji: "🏠",
        title: "Как найти квартиру студенту",
        lead: "В Японии квартира — это не только rent. Самые неприятные сюрпризы: гарантор, 礼金, 敷金, агентская комиссия, страховка, мебель, интернет, тонкие стены и правила мусора.",
        warningTitle: "Сколько денег готовить",
        warningText: "Часто стартовые расходы на квартиру могут быть примерно 4–6 месячных аренд: первый месяц, депозит, key money, комиссия агенту, гаранторская компания, страховка, уборка и замена ключей.",
        steps: [
            "Сначала спросить школу: есть ли dormitory, партнёрские агенты или поддержка иностранцев.",
            "Выбрать район по линии метро/поезда и времени до школы/работы.",
            "Сравнить не только rent, но и 管理費, 共益費, initial cost, renewal fee.",
            "Проверить, принимает ли хозяин иностранцев и студентов.",
            "Уточнить, нужен ли guarantor или можно через 保証会社.",
            "Проверить мебель: в Японии часто квартира пустая, без холодильника, стиралки, штор и света.",
            "Перед подписанием сфотографировать все повреждения в комнате."
        ],
        cards: [
            {
                title: "Сайты для поиска",
                text: "Для японского рынка самые сильные варианты — SUUMO, HOME'S, at home. Для иностранцев удобнее GaijinPot Apartments, Real Estate Japan, GTN, Best-Estate, Village House. В Киото также полезно смотреть Study Kyoto и спрашивать школу.",
                bullets: [
                    "SUUMO / HOME'S — много вариантов, но нужен японский и агент.",
                    "GaijinPot / Real Estate Japan — удобнее иностранцу, но вариантов может быть меньше или дороже.",
                    "GTN / Best-Estate — чаще понимают проблемы иностранцев: гарантор, документы, язык.",
                    "Village House / UR — иногда ниже стартовые расходы, но не всегда подходит по локации."
                ]
            },
            {
                title: "Подводные камни",
                text: "Не выбирай только по красивой цене rent. Иногда дешёвая квартира становится дорогой из-за транспорта, старого здания, плохой шумоизоляции, насекомых, отсутствия мебели и больших начальных платежей.",
                bullets: [
                    "礼金 — невозвратные деньги хозяину.",
                    "敷金 — депозит, но из него могут вычесть уборку и ремонт.",
                    "更新料 — плата за продление договора, часто через 2 года.",
                    "保証会社 — гаранторская компания, обычно платная.",
                    "Тонкие стены — частая проблема, особенно в дешёвых апартаментах."
                ]
            },
            {
                title: "Что спросить перед договором",
                text: "Перед подписью лучше задать неприятные вопросы сразу, чем потом платить штрафы или жить в неудобном месте.",
                bullets: [
                    "Можно ли иностранцу и студенту снять эту квартиру?",
                    "Какая полная сумма initial cost до въезда?",
                    "Есть ли мебель, холодильник, стиралка, кондиционер, светильники?",
                    "Сколько стоит интернет и можно ли его подключить?",
                    "Какие правила выезда и сколько стоит досрочное расторжение?",
                    "Есть ли запрет на шум, гостей, музыкальные инструменты, велосипеды?"
                ]
            }
        ],
        links: [
            { label: "SUUMO — rental information for foreigners", url: "https://suumo.jp/tokushu/foreigner/english/" },
            { label: "Study Kyoto — renting apartment in Kyoto", url: "https://www.studykyoto.jp/en/magazine/2021/01/13/rent-an-apartment/" },
            { label: "GaijinPot Apartments", url: "https://apartments.gaijinpot.com/en/" },
            { label: "Best-Estate — initial fees", url: "https://www.best-estate.jp/en/manuals/1/" }
        ]
    },
    useful: {
        emoji: "🧰",
        title: "Полезные вещи на первое время",
        lead: "Это не обязательный список, а практичные вещи, которые реально облегчают жизнь студенту в Японии, особенно если квартира маленькая, зимой холодно, а готовить приходится дома.",
        warningTitle: "Совет",
        warningText: "Не покупай всё сразу. Сначала заселись и посмотри, что уже есть в квартире. В Японии часть квартир бывает с мебелью и техникой, а часть — вообще пустая.",
        steps: [
            "Проверить, есть ли в квартире холодильник, стиралка, кондиционер, плита, светильники и шторы.",
            "Купить базу для сна: футон/матрас, подушка, одеяло, простыня.",
            "Купить кухонный минимум: кастрюля, сковорода, нож, доска, рисоварка или мультиварка, контейнеры.",
            "Для зимы подготовить электрическое одеяло / покрывало с подогревом.",
            "Для влажности купить осушитель или влагопоглотители, особенно в Kyoto/Osaka.",
            "Настроить мусор: пакеты нужного города, расписание вывоза, сортировка."
        ],
        cards: [
            {
                title: "Первые покупки для квартиры",
                text: "Самый базовый набор: спать, стирать, готовить, сушить вещи, заряжать технику и не замёрзнуть.",
                bullets: [
                    "Футон или матрас, подушка, одеяло, простыня.",
                    "Шторы: во многих квартирах их нет.",
                    "Удлинитель, переходники, зарядки, маленькая настольная лампа.",
                    "Сушилка для белья, вешалки, корзина для белья.",
                    "Мусорные пакеты своего города и коробка/папка для документов."
                ]
            },
            {
                title: "Для кухни и экономии",
                text: "Если хочешь экономить, кухня важнее, чем кажется. Даже маленькая кухня может работать, если купить компактные вещи.",
                bullets: [
                    "Рисоварка — база для студента в Японии.",
                    "Контейнеры для meal prep и заморозки.",
                    "Сковорода, кастрюля, нож, доска, мерный стакан.",
                    "Электрочайник и термос/бутылка для воды.",
                    "Аэрогриль или маленькая мультиварка — если кухня совсем неудобная и есть место."
                ]
            },
            {
                title: "Для зимы и влажности",
                text: "Во многих японских квартирах зимой холодно, а летом влажно. Это особенно чувствуется в старых домах и квартирах с плохой изоляцией.",
                bullets: [
                    "Электрическое покрывало с подогревом — одна из самых полезных зимних покупок.",
                    "Тёплый коврик или тапочки для пола.",
                    "Влагопоглотители для шкафа и комнаты.",
                    "Проветривание и защита от плесени.",
                    "Компактный обогреватель — только если безопасно и разрешено в квартире."
                ]
            },
            {
                title: "Где покупать дешевле",
                text: "Для старта не обязательно покупать всё новое и дорогое. В Японии много вариантов б/у и бюджетных магазинов.",
                bullets: [
                    "Nitori — мебель, постель, шторы, кухня.",
                    "Don Quijote — бытовые мелочи, техника, еда, средства для дома.",
                    "Daiso / Seria / Can Do — мелочи по 100 йен.",
                    "Second Street / Hard-Off / Book-Off Plus — б/у техника и вещи.",
                    "Mercari — выгодно, но надо внимательно смотреть состояние и доставку."
                ]
            }
        ],
        links: [
            { label: "Nitori", url: "https://www.nitori-net.jp/" },
            { label: "Don Quijote", url: "https://www.donki.com/" },
            { label: "Mercari", url: "https://jp.mercari.com/" },
            { label: "Second Street", url: "https://www.2ndstreet.jp/" }
        ]
    }
},
    en: {
    "arrival": {
        "emoji": "🧭",
        "title": "First steps after arrival",
        "lead": "The main order is simple: register your address and basic documents first, then handle work, bank, phone, and housing. After you have a place to live, you should register your address within 14 days.",
        "warningTitle": "Quick order of actions",
        "warningText": "At the airport, check your Residence Card and apply for Permission to Engage in Activity Other Than That Permitted if you plan to work. If you did not do it at the airport, do not start a part-time job until you receive permission from immigration.",
        "steps": [
            "Receive your Residence Card at the airport if it is issued at your port of entry.",
            "Keep your school documents and the address of your temporary or permanent housing.",
            "Within 14 days after moving in, go to the city/ward office and submit a moving-in notification.",
            "Apply for National Health Insurance and ask about reduced premiums for students with low income.",
            "If you are 20 or older, complete National Pension procedures and apply for the student special payment system if eligible.",
            "Wait for the My Number notification, then apply for the My Number Card.",
            "Open a bank account, set up phone/SIM, IC card, utilities, and insurance payments.",
            "Start looking for a part-time job only after receiving work permission."
        ],
        "cards": [
            {
                "title": "What to bring to city hall",
                "text": "Usually you need your passport, Residence Card, address, school documents, and a pen. Bring everything you have: rental contract, student ID, copies of COE/visa documents, and a phone translator.",
                "bullets": [
                    "Passport and Residence Card are essential.",
                    "Write your address exactly: postal code, building, room number.",
                    "After address registration you can use services such as health insurance, pension, My Number, and resident certificates.",
                    "Ask how to pay National Health Insurance: convenience store, bank, or automatic withdrawal."
                ]
            },
            {
                "title": "Main beginner mistake",
                "text": "Do not begin working before you have permission. Even if an employer says it is fine, the responsibility is yours as the holder of student status.",
                "bullets": [
                    "Without work permission, a student cannot work.",
                    "Do not exceed the allowed working hours.",
                    "Do not work in prohibited adult entertainment related businesses.",
                    "Violations can affect visa renewal."
                ]
            }
        ],
        "links": [
            {
                "label": "Immigration Services Agency — municipal procedures",
                "url": "https://www.moj.go.jp/isa/content/001453455.pdf"
            },
            {
                "label": "Study in Japan — part-time work",
                "url": "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"
            }
        ]
    },
    "cityhall": {
        "emoji": "🏢",
        "title": "City hall, address registration, and insurance",
        "lead": "The city or ward office is one of the first places to visit after moving in. There you register your address, join health insurance, handle pension procedures, and begin the My Number process.",
        "warningTitle": "Deadline",
        "warningText": "After you get an address in Japan, submit the moving-in notification within 14 days. Without address registration, bank, phone, insurance, My Number, and other procedures become harder.",
        "steps": [
            "Submit a moving-in notification at the city/ward office.",
            "Have your address printed on your Residence Card.",
            "Apply for National Health Insurance.",
            "Ask if you need to submit an income declaration so your premium is calculated as low income.",
            "Confirm when bills will arrive, where to pay, and whether automatic withdrawal is possible.",
            "Request a resident certificate if needed for bank, phone, school, or housing."
        ],
        "cards": [
            {
                "title": "What National Health Insurance is",
                "text": "It is public health insurance for residents of Japan, including foreign residents staying longer than three months. It prevents you from paying the full medical cost.",
                "bullets": [
                    "In many normal cases, insurance covers 70%, and you pay 30%.",
                    "It usually covers clinics, hospitals, some dental care, and insured medicine.",
                    "Cosmetic treatment, some certificates, private rooms, and special procedures may not be covered.",
                    "If your income is low, ask about premium reductions."
                ]
            },
            {
                "title": "When you receive insurance",
                "text": "You usually apply after address registration. Depending on the city and current system, you may use My Number Card as insurance, an eligibility confirmation document, or another proof.",
                "bullets": [
                    "Physical health insurance cards have been shifting toward My Number Card / eligibility confirmation systems.",
                    "If you do not have My Number Card yet, ask what to show at a hospital.",
                    "Before visiting a hospital, confirm that your insurance enrollment is active.",
                    "Insurance bills usually arrive later by mail."
                ]
            },
            {
                "title": "Reduced payments for students",
                "text": "National Health Insurance premiums depend on past income and local rules. Many students have low income in Japan at first, so it is important to submit income information correctly.",
                "bullets": [
                    "Say: I am an international student and have little income. Can I receive a reduction?",
                    "Even if your income was zero, you may need to submit an income declaration.",
                    "In Kyoto, some private international students may have separate subsidies, but conditions must be checked every year.",
                    "If you work a lot, your insurance premium may increase next year."
                ]
            }
        ],
        "links": [
            {
                "label": "Study in Japan — National Health Insurance",
                "url": "https://www.studyinjapan.go.jp/en/life/insurance/"
            },
            {
                "label": "Digital Agency — My Number as health insurance card",
                "url": "https://www.digital.go.jp/en/policies/mynumber/insurance-card"
            },
            {
                "label": "Kyoto University — city/ward office procedures",
                "url": "https://kuiso.oc.kyoto-u.ac.jp/en/life/resident/"
            }
        ]
    },
    "workpermit": {
        "emoji": "🪪",
        "title": "Part-time work permission: 資格外活動許可",
        "lead": "Student status allows you to study, but it does not automatically allow you to work. For part-time work, you need Permission to Engage in Activity Other Than That Permitted.",
        "warningTitle": "Where to apply",
        "warningText": "The easiest option is to apply at the airport when you receive your Residence Card. If you forgot, apply at the regional immigration bureau before starting work.",
        "steps": [
            "When entering Japan with student status, ask about work permission at the airport.",
            "If you did not apply at the airport, find the nearest immigration bureau.",
            "Prepare your passport, Residence Card, and application form.",
            "Receive the stamp/mark of permission.",
            "Show your employer that you have permission.",
            "Track your hours: during school periods, usually up to 28 hours per week."
        ],
        "cards": [
            {
                "title": "If you did it at the airport",
                "text": "This is the most convenient option. You can begin looking for part-time work after basic procedures, but first check that the permission is actually recorded.",
                "bullets": [
                    "Check the back side of your Residence Card.",
                    "Take a photo of the permission for yourself.",
                    "Tell your employer you are a student and have work permission.",
                    "Do not work if you are not sure the permission is valid."
                ]
            },
            {
                "title": "If you forgot at the airport",
                "text": "It is not the end of the world, but you cannot work until you receive the permission. Go to immigration and apply there.",
                "bullets": [
                    "Do not take shifts while waiting.",
                    "Check the immigration office hours and required documents.",
                    "Processing may take time, so apply early.",
                    "After approval, keep tracking your hours."
                ]
            },
            {
                "title": "What is prohibited",
                "text": "You cannot work in adult entertainment businesses or related places. Cafes, restaurants, convenience stores, hotels, or warehouses are usually acceptable, but check the specific workplace.",
                "bullets": [
                    "Avoid hostess/host clubs, cabaret, and sex-related businesses.",
                    "Be careful with night bars, snack bars, pachinko, game centers, and businesses regulated under the entertainment business law.",
                    "An ordinary restaurant/bar without adult entertainment is usually different, but ask if unsure.",
                    "When in doubt, ask your school or immigration."
                ]
            }
        ],
        "links": [
            {
                "label": "Study in Japan — rules for part-time jobs",
                "url": "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"
            },
            {
                "label": "University of Tokyo — part-time jobs and visa rules",
                "url": "https://www.u-tokyo.ac.jp/adm/inbound/en/life-visa-pj.html"
            }
        ]
    },
    "mynumber": {
        "emoji": "🔢",
        "title": "My Number and My Number Card",
        "lead": "My Number is your personal identification number in Japan for tax, social security, and administrative procedures. The number is assigned automatically after address registration; the plastic My Number Card requires a separate application.",
        "warningTitle": "Number and card are different",
        "warningText": "The number itself comes by notification after address registration. The card is optional but very useful for online procedures, identity confirmation, certificates, and health insurance card use.",
        "steps": [
            "Register your address at city hall.",
            "Wait for the My Number notification letter by mail.",
            "Keep the number private and do not post photos of it online.",
            "Apply for My Number Card using the QR code, online, by mail, or at the counter.",
            "Receive a notification to pick up the card.",
            "Go to city hall, set PIN codes, and receive the card."
        ],
        "cards": [
            {
                "title": "Why you need it",
                "text": "It is used for taxes, social security, pension, health insurance, some bank procedures, and identity checks.",
                "bullets": [
                    "Employers may ask for it for tax documents.",
                    "City hall and pension procedures often use it.",
                    "My Number Card can be used as a health insurance card if registered.",
                    "It can help with certificate issuance and online procedures."
                ]
            },
            {
                "title": "How to apply for the card",
                "text": "Use the application information from the notification letter. The easiest way is often via smartphone using the QR code.",
                "bullets": [
                    "Prepare a suitable face photo.",
                    "Apply online using the QR code or application ID.",
                    "Wait for the pickup notice.",
                    "Bring your Residence Card and required documents when collecting it."
                ]
            },
            {
                "title": "Important caution",
                "text": "Do not treat My Number like an ordinary member ID. It is sensitive personal information.",
                "bullets": [
                    "Do not send it casually in chats.",
                    "Show it only when there is a legitimate reason.",
                    "Keep documents with the number in a safe place.",
                    "If you lose the card, contact the relevant office quickly."
                ]
            }
        ],
        "links": [
            {
                "label": "My Number Card application",
                "url": "https://www.kojinbango-card.go.jp/en-kofushinse/"
            },
            {
                "label": "Digital Agency — My Number",
                "url": "https://www.digital.go.jp/en/policies/mynumber/"
            }
        ]
    },
    "pension": {
        "emoji": "🧾",
        "title": "Pension and student payment special system",
        "lead": "In Japan, residents aged 20 or older are generally enrolled in National Pension. Students can apply for the student special payment system so payments are postponed if they meet the conditions.",
        "warningTitle": "Do not ignore pension letters",
        "warningText": "If you simply ignore bills, unpaid records may remain. It is better to apply for exemption/postponement properly and keep copies or screenshots of your application.",
        "steps": [
            "At age 20 or after moving in, complete National Pension procedures.",
            "Tell city hall you are a student and want to apply for the student special payment system.",
            "Prepare student ID or certificate of enrollment, Residence Card, and My Number if needed.",
            "Submit the application every applicable academic year.",
            "Keep the approval notice.",
            "If income increases, check whether you are still eligible."
        ],
        "cards": [
            {
                "title": "What the student special payment system does",
                "text": "It does not erase the pension system. It postpones payment for eligible students so they do not have to pay monthly pension while studying.",
                "bullets": [
                    "You must apply; it is not automatic.",
                    "Approval depends on student status and income conditions.",
                    "You may need to apply again each year.",
                    "Keep approval documents for future visa and administrative procedures."
                ]
            },
            {
                "title": "Low-income status and income limit",
                "text": "For the student special payment system, the official previous-year income threshold is based on a formula, including 1,280,000 yen plus deductions for dependents and social insurance deductions.",
                "bullets": [
                    "If your income is low, you are more likely to qualify.",
                    "If you earn too much, you may lose eligibility and need to pay.",
                    "Income can also affect health insurance premiums and taxes the following year.",
                    "Check your payslips and yearly income instead of only monthly salary."
                ]
            },
            {
                "title": "If you exceed the limit",
                "text": "If your income exceeds the relevant threshold, you may not receive the reduction/postponement. Bills may become higher the following year, and you may need to pay pension normally.",
                "bullets": [
                    "Track yearly income, not only weekly hours.",
                    "Ask city hall/pension office before crossing major thresholds.",
                    "Do not hide income from part-time jobs.",
                    "For complicated cases, ask the pension office directly."
                ]
            }
        ],
        "links": [
            {
                "label": "Japan Pension Service — exemption and student special payment",
                "url": "https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_exemption.html"
            },
            {
                "label": "Japan Pension Service — student special payment system",
                "url": "https://www.nenkin.go.jp/service/kokunen/menjo/20150514.html"
            }
        ]
    },
    "parttime": {
        "emoji": "💼",
        "title": "Part-time jobs, hours, and income",
        "lead": "Part-time work can help with living costs and Japanese practice, but students must follow visa rules. Your main status is study, not work.",
        "warningTitle": "Main rule",
        "warningText": "With work permission, students are usually allowed to work up to 28 hours per week during school periods. During long school holidays, the limit is often up to 8 hours per day, but check your school and immigration rules.",
        "steps": [
            "Get work permission before applying seriously or starting shifts.",
            "Prepare a simple Japanese resume and copy of Residence Card/work permission.",
            "Search on TownWork, Baitoru, Indeed, school boards, and store posters.",
            "Check hourly wage, shift times, transport, and whether Japanese level is enough.",
            "Track all jobs together so total hours do not exceed the limit.",
            "Keep payslips and monitor yearly income."
        ],
        "cards": [
            {
                "title": "Common student jobs",
                "text": "Typical jobs include convenience stores, restaurants, cafes, hotels, kitchens, warehouses, cleaning, delivery support, and sometimes school-related work.",
                "bullets": [
                    "Restaurants/kitchens are often easier to start with limited Japanese.",
                    "Hotels and service jobs give strong Japanese practice but can be stressful.",
                    "Convenience stores require Japanese and many procedures.",
                    "Warehouse/cleaning can be simpler but less useful for language."
                ]
            },
            {
                "title": "Jobs to avoid",
                "text": "Avoid any work that may be considered adult entertainment or related business. Also avoid employers who ask you to exceed the legal hour limit.",
                "bullets": [
                    "Host/hostess clubs, cabaret, sex-related businesses are not allowed.",
                    "Be careful with night entertainment areas and vague job ads.",
                    "If a job says cash only and no contract, be careful.",
                    "Ask your school if you are unsure."
                ]
            },
            {
                "title": "Income and status",
                "text": "Even if your hourly limit is legal, high annual income can affect health insurance, tax, pension reductions, dependent status, and next-year payments.",
                "bullets": [
                    "Track annual income from January to December.",
                    "If you want to keep low-income reductions, do not think only about monthly cash.",
                    "Ask city hall about the exact local thresholds.",
                    "Keep proof of wages and tax documents."
                ]
            }
        ],
        "links": [
            {
                "label": "TownWork",
                "url": "https://townwork.net/"
            },
            {
                "label": "Baitoru",
                "url": "https://www.baitoru.com/"
            },
            {
                "label": "Indeed Japan",
                "url": "https://jp.indeed.com/"
            },
            {
                "label": "Study in Japan — part-time jobs",
                "url": "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"
            }
        ]
    },
    "housing": {
        "emoji": "🏠",
        "title": "Finding and renting an apartment",
        "lead": "Renting in Japan can be confusing because the monthly rent is only part of the cost. You also need to check initial fees, guarantor company, furniture, contract terms, and neighborhood rules.",
        "warningTitle": "Do not judge only by rent",
        "warningText": "A cheap apartment can become expensive because of transport, key money, deposit, guarantor fee, renewal fee, furniture costs, or bad sound insulation.",
        "steps": [
            "Decide your budget including rent, utilities, internet, transport, and initial fees.",
            "Choose areas based on commute to school/work, not only city name.",
            "Search on SUUMO, HOME'S, at home, GaijinPot Apartments, Real Estate Japan, GTN, Best-Estate, Village House, or through school support.",
            "Ask whether foreigners and students are accepted.",
            "Request the full initial cost before signing.",
            "Check if the room has fridge, washing machine, lighting, curtains, air conditioner, and internet.",
            "Photograph all damage before moving in."
        ],
        "cards": [
            {
                "title": "Recommended sites",
                "text": "For the Japanese market, SUUMO, HOME'S, and at home have many listings. For foreigners, GaijinPot Apartments, Real Estate Japan, GTN, Best-Estate, and Village House can be easier. In Kyoto, also check Study Kyoto and ask your school.",
                "bullets": [
                    "SUUMO/HOME'S: many options, but Japanese and an agent are usually needed.",
                    "GaijinPot/Real Estate Japan: easier for foreigners, but choices may be fewer or more expensive.",
                    "GTN/Best-Estate: often understand foreign resident issues such as guarantor and language.",
                    "Village House/UR: sometimes lower initial costs, but locations vary."
                ]
            },
            {
                "title": "Hidden traps",
                "text": "Do not choose only by the attractive rent. Consider transport, building age, sound insulation, insects, no furniture, and high initial payments.",
                "bullets": [
                    "Key money is a non-refundable payment to the landlord.",
                    "Deposit may be used for cleaning or repairs.",
                    "Renewal fee is often paid after two years.",
                    "Guarantor company is usually required and paid.",
                    "Thin walls are common in cheap apartments."
                ]
            },
            {
                "title": "Questions before signing",
                "text": "It is better to ask uncomfortable questions before signing than to pay penalties later.",
                "bullets": [
                    "Can a foreign student rent this apartment?",
                    "What is the total initial cost before moving in?",
                    "Are fridge, washing machine, air conditioner, lights, and curtains included?",
                    "How much is internet and can it be installed?",
                    "What are the rules for early cancellation?",
                    "Are there rules about noise, guests, instruments, or bicycles?"
                ]
            }
        ],
        "links": [
            {
                "label": "SUUMO — rental information for foreigners",
                "url": "https://suumo.jp/tokushu/foreigner/english/"
            },
            {
                "label": "Study Kyoto — renting apartment in Kyoto",
                "url": "https://www.studykyoto.jp/en/magazine/2021/01/13/rent-an-apartment/"
            },
            {
                "label": "GaijinPot Apartments",
                "url": "https://apartments.gaijinpot.com/en/"
            },
            {
                "label": "Best-Estate — initial fees",
                "url": "https://www.best-estate.jp/en/manuals/1/"
            }
        ]
    },
    "useful": {
        "emoji": "🧰",
        "title": "Useful things for the first months",
        "lead": "This is not a mandatory shopping list. It is a practical list of things that make student life easier, especially if your room is small, winter is cold, and you cook at home.",
        "warningTitle": "Advice",
        "warningText": "Do not buy everything immediately. Move in first and check what the apartment already has. Some Japanese apartments are furnished, but many are completely empty.",
        "steps": [
            "Check whether the apartment has a fridge, washing machine, air conditioner, stove, lights, and curtains.",
            "Buy the sleeping basics: futon/mattress, pillow, blanket, sheets.",
            "Buy kitchen basics: pot, pan, knife, cutting board, rice cooker or multicooker, containers.",
            "For winter, prepare an electric blanket or heated cover.",
            "For humidity, buy dehumidifying packs or a dehumidifier, especially in Kyoto/Osaka.",
            "Set up trash rules: local bags, pickup schedule, sorting."
        ],
        "cards": [
            {
                "title": "First apartment purchases",
                "text": "The basic goal is to sleep, wash, cook, dry clothes, charge devices, and stay warm.",
                "bullets": [
                    "Futon or mattress, pillow, blanket, sheets.",
                    "Curtains: many apartments do not include them.",
                    "Power strip, adapters, chargers, small desk lamp.",
                    "Laundry rack, hangers, laundry basket.",
                    "Local trash bags and a folder for documents."
                ]
            },
            {
                "title": "Kitchen and saving money",
                "text": "If you want to save money, the kitchen matters. Even a small kitchen works if you buy compact tools.",
                "bullets": [
                    "Rice cooker is a student basic in Japan.",
                    "Containers for meal prep and freezing.",
                    "Pan, pot, knife, cutting board, measuring cup.",
                    "Electric kettle and a bottle/thermos.",
                    "Air fryer or small multicooker if the kitchen is inconvenient and you have space."
                ]
            },
            {
                "title": "Winter and humidity",
                "text": "Many Japanese apartments are cold in winter and humid in summer. This is especially noticeable in older buildings.",
                "bullets": [
                    "Electric heated blanket is one of the most useful winter purchases.",
                    "Warm floor mat or slippers.",
                    "Dehumidifying packs for closet and room.",
                    "Ventilation and mold prevention.",
                    "Small heater only if safe and allowed in your apartment."
                ]
            },
            {
                "title": "Where to buy cheaply",
                "text": "You do not need to buy everything new and expensive. Japan has many budget and second-hand options.",
                "bullets": [
                    "Nitori: furniture, bedding, curtains, kitchen goods.",
                    "Don Quijote: daily goods, small appliances, food, home items.",
                    "Daiso/Seria/Can Do: small 100-yen items.",
                    "Second Street/Hard-Off/Book-Off Plus: used appliances and goods.",
                    "Mercari: can be cheap, but check condition and delivery carefully."
                ]
            }
        ],
        "links": [
            {
                "label": "Nitori",
                "url": "https://www.nitori-net.jp/"
            },
            {
                "label": "Don Quijote",
                "url": "https://www.donki.com/"
            },
            {
                "label": "Mercari",
                "url": "https://jp.mercari.com/"
            },
            {
                "label": "Second Street",
                "url": "https://www.2ndstreet.jp/"
            }
        ]
    }
},
    jp: {
    "arrival": {
        "emoji": "🧭",
        "title": "来日後の最初の手続き",
        "lead": "基本の流れは、まず住所登録と必要な手続きを済ませ、その後にアルバイト、銀行、携帯、住まいを整えることです。住む場所が決まったら、原則として14日以内に住所登録をします。",
        "warningTitle": "最初の流れ",
        "warningText": "空港では在留カードを確認し、アルバイトをする予定がある場合は資格外活動許可を申請します。空港で忘れた場合は、許可をもらうまでアルバイトを始めてはいけません。",
        "steps": [
            "到着空港で在留カードが発行される場合は受け取る。",
            "学校の書類と、仮住まい・住まいの住所を保管する。",
            "入居後14日以内に市役所・区役所で転入届を出す。",
            "国民健康保険に加入し、学生・低所得者向けの保険料軽減について確認する。",
            "20歳以上の場合は国民年金の手続きをし、対象なら学生納付特例を申請する。",
            "マイナンバー通知を待ち、必要に応じてマイナンバーカードを申請する。",
            "銀行口座、携帯/SIM、交通IC、公共料金、保険料の支払い方法を整える。",
            "資格外活動許可を取ってからアルバイトを探す。"
        ],
        "cards": [
            {
                "title": "市役所に持って行くもの",
                "text": "基本的にはパスポート、在留カード、住所、学校の書類、筆記用具が必要です。賃貸契約書、学生証、COEやビザ関係のコピー、翻訳アプリもあると安心です。",
                "bullets": [
                    "パスポートと在留カードは必須です。",
                    "住所は郵便番号、建物名、部屋番号まで正確に書きます。",
                    "住所登録後、保険、年金、マイナンバー、住民票などの手続きが進めやすくなります。",
                    "国民健康保険の支払い方法も確認しましょう。コンビニ、銀行、自動引き落としなどがあります。"
                ]
            },
            {
                "title": "初心者がやりがちなミス",
                "text": "許可がないまま働かないことです。雇用主に大丈夫と言われても、学生の在留資格を守る責任は自分にあります。",
                "bullets": [
                    "資格外活動許可がない学生は働けません。",
                    "許可があっても時間制限を超えてはいけません。",
                    "風俗営業・性風俗関連の仕事は禁止です。",
                    "違反するとビザ更新に影響する可能性があります。"
                ]
            }
        ],
        "links": [
            {
                "label": "出入国在留管理庁 — 市区町村での手続き",
                "url": "https://www.moj.go.jp/isa/content/001453455.pdf"
            },
            {
                "label": "Study in Japan — アルバイト",
                "url": "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"
            }
        ]
    },
    "cityhall": {
        "emoji": "🏢",
        "title": "市役所、住所登録、健康保険",
        "lead": "市役所・区役所は、入居後に最初に行く大事な場所です。住所登録、国民健康保険、年金、マイナンバー関係の手続きをします。",
        "warningTitle": "期限",
        "warningText": "日本で住所が決まったら、14日以内に転入届を出します。住所登録がないと、保険、銀行、携帯、マイナンバーなどの手続きが進みにくくなります。",
        "steps": [
            "転入届を出す。",
            "在留カードに住所を記載してもらう。",
            "国民健康保険に加入する。",
            "所得申告が必要か確認し、低所得者として保険料が計算されるようにする。",
            "保険料の請求時期、支払い場所、自動引き落としの可否を確認する。",
            "銀行、携帯、学校、賃貸で必要なら住民票を取得する。"
        ],
        "cards": [
            {
                "title": "国民健康保険とは",
                "text": "日本に3か月を超えて滞在する外国人を含む住民のための公的医療保険です。医療費を全額自分で払わないために必要です。",
                "bullets": [
                    "一般的には保険が70％を負担し、本人は30％を支払います。",
                    "病院、クリニック、一部の歯科、保険対象の薬などに使えます。",
                    "美容目的、診断書、個室代、特殊な治療などは対象外の場合があります。",
                    "収入が少ない場合は、減額・軽減について窓口で確認しましょう。"
                ]
            },
            {
                "title": "保険はいつ使えるか",
                "text": "通常は住所登録後、市役所で手続きします。現在はマイナンバーカード、資格確認書など、確認方法が自治体や時期で異なる場合があります。",
                "bullets": [
                    "従来の保険証は、マイナンバーカードや資格確認書へ移行しています。",
                    "マイナンバーカードがまだない場合、病院で何を見せるか市役所で確認しましょう。",
                    "病院に行く前に、保険加入が完了しているか確認してください。",
                    "保険料の納付書は後日郵送されることが多いです。"
                ]
            },
            {
                "title": "学生の保険料軽減",
                "text": "国民健康保険料は前年所得と自治体のルールで決まります。留学生は最初の年に日本での所得が少ないことが多いので、所得申告が大切です。",
                "bullets": [
                    "窓口で「留学生で収入が少ないです。保険料の減額はできますか」と聞きましょう。",
                    "収入が0でも所得申告が必要な場合があります。",
                    "京都では私費留学生向けの補助がある場合もありますが、条件は毎年確認が必要です。",
                    "たくさん働くと、翌年の保険料が上がることがあります。"
                ]
            }
        ],
        "links": [
            {
                "label": "Study in Japan — 国民健康保険",
                "url": "https://www.studyinjapan.go.jp/en/life/insurance/"
            },
            {
                "label": "デジタル庁 — マイナ保険証",
                "url": "https://www.digital.go.jp/en/policies/mynumber/insurance-card"
            },
            {
                "label": "京都大学 — 市区町村での手続き",
                "url": "https://kuiso.oc.kyoto-u.ac.jp/en/life/resident/"
            }
        ]
    },
    "workpermit": {
        "emoji": "🪪",
        "title": "アルバイト許可：資格外活動許可",
        "lead": "学生ビザは勉強のための在留資格であり、自動的に働けるわけではありません。アルバイトをするには資格外活動許可が必要です。",
        "warningTitle": "申請場所",
        "warningText": "一番楽なのは、入国時に空港で在留カードを受け取るタイミングで申請することです。忘れた場合は、働く前に地方出入国在留管理局で申請します。",
        "steps": [
            "学生の在留資格で入国する時、空港で資格外活動許可について確認する。",
            "空港で申請しなかった場合は、近くの入管を探す。",
            "パスポート、在留カード、申請書を準備する。",
            "許可のスタンプ・記載を受ける。",
            "雇用主に許可があることを見せる。",
            "授業期間中は通常、週28時間以内にする。"
        ],
        "cards": [
            {
                "title": "空港で申請した場合",
                "text": "一番スムーズです。基本手続き後にアルバイト探しを始めやすくなります。ただし、本当に許可が記載されているか確認してください。",
                "bullets": [
                    "在留カードの裏面を確認します。",
                    "許可部分の写真を自分用に保存します。",
                    "雇用主に、学生で資格外活動許可があることを伝えます。",
                    "許可があるか不安な場合は働き始めないでください。"
                ]
            },
            {
                "title": "空港で忘れた場合",
                "text": "大きな問題ではありませんが、許可を受けるまで働けません。入管に行って申請します。",
                "bullets": [
                    "待っている間にシフトへ入らないでください。",
                    "入管の受付時間と必要書類を確認しましょう。",
                    "審査に時間がかかる場合があります。早めに申請してください。",
                    "許可後も勤務時間を管理します。"
                ]
            },
            {
                "title": "働いてはいけない場所",
                "text": "風俗営業・性風俗関連の仕事は禁止です。カフェ、レストラン、コンビニ、ホテル、倉庫などは一般的に可能ですが、勤務先の内容を確認してください。",
                "bullets": [
                    "ホスト・ホステス、キャバクラ、性風俗関連は不可です。",
                    "深夜のバー、スナック、パチンコ、ゲームセンターなどは注意が必要です。",
                    "通常の飲食店やバーでも、不安なら学校や入管に確認しましょう。",
                    "曖昧な求人には注意してください。"
                ]
            }
        ],
        "links": [
            {
                "label": "Study in Japan — アルバイトのルール",
                "url": "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"
            },
            {
                "label": "東京大学 — アルバイトとビザ",
                "url": "https://www.u-tokyo.ac.jp/adm/inbound/en/life-visa-pj.html"
            }
        ]
    },
    "mynumber": {
        "emoji": "🔢",
        "title": "マイナンバーとマイナンバーカード",
        "lead": "マイナンバーは、税金、社会保障、行政手続きで使われる個人番号です。住所登録後に番号が通知されます。カードは別途申請が必要です。",
        "warningTitle": "番号とカードは別物",
        "warningText": "番号は住所登録後に通知されます。マイナンバーカードは任意ですが、本人確認、オンライン手続き、証明書取得、健康保険証利用などに便利です。",
        "steps": [
            "市役所で住所登録をする。",
            "マイナンバー通知書が郵送されるのを待つ。",
            "番号を他人に見せすぎず、ネットに写真を載せない。",
            "QRコード、オンライン、郵送、窓口などでマイナンバーカードを申請する。",
            "交付通知を待つ。",
            "市役所で暗証番号を設定し、カードを受け取る。"
        ],
        "cards": [
            {
                "title": "何に使うか",
                "text": "税金、社会保障、年金、健康保険、一部の銀行手続き、本人確認などで使います。",
                "bullets": [
                    "アルバイト先から税金関係で聞かれることがあります。",
                    "市役所や年金の手続きで使います。",
                    "登録すれば健康保険証として使える場合があります。",
                    "証明書発行やオンライン手続きにも便利です。"
                ]
            },
            {
                "title": "カードの申請方法",
                "text": "通知書に書かれている申請情報を使います。スマホでQRコードから申請する方法が簡単です。",
                "bullets": [
                    "顔写真を用意します。",
                    "QRコードまたは申請書IDでオンライン申請します。",
                    "交付通知が届くまで待ちます。",
                    "受け取り時は在留カードなど必要書類を持って行きます。"
                ]
            },
            {
                "title": "注意点",
                "text": "マイナンバーは普通の会員番号のように扱わないでください。大事な個人情報です。",
                "bullets": [
                    "チャットなどで気軽に送らないでください。",
                    "正当な理由がある時だけ提示します。",
                    "番号が書かれた書類は安全な場所に保管します。",
                    "カードをなくしたら早めに連絡してください。"
                ]
            }
        ],
        "links": [
            {
                "label": "マイナンバーカード申請",
                "url": "https://www.kojinbango-card.go.jp/en-kofushinse/"
            },
            {
                "label": "デジタル庁 — マイナンバー",
                "url": "https://www.digital.go.jp/en/policies/mynumber/"
            }
        ]
    },
    "pension": {
        "emoji": "🧾",
        "title": "年金と学生納付特例",
        "lead": "日本では20歳以上の住民は原則として国民年金に加入します。学生は条件を満たせば学生納付特例を申請し、在学中の納付を猶予できます。",
        "warningTitle": "年金の書類を無視しない",
        "warningText": "納付書を放置すると未納扱いになる可能性があります。免除や猶予は正式に申請し、申請控えや承認通知を保管しましょう。",
        "steps": [
            "20歳になった時、または住所登録後に国民年金の手続きをする。",
            "学生なので学生納付特例を申請したいと窓口で伝える。",
            "学生証、在学証明書、在留カード、必要ならマイナンバーを準備する。",
            "対象年度ごとに申請する。",
            "承認通知を保管する。",
            "収入が増えたら条件に合うか確認する。"
        ],
        "cards": [
            {
                "title": "学生納付特例とは",
                "text": "年金制度から外れる制度ではありません。条件を満たす学生が、在学中の保険料納付を猶予してもらう制度です。",
                "bullets": [
                    "自動ではなく申請が必要です。",
                    "学生であることと所得条件が関係します。",
                    "毎年申請が必要な場合があります。",
                    "承認書類は将来の手続きのために保管します。"
                ]
            },
            {
                "title": "低所得と所得の目安",
                "text": "学生納付特例には前年所得の基準があります。公式には128万円に、扶養人数や社会保険料控除などを加えた式で判断されます。",
                "bullets": [
                    "所得が低いほど対象になりやすいです。",
                    "稼ぎすぎると対象外になり、支払いが必要になる場合があります。",
                    "所得は国民健康保険料や税金にも影響します。",
                    "月給だけでなく年間所得を確認しましょう。"
                ]
            },
            {
                "title": "上限を超えた場合",
                "text": "基準を超えると、猶予・軽減が受けられない場合があります。翌年の請求や保険料が高くなる可能性もあります。",
                "bullets": [
                    "週の勤務時間だけでなく、年間所得も管理しましょう。",
                    "大きな収入ラインを超えそうな時は、年金事務所や市役所で確認します。",
                    "アルバイト収入を隠さないでください。",
                    "複雑な場合は窓口で直接相談しましょう。"
                ]
            }
        ],
        "links": [
            {
                "label": "日本年金機構 — 免除・学生納付特例",
                "url": "https://www.nenkin.go.jp/international/english/japanese-system/nationalpension/np_exemption.html"
            },
            {
                "label": "日本年金機構 — 学生納付特例制度",
                "url": "https://www.nenkin.go.jp/service/kokunen/menjo/20150514.html"
            }
        ]
    },
    "parttime": {
        "emoji": "💼",
        "title": "アルバイト、勤務時間、収入",
        "lead": "アルバイトは生活費の助けになり、日本語の練習にもなります。ただし学生の本来の目的は勉強なので、在留資格のルールを守る必要があります。",
        "warningTitle": "基本ルール",
        "warningText": "資格外活動許可がある学生は、授業期間中は通常週28時間以内です。長期休暇中は1日8時間まで認められる場合がありますが、学校と入管のルールを確認してください。",
        "steps": [
            "働く前に資格外活動許可を取る。",
            "日本語の履歴書、在留カード、許可のコピーを用意する。",
            "TownWork、バイトル、Indeed、学校の掲示板、店頭ポスターで探す。",
            "時給、シフト時間、交通費、日本語レベルを確認する。",
            "複数の仕事を合計して、時間制限を超えないように管理する。",
            "給与明細を保管し、年間収入を確認する。"
        ],
        "cards": [
            {
                "title": "よくある学生アルバイト",
                "text": "コンビニ、飲食店、カフェ、ホテル、キッチン、倉庫、清掃、配達補助、学校内の仕事などがあります。",
                "bullets": [
                    "日本語がまだ不安なら、キッチンや飲食店から始めやすいです。",
                    "ホテルや接客は日本語練習になりますが、ストレスもあります。",
                    "コンビニは日本語と覚える作業が多いです。",
                    "倉庫や清掃は始めやすい場合がありますが、会話練習は少なめです。"
                ]
            },
            {
                "title": "避けるべき仕事",
                "text": "風俗営業や性風俗関連の可能性がある仕事は避けてください。時間制限を超えるように言う職場も危険です。",
                "bullets": [
                    "ホスト・ホステス、キャバクラ、性風俗関連は不可です。",
                    "夜の繁華街や内容が曖昧な求人は注意しましょう。",
                    "現金手渡しのみ、契約なしの仕事は慎重に判断してください。",
                    "不安なら学校に相談しましょう。"
                ]
            },
            {
                "title": "収入と低所得ステータス",
                "text": "勤務時間が合法でも、年間収入が高いと保険料、税金、年金の猶予、扶養などに影響します。",
                "bullets": [
                    "1月〜12月の年間収入を見ます。",
                    "低所得者向けの軽減を維持したいなら、月々の手取りだけで判断しないでください。",
                    "自治体ごとの基準は市役所で確認します。",
                    "給与明細と税金書類を保管しましょう。"
                ]
            }
        ],
        "links": [
            {
                "label": "TownWork",
                "url": "https://townwork.net/"
            },
            {
                "label": "バイトル",
                "url": "https://www.baitoru.com/"
            },
            {
                "label": "Indeed Japan",
                "url": "https://jp.indeed.com/"
            },
            {
                "label": "Study in Japan — アルバイト",
                "url": "https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/"
            }
        ]
    },
    "housing": {
        "emoji": "🏠",
        "title": "部屋探しと賃貸契約",
        "lead": "日本の賃貸は、月額家賃だけでは判断できません。初期費用、保証会社、家具の有無、契約条件、地域のルールを確認する必要があります。",
        "warningTitle": "家賃だけで決めない",
        "warningText": "安い部屋でも、交通費、礼金、敷金、保証会社、更新料、家具代、防音の弱さで結果的に高くなることがあります。",
        "steps": [
            "家賃、光熱費、ネット、交通費、初期費用を含めて予算を決める。",
            "都市名だけでなく、学校や職場への通学時間でエリアを選ぶ。",
            "SUUMO、HOME'S、at home、GaijinPot Apartments、Real Estate Japan、GTN、Best-Estate、Village House、学校サポートで探す。",
            "外国人・学生が入居可能か確認する。",
            "契約前に初期費用の総額を出してもらう。",
            "冷蔵庫、洗濯機、照明、カーテン、エアコン、ネットの有無を確認する。",
            "入居前に部屋の傷や汚れを写真で残す。"
        ],
        "cards": [
            {
                "title": "おすすめのサイト",
                "text": "日本市場ならSUUMO、HOME'S、at homeが強いです。外国人にはGaijinPot Apartments、Real Estate Japan、GTN、Best-Estate、Village Houseも使いやすいです。京都ならStudy Kyotoや学校への相談も有効です。",
                "bullets": [
                    "SUUMO/HOME'Sは物件数が多いですが、日本語と不動産会社とのやり取りが必要です。",
                    "GaijinPot/Real Estate Japanは外国人向けで使いやすいですが、選択肢が少ない・高めの場合があります。",
                    "GTN/Best-Estateは保証人、書類、言語など外国人の問題に慣れていることが多いです。",
                    "Village House/URは初期費用が低い場合がありますが、場所をよく確認してください。"
                ]
            },
            {
                "title": "注意点",
                "text": "見た目の家賃だけで選ばないでください。交通費、建物の古さ、防音、虫、家具なし、高い初期費用も考える必要があります。",
                "bullets": [
                    "礼金は大家さんに払う返ってこないお金です。",
                    "敷金は退去時の清掃や修理で差し引かれることがあります。",
                    "更新料は2年ごとなどに必要な場合があります。",
                    "保証会社の利用料が必要なことが多いです。",
                    "安いアパートは壁が薄いことがあります。"
                ]
            },
            {
                "title": "契約前に聞くこと",
                "text": "契約してから後悔するより、先に聞きにくいことを確認したほうが安全です。",
                "bullets": [
                    "外国人学生でも借りられますか。",
                    "入居前の初期費用はいくらですか。",
                    "冷蔵庫、洗濯機、エアコン、照明、カーテンはありますか。",
                    "インターネット料金はいくらで、契約できますか。",
                    "途中解約のルールと費用はいくらですか。",
                    "騒音、来客、楽器、自転車のルールはありますか。"
                ]
            }
        ],
        "links": [
            {
                "label": "SUUMO — 外国人向け賃貸情報",
                "url": "https://suumo.jp/tokushu/foreigner/english/"
            },
            {
                "label": "Study Kyoto — 京都で部屋を借りる",
                "url": "https://www.studykyoto.jp/en/magazine/2021/01/13/rent-an-apartment/"
            },
            {
                "label": "GaijinPot Apartments",
                "url": "https://apartments.gaijinpot.com/en/"
            },
            {
                "label": "Best-Estate — 初期費用",
                "url": "https://www.best-estate.jp/en/manuals/1/"
            }
        ]
    },
    "useful": {
        "emoji": "🧰",
        "title": "最初にあると便利な物",
        "lead": "必ず全部買う必要はありません。小さい部屋、寒い冬、自炊生活を考えると便利な物をまとめています。",
        "warningTitle": "アドバイス",
        "warningText": "いきなり全部買わないでください。まず入居して、部屋に何があるか確認しましょう。家具付きの部屋もありますが、完全に空っぽの部屋も多いです。",
        "steps": [
            "冷蔵庫、洗濯機、エアコン、コンロ、照明、カーテンがあるか確認する。",
            "寝具：布団・マットレス、枕、掛け布団、シーツを買う。",
            "キッチン：鍋、フライパン、包丁、まな板、炊飯器または小型調理家電、保存容器を用意する。",
            "冬用に電気毛布や電気ひざ掛けを用意する。",
            "京都・大阪など湿気が多い地域では除湿剤や除湿機を考える。",
            "ゴミ袋、収集日、分別ルールを確認する。"
        ],
        "cards": [
            {
                "title": "部屋の最初の買い物",
                "text": "まずは寝る、洗濯する、料理する、服を干す、充電する、寒さを防ぐための物が必要です。",
                "bullets": [
                    "布団またはマットレス、枕、掛け布団、シーツ。",
                    "カーテン：付いていない部屋が多いです。",
                    "延長コード、変換アダプター、充電器、小さいライト。",
                    "物干し、ハンガー、洗濯かご。",
                    "自治体指定のゴミ袋と書類用のファイル。"
                ]
            },
            {
                "title": "キッチンと節約",
                "text": "節約したいならキッチンはとても大事です。狭いキッチンでも、コンパクトな道具を選べば十分使えます。",
                "bullets": [
                    "炊飯器は日本の学生生活の基本です。",
                    "作り置きと冷凍用の保存容器。",
                    "フライパン、鍋、包丁、まな板、計量カップ。",
                    "電気ケトルと水筒・タンブラー。",
                    "キッチンが不便で置き場所があるなら、ノンフライヤーや小型マルチクッカーも便利です。"
                ]
            },
            {
                "title": "冬と湿気対策",
                "text": "日本のアパートは冬に寒く、夏に湿気が多いことがあります。古い建物や断熱が弱い部屋では特に感じます。",
                "bullets": [
                    "電気毛布・電気ひざ掛けは冬にかなり便利です。",
                    "暖かいスリッパや床用マット。",
                    "クローゼットや部屋用の除湿剤。",
                    "換気とカビ対策。",
                    "小型ヒーターは安全で、部屋のルール上OKな場合だけ使います。"
                ]
            },
            {
                "title": "安く買う場所",
                "text": "最初から新品で高い物を全部買う必要はありません。日本には安い店や中古店がたくさんあります。",
                "bullets": [
                    "ニトリ：家具、寝具、カーテン、キッチン用品。",
                    "ドン・キホーテ：日用品、小型家電、食品、生活用品。",
                    "Daiso / Seria / Can Do：100円ショップの小物。",
                    "Second Street / Hard-Off / Book-Off Plus：中古家電や生活用品。",
                    "メルカリ：安いことがありますが、状態と送料を確認してください。"
                ]
            }
        ],
        "links": [
            {
                "label": "ニトリ",
                "url": "https://www.nitori-net.jp/"
            },
            {
                "label": "ドン・キホーテ",
                "url": "https://www.donki.com/"
            },
            {
                "label": "メルカリ",
                "url": "https://jp.mercari.com/"
            },
            {
                "label": "Second Street",
                "url": "https://www.2ndstreet.jp/"
            }
        ]
    }
}
};


function studentEscapeHtml(value) {
    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

const studentLifeStaticText = {
    "ru": {
        "badge": "Студенческая жизнь",
        "title": "Важно сделать!",
        "text": "Здесь собран практический план для студента после приезда: мэрия, страховка, My Number, пенсия, разрешение на подработку, работа, доходы, квартира и полезные покупки на первое время.",
        "toggleTitle": "Что сделать по приезду в Японию",
        "toggleOpen": "Открыть",
        "toggleClose": "Закрыть",
        "tabsLabel": "Разделы студенческой жизни",
        "stepsTitle": "Пошагово",
        "linksTitle": workText("usefulLinks"),
        "arrivalChecklistTitle": "Чеклист после приезда",
        "arrivalChecklistText": "Отмечай выполненные пункты — прогресс сохранится в браузере.",
        "arrivalChecklistProgress": "Готово",
        "arrivalChecklistReset": "Сбросить",
        "arrivalChecklistHint": "Лучше закрыть основные пункты в первые 1–2 недели после переезда.",
        "tabs": {
            "arrival": "Первые шаги",
            "cityhall": "Мэрия и страховка",
            "workpermit": "Разрешение на работу",
            "mynumber": "My Number",
            "pension": "Пенсия и льготы",
            "parttime": "Подработка и доход",
            "housing": "Квартира",
            "useful": "Полезные покупки"
        }
    },
    "en": {
        "badge": "Student life",
        "title": "Important things to do!",
        "text": "A practical checklist for students after arrival: city hall, health insurance, My Number, pension, work permission, part-time jobs, income, housing, and useful first purchases.",
        "toggleTitle": "What to do after arriving in Japan",
        "toggleOpen": "Open",
        "toggleClose": "Close",
        "tabsLabel": "Student life sections",
        "stepsTitle": "Step by step",
        "linksTitle": "Useful links",
        "arrivalChecklistTitle": "Arrival checklist",
        "arrivalChecklistText": "Tick completed items — your progress is saved in this browser.",
        "arrivalChecklistProgress": "Done",
        "arrivalChecklistReset": "Reset",
        "arrivalChecklistHint": "It is better to complete the main items within the first 1–2 weeks after moving.",
        "tabs": {
            "arrival": "First steps",
            "cityhall": "City hall & insurance",
            "workpermit": "Work permission",
            "mynumber": "My Number",
            "pension": "Pension & reductions",
            "parttime": "Jobs & income",
            "housing": "Apartment",
            "useful": "Useful purchases"
        }
    },
    "jp": {
        "badge": "学生生活",
        "title": "大事な手続き！",
        "text": "来日後の学生向け実用チェックリストです。市役所、健康保険、マイナンバー、年金、資格外活動許可、アルバイト、収入、部屋探し、最初に買うと便利な物をまとめています。",
        "toggleTitle": "来日後にやること",
        "toggleOpen": "開く",
        "toggleClose": "閉じる",
        "tabsLabel": "学生生活のセクション",
        "stepsTitle": "手順",
        "linksTitle": "便利なリンク",
        "arrivalChecklistTitle": "来日後チェックリスト",
        "arrivalChecklistText": "終わった項目にチェックを入れると、このブラウザに保存されます。",
        "arrivalChecklistProgress": "完了",
        "arrivalChecklistReset": "リセット",
        "arrivalChecklistHint": "引っ越し後の1〜2週間で、基本の手続きを済ませるのがおすすめです。",
        "tabs": {
            "arrival": "最初の手続き",
            "cityhall": "市役所と保険",
            "workpermit": "アルバイト許可",
            "mynumber": "マイナンバー",
            "pension": "年金と減免",
            "parttime": "アルバイトと収入",
            "housing": "部屋探し",
            "useful": "便利な買い物"
        }
    }
};


const arrivalChecklistDataByLang = {
    "ru": [
        {
            id: "zairyu-card",
            title: "Проверить 在留カード",
            text: "Убедись, что карта резидента получена, имя и срок пребывания указаны правильно. Если карту не выдали в аэропорту, уточни, когда она придёт на адрес."
        },
        {
            id: "address-registration",
            title: "Зарегистрировать адрес в мэрии",
            text: "После заселения сходи в 区役所 / 市役所 и зарегистрируй адрес. Это база для страховки, My Number и других документов."
        },
        {
            id: "health-insurance",
            title: "Оформить 国民健康保険",
            text: "Национальная медицинская страховка нужна для обычного лечения в Японии. После оформления обычно приходит счёт на оплату взносов."
        },
        {
            id: "my-number",
            title: "Получить My Number",
            text: "После регистрации адреса придёт уведомление с номером. Потом можно подать заявку на пластиковую My Number Card."
        },
        {
            id: "pension-exemption",
            title: "Подать на льготу по пенсии",
            text: "Если тебе 20+ и ты студент, проверь возможность 学生納付特例 или другой льготы, чтобы не копить неоплаченные счета."
        },
        {
            id: "work-permit",
            title: "Проверить разрешение на подработку",
            text: "Если планируешь アルバイト, убедись, что есть 資格外活動許可. Его можно получить в аэропорту при въезде или позже через иммиграцию."
        },
        {
            id: "phone-bank",
            title: "Оформить телефон и банковский счёт",
            text: "SIM / телефон и банк пригодятся для школы, работы, зарплаты, аренды и повседневной жизни. Часто нужен адрес и 在留カード."
        },
        {
            id: "life-rules",
            title: "Разобраться с правилами жилья и мусора",
            text: "Проверь дни вывоза мусора, правила сортировки, оплату коммунальных услуг и правила дома, чтобы не получить проблемы с соседями или управляющей компанией."
        }
    ],
    "en": [
        {
            id: "zairyu-card",
            title: "Check your Residence Card",
            text: "Make sure you received your Residence Card and that your name and period of stay are correct. If it was not issued at the airport, confirm when it will arrive at your address."
        },
        {
            id: "address-registration",
            title: "Register your address at city hall",
            text: "After moving in, go to your ward/city office and register your address. This is the base for insurance, My Number, and other procedures."
        },
        {
            id: "health-insurance",
            title: "Join National Health Insurance",
            text: "National Health Insurance is important for regular medical treatment in Japan. After registration, you usually receive payment slips for premiums."
        },
        {
            id: "my-number",
            title: "Receive your My Number",
            text: "After address registration, a notification with your number will arrive. Later, you can apply for the plastic My Number Card."
        },
        {
            id: "pension-exemption",
            title: "Apply for pension student special payment system",
            text: "If you are 20+ and a student, check whether you can apply for the student payment special system or another reduction."
        },
        {
            id: "work-permit",
            title: "Check part-time work permission",
            text: "If you plan to work part-time, make sure you have permission to engage in activity other than permitted by your status. You can get it at the airport or later via immigration."
        },
        {
            id: "phone-bank",
            title: "Set up a phone and bank account",
            text: "A SIM/phone and bank account are useful for school, work, salary, rent, and daily life. You often need an address and Residence Card."
        },
        {
            id: "life-rules",
            title: "Learn housing and garbage rules",
            text: "Check garbage collection days, sorting rules, utility payments, and house rules to avoid trouble with neighbors or the management company."
        }
    ],
    "jp": [
        {
            id: "zairyu-card",
            title: "在留カードを確認する",
            text: "在留カードを受け取ったか、名前や在留期間が正しいか確認します。空港で発行されなかった場合は、いつ住所に届くか確認しましょう。"
        },
        {
            id: "address-registration",
            title: "市役所で住所登録をする",
            text: "入居後、区役所・市役所で住所登録をします。保険、マイナンバー、他の手続きの基本になります。"
        },
        {
            id: "health-insurance",
            title: "国民健康保険に入る",
            text: "日本で病院に行くために大切な保険です。手続き後、保険料の支払い用紙が届くことが多いです。"
        },
        {
            id: "my-number",
            title: "マイナンバーを受け取る",
            text: "住所登録後、マイナンバーの通知が届きます。その後、マイナンバーカードの申請もできます。"
        },
        {
            id: "pension-exemption",
            title: "年金の学生納付特例を申請する",
            text: "20歳以上の学生は、学生納付特例や減免が使えるか確認しましょう。未納を放置しないことが大事です。"
        },
        {
            id: "work-permit",
            title: "資格外活動許可を確認する",
            text: "アルバイトをするなら、資格外活動許可があるか確認します。空港で申請するか、後から入管で申請できます。"
        },
        {
            id: "phone-bank",
            title: "携帯電話と銀行口座を準備する",
            text: "学校、アルバイト、給料、家賃、生活のために必要になります。住所と在留カードが必要になることが多いです。"
        },
        {
            id: "life-rules",
            title: "家とゴミ出しのルールを確認する",
            text: "ゴミの日、分別、光熱費、建物のルールを確認して、近所や管理会社とのトラブルを避けましょう。"
        }
    ]
};

const arrivalChecklistStorageKey = "jsgArrivalChecklistV1";

function getArrivalChecklistData() {
    const language = getStudentLifeLanguage();
    return arrivalChecklistDataByLang[language] || arrivalChecklistDataByLang.ru;
}

function getArrivalChecklistState() {
    try {
        const saved = JSON.parse(localStorage.getItem(arrivalChecklistStorageKey) || "[]");
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        return [];
    }
}

function saveArrivalChecklistState(doneIds) {
    localStorage.setItem(arrivalChecklistStorageKey, JSON.stringify(doneIds));
}

function updateArrivalChecklistProgress() {
    const box = document.getElementById("arrivalChecklistBox");
    if (!box) {
        return;
    }

    const items = getArrivalChecklistData();
    const doneIds = getArrivalChecklistState();
    const doneCount = items.filter(function (item) {
        return doneIds.includes(item.id);
    }).length;
    const percent = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

    const count = box.querySelector("[data-arrival-progress-count]");
    const bar = box.querySelector("[data-arrival-progress-bar]");

    if (count) {
        count.textContent = `${doneCount}/${items.length}`;
    }

    if (bar) {
        bar.style.width = `${percent}%`;
    }

    box.querySelectorAll(".arrival-checklist-item").forEach(function (itemEl) {
        const checkbox = itemEl.querySelector("input[type='checkbox']");
        itemEl.classList.toggle("checked", Boolean(checkbox && checkbox.checked));
    });
}

function activateArrivalChecklist() {
    const box = document.getElementById("arrivalChecklistBox");
    if (!box) {
        return;
    }

    box.querySelectorAll("input[data-arrival-check]").forEach(function (checkbox) {
        checkbox.addEventListener("change", function () {
            const doneIds = getArrivalChecklistState();
            const id = checkbox.getAttribute("data-arrival-check");
            const nextIds = checkbox.checked
                ? Array.from(new Set(doneIds.concat(id)))
                : doneIds.filter(function (savedId) {
                    return savedId !== id;
                });

            saveArrivalChecklistState(nextIds);
            updateArrivalChecklistProgress();
        });
    });

    const resetBtn = box.querySelector("[data-arrival-reset]");
    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            saveArrivalChecklistState([]);
            renderArrivalChecklist();
        });
    }
}

function renderArrivalChecklist() {
    const box = document.getElementById("arrivalChecklistBox");
    if (!box) {
        return;
    }

    const items = getArrivalChecklistData();
    const doneIds = getArrivalChecklistState();

    box.innerHTML = `
        <div class="arrival-checklist-card">
            <div class="arrival-checklist-head">
                <div>
                    <p class="arrival-checklist-kicker">${studentEscapeHtml(studentT("arrivalChecklistProgress"))}</p>
                    <h3>${studentEscapeHtml(studentT("arrivalChecklistTitle"))}</h3>
                    <p>${studentEscapeHtml(studentT("arrivalChecklistText"))}</p>
                </div>

                <div class="arrival-checklist-score">
                    <strong data-arrival-progress-count>0/${items.length}</strong>
                    <span>${studentEscapeHtml(studentT("arrivalChecklistProgress"))}</span>
                </div>
            </div>

            <div class="arrival-checklist-progress" aria-hidden="true">
                <span data-arrival-progress-bar></span>
            </div>

            <div class="arrival-checklist-grid">
                ${items.map(function (item) {
                    const isChecked = doneIds.includes(item.id);
                    return `
                        <label class="arrival-checklist-item${isChecked ? " checked" : ""}">
                            <input type="checkbox" data-arrival-check="${studentEscapeHtml(item.id)}" ${isChecked ? "checked" : ""}>
                            <span class="arrival-checklist-mark" aria-hidden="true"></span>
                            <span class="arrival-checklist-copy">
                                <strong>${studentEscapeHtml(item.title)}</strong>
                                <small>${studentEscapeHtml(item.text)}</small>
                            </span>
                        </label>
                    `;
                }).join("")}
            </div>

            <div class="arrival-checklist-footer">
                <span>${studentEscapeHtml(studentT("arrivalChecklistHint"))}</span>
                <button type="button" data-arrival-reset>${studentEscapeHtml(studentT("arrivalChecklistReset"))}</button>
            </div>
        </div>
    `;

    activateArrivalChecklist();
    updateArrivalChecklistProgress();
}

let currentStudentLifeTab = "arrival";

function getStudentLifeLanguage() {
    if (window.appI18n && typeof window.appI18n.getLanguage === "function") {
        return window.appI18n.getLanguage();
    }

    return localStorage.getItem("siteLanguage") || "ru";
}

function getStudentStatic() {
    const language = getStudentLifeLanguage();
    return studentLifeStaticText[language] || studentLifeStaticText.ru;
}

function getStudentLifeDataMap() {
    const language = getStudentLifeLanguage();
    return studentLifeDataByLang[language] || studentLifeDataByLang.ru;
}

function studentT(key) {
    const text = getStudentStatic();
    return text[key] || studentLifeStaticText.ru[key] || key;
}

function renderStudentLifeStaticText() {
    const text = getStudentStatic();
    const badge = document.getElementById("studentLifeBadge");
    const title = document.getElementById("studentLifeTitle");
    const description = document.getElementById("studentLifeText");
    const tabsWrap = document.getElementById("studentLifeTabs");
    const toggle = document.getElementById("studentLifeToggle");
    const toggleText = document.getElementById("studentLifeToggleText");
    const toggleAction = document.getElementById("studentLifeToggleAction");
    const panel = document.getElementById("studentLifePanel");
    const isOpen = Boolean(panel && !panel.classList.contains("hidden-content"));

    if (badge) {
        badge.textContent = text.badge;
    }

    if (title) {
        title.textContent = text.title;
    }

    if (description) {
        description.textContent = text.text;
    }

    if (toggleText) {
        toggleText.textContent = text.toggleTitle || text.title;
    }

    if (toggleAction) {
        toggleAction.textContent = isOpen ? (text.toggleClose || "Close") : (text.toggleOpen || "Open");
    }

    if (toggle) {
        toggle.setAttribute("aria-label", `${text.toggleTitle || text.title}: ${isOpen ? (text.toggleClose || "Close") : (text.toggleOpen || "Open")}`);
        toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }

    if (tabsWrap) {
        tabsWrap.setAttribute("aria-label", text.tabsLabel);
    }

    document.querySelectorAll("[data-student-tab]").forEach(function (tab) {
        const tabId = tab.getAttribute("data-student-tab");

        if (text.tabs && text.tabs[tabId]) {
            tab.textContent = text.tabs[tabId];
        }
    });
}

function setupStudentLifeToggle() {
    const toggle = document.getElementById("studentLifeToggle");
    const panel = document.getElementById("studentLifePanel");

    if (!toggle || !panel) {
        return;
    }

    toggle.addEventListener("click", function () {
        const shouldOpen = panel.classList.contains("hidden-content");

        panel.classList.toggle("hidden-content", !shouldOpen);
        renderStudentLifeStaticText();

        if (shouldOpen) {
            renderStudentLifeContent(currentStudentLifeTab);
        }
    });
}

function renderStudentLinks(links) {
    if (!links || links.length === 0) {
        return "";
    }

    return `
        <div class="student-life-links">
            <h3>${studentEscapeHtml(studentT("linksTitle"))}</h3>
            <div>
                ${links.map(function (link) {
        return `<a href="${studentEscapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${studentEscapeHtml(link.label)} ↗</a>`;
    }).join("")}
            </div>
        </div>
    `;
}

function renderStudentLifeContent(tabId) {
    const content = document.getElementById("studentLifeContent");

    if (!content) {
        return;
    }

    currentStudentLifeTab = tabId || currentStudentLifeTab || "arrival";

    const dataMap = getStudentLifeDataMap();
    const data = dataMap[currentStudentLifeTab] || dataMap.arrival;

    content.innerHTML = `
        <article class="student-life-panel">
            <div class="student-life-panel-header">
                <span class="student-life-emoji">${studentEscapeHtml(data.emoji)}</span>
                <div>
                    <h2>${studentEscapeHtml(data.title)}</h2>
                    <p>${studentEscapeHtml(data.lead)}</p>
                </div>
            </div>

            <div class="student-life-alert">
                <strong>${studentEscapeHtml(data.warningTitle)}</strong>
                <p>${studentEscapeHtml(data.warningText)}</p>
            </div>

            <div class="student-life-layout">
                <div class="student-life-checklist">
                    <h3>${studentEscapeHtml(studentT("stepsTitle"))}</h3>
                    <ol>
                        ${data.steps.map(function (step) {
        return `<li>${studentEscapeHtml(step)}</li>`;
    }).join("")}
                    </ol>
                </div>

                <div class="student-life-details">
                    ${data.cards.map(function (card) {
        return `
                            <details class="student-life-detail" open>
                                <summary>${studentEscapeHtml(card.title)}</summary>
                                <p>${studentEscapeHtml(card.text)}</p>
                                <ul>
                                    ${card.bullets.map(function (bullet) {
            return `<li>${studentEscapeHtml(bullet)}</li>`;
        }).join("")}
                                </ul>
                            </details>
                        `;
    }).join("")}
                </div>
            </div>

            ${renderStudentLinks(data.links)}
        </article>
    `;
}

function activateStudentLifeTabs() {
    const tabs = document.querySelectorAll("[data-student-tab]");

    if (tabs.length === 0) {
        return;
    }

    renderStudentLifeStaticText();
    renderArrivalChecklist();
    setupStudentLifeToggle();

    tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            const tabId = tab.getAttribute("data-student-tab");

            tabs.forEach(function (item) {
                item.classList.remove("active");
            });

            tab.classList.add("active");
            renderStudentLifeContent(tabId);
        });
    });

    window.addEventListener("languageChanged", function () {
        renderStudentLifeStaticText();
        renderArrivalChecklist();
        renderStudentLifeContent(currentStudentLifeTab);
    });

    renderStudentLifeContent(currentStudentLifeTab);
}

activateStudentLifeTabs();

// v58: open the needed branch when the user comes from the home-page path cards
function openMovePathFromHash() {
    const hash = window.location.hash.replace("#", "").trim().toLowerCase();

    if (!hash) {
        return;
    }

    if (hash === "start" || hash === "goal") {
        showElement(goalOptions);
        hideElement(studyOptions);
        hideElement(workEmptyBox);
        hideElement(moveResult);
        resetWorkPathResult();
        scrollToElement(goalOptions);
        return;
    }

    if (hash !== "study" && hash !== "work") {
        return;
    }

    showElement(goalOptions);
    hideElement(studyOptions);
    hideElement(workEmptyBox);
    hideElement(moveResult);
    resetWorkPathResult();

    clearActiveCards("[data-goal]");

    const targetButton = document.querySelector(`[data-goal="${hash}"]`);

    if (targetButton) {
        targetButton.classList.add("active");
    }

    if (hash === "study") {
        showElement(studyOptions);
        scrollToElement(studyOptions);
    }

    if (hash === "work") {
        showElement(workEmptyBox);
        scrollToElement(workEmptyBox);
    }
}

openMovePathFromHash();
window.addEventListener("hashchange", openMovePathFromHash);

const recommendedSchool = /^(language|college|university)-(\d+)$/.exec(new URLSearchParams(location.search).get("school") || "");
if (recommendedSchool) {
    const type = recommendedSchool[1];
    const index = Number(recommendedSchool[2]);
    const school = moveData[type]?.institutions[index];
    if (school) {
        applyingStudyContext = Boolean(JSGStudyContext.read(location.search));
        document.querySelector(`[data-study="${type}"]`)?.click();
        applyingStudyContext = false;
        if (getFilteredInstitutions(type).some(item => item.originalIndex === index)) openInstitutionDetails(type, { ...school, originalIndex: index });
    }
} else if (JSGStudyContext.read(location.search)) {
    const type = institutionContext.path.startsWith("language") || institutionContext.path === "study-work" ? "language" : institutionContext.path;
    if (["language", "university", "college"].includes(type)) {
        applyingStudyContext = true;
        document.querySelector(`[data-study="${type}"]`)?.click();
        applyingStudyContext = false;
    }
}
