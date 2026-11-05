import type {PlannerRuntime,PlannerAnswers,PlannerRecommendation} from './planner-types';
import type {PlannerCopy,PlannerPlan} from './planner-copy';
import type {Language} from './languages';
import type {QuizCopy} from './quiz-copy';
/** Read-only recommendation composition. Existing matchers, guide and budget
 * services remain canonical; this module never writes answers or renders UI. */
export function createPlannerModel(window:PlannerRuntime,ports:{copy:()=>PlannerCopy;language:()=>Language;quizCopy:()=>QuizCopy}){
const {JSGRouteLanguages,JSGRouteMatcher,JSGRoutePath,JSGWorkGuide,JSGGuideCatalog}=window;
const{copy,language,quizCopy}=ports;
function interpolate(text:string, values:Record<string,string>) { return text.replace(/\{\{(\w+)\}\}/g, (_match, key) => values[key] || ""); }
function selectedLabel(group:string, value:string) { return (JSGRouteLanguages.options(group, language(), copy().options[group]) || copy().options[group])?.find(([key]) => key === value)?.[1] || value; }

function choosePlan(data:PlannerAnswers) {
    if (data.goal === "travel") { const style = data.travelStyle === 'any' ? 'classic' : data.travelStyle || 'classic'; return `travel${style[0]!.toUpperCase()}${style.slice(1)}`; }
    if (window.JSGRouteMatcher?.languagePath(data)) return "studyLanguage";
    if (data.goal === "move") return "moveFoundation";
    if (data.goal === "study") {
        if (data.studyTarget === "college") return "studyVocational";
        if (data.studyTarget === "university") return "studyAcademic";
        return ["bachelor", "master"].includes(data.education) ? "studyAcademic" : "studyVocational";
    }
    if (data.japanese === "n2" && data.experience === "3plus") return "workCompany";
    if (["n2", "n3"].includes(data.japanese) && ["up2", "3plus"].includes(data.experience)) return "workSkilled";
    return "workPrep";
}

function monthsUntil(targetDate:string) {
    const [year = NaN, month = NaN] = targetDate.split("-").map(Number);
    const now = new Date();
    return (year - now.getFullYear()) * 12 + month - now.getMonth() - 1;
}

function officialSource(goal:string):[string,string] {
    if (goal === "travel") return [copy().officialTravel, "https://www.japan.travel/en/"];
    if (goal === "study") return [copy().officialStudy, "https://www.studyinjapan.go.jp/en/"];
    return [copy().officialWork, "https://www.moj.go.jp/isa/"];
}

function dateLabel(value:string) {
    if (!value) return quizCopy().unknown;
    const [year = NaN, month = NaN] = value.split("-").map(Number);
    return new Intl.DateTimeFormat(language() === "jp" ? "ja-JP" : language() === "en" ? "en-US" : "ru-RU", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
}

function formatBudget(value:number|null) {
    if (value === null) return quizCopy().unknown;
    return new Intl.NumberFormat(language() === "jp" ? "ja-JP" : language() === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
}

function recommendation(data:PlannerAnswers):PlannerRecommendation {
    let planKey = choosePlan(data);
    let plan:PlannerPlan = copy().plans[planKey]!;
    if (window.JSGRoutePath && window.JSGRouteMatcher) {
        const pathCopy = JSGRoutePath.copy[language()];
        if (JSGRouteMatcher.languagePath(data)) {
            const target = data.goal === "work" || data.goal === "move" ? data.goal : data.studyTarget === 'university' || data.studyTarget === 'college' ? data.studyTarget : "language";
            plan = [plan[0], pathCopy[target], [pathCopy.optional, pathCopy.language], plan[3]];
        } else if (data.goal === "study" && data.languagePath === "skip") {
            const target = JSGRouteMatcher.studyType(data) as 'language'|'college'|'university';
            plan = [pathCopy.skipped, pathCopy[target], [pathCopy.optional, pathCopy[target]], plan[3]];
        }
    }
    if (data.goal === "work") {
        const work = JSGWorkGuide.recommendation(data, language());
        if (work && !JSGRouteMatcher.languagePath(data)) {
            if (work.title) planKey += `:${JSGWorkGuide.normalize(data).workTarget}`;
            plan = [work.title || plan[0], work.summary || plan[1], work.reasons || plan[2], work.actions as [string,string][]];
        } else if (work?.title) {
            plan = [plan[0], JSGWorkGuide.languageAdvice(data, language()), plan[2], plan[3]];
        }
    }
    if (JSGRouteLanguages.exploresEnglish(data)) {
        planKey = "studyEnglish";
        plan = JSGRouteLanguages.recommendation(data, language()) as PlannerPlan;
    } else if (JSGRouteLanguages.considersEnglish(data)) {
        const lc = JSGRouteLanguages.copy[language()];
        plan = [plan[0], lc.schoolOnly, [lc.explanation, lc.schoolOnly], plan[3]];
    }
    if (JSGRouteLanguages.needsStudyChoice(data, JSGRouteMatcher.languagePath(data))) {
        planKey = 'studyExplore'; plan = JSGRouteLanguages.studyChoicePlan(language()) as PlannerPlan;
    }
    if (data.goal === "travel" && (Number.isInteger(data.tripDays) && data.tripDays! < 6 || ["fukuoka", "sapporo", "okinawa"].includes(data.city))) {
        const city = selectedLabel("city", data.city === "any" ? "tokyo" : data.city);
        const localPlans:Record<Language,[string,string,string[]]> = {
            ru: [`${city}: один регион без спешки`, "Построй поездку вокруг одного города и ближайших мест. Выбранные интересы помогут наполнить дни.", ["Короткой поездке или выбранному удалённому региону подходит меньше дальних переездов.", `Тема поездки: ${selectedLabel("travelStyle", data.travelStyle)}.`]],
            en: [`${city}: one region at your own pace`, "Build the trip around one city and nearby places. Use your interests to plan each day.", ["A short visit or a distant region works best with fewer long transfers.", `Trip focus: ${selectedLabel("travelStyle", data.travelStyle)}.`]],
            jp: [`${city}：一つの地域をゆっくり巡る`, "一つの都市と周辺の場所を中心に、興味に合わせて日程を組みましょう。", ["短い旅行や離れた地域では、長距離移動を減らすと計画しやすくなります。", `旅のテーマ：${selectedLabel("travelStyle", data.travelStyle)}。`]]
        };
        plan = [...localPlans[language()], plan[3]];
    }
    const context = data.goal === "travel" ? data.tripDaysUnknown ? quizCopy().unknown : `${data.tripDays} ${language() === "jp" ? "日" : language() === "en" ? "days" : "дн."}` : selectedLabel("age", data.age);
    const companionKey = data.companions;
    const reasons = [...plan[2], !data.targetDate ? quizCopy().datePending : monthsUntil(data.targetDate) < 6 ? copy().paceSoon : copy().paceNormal, data.budget === null ? quizCopy().budgetPending : copy().budgetOk];
    if (!["solo", "unknown"].includes(companionKey)) reasons.push(interpolate(copy().companionsReason, { companions: copy()[companionKey as 'partner'|'family'|'friends'] }));
    reasons.push(...JSGRouteLanguages.profileNotes(data, language()));
    const actions = plan[3].map(([title,url]):[string,string] => [title,url]);
    if (window.JSGRouteMatcher && window.JSGGuideCatalog) {
        const selection = JSGRouteMatcher.match(data, JSGGuideCatalog);
        const first = selection.items[0];
        if (first && !selection.alternatives && data.goal !== "study" && !JSGRouteMatcher.languagePath(data)) {
            const title = typeof first.title === "string" ? first.title : first.title[language()];
            actions[0] = [title, first.href];
        }
    }
    return { planKey, title: plan[0], summary: plan[1], baseReasons: plan[2], reasons, actions, context };
}


return{choosePlan,officialSource,dateLabel,formatBudget,recommendation,selectedLabel};
}
