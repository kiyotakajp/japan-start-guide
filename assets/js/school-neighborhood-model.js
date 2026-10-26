/* Pure school-neighbourhood model. No coordinates inferred from cities, storage or network calls. */
(() => {
    "use strict";
    const categories = Object.freeze({stations:"train stations",supermarket:"supermarkets",pharmacy:"drugstores pharmacies",convenience:"convenience stores",atm:"ATMs",post:"post offices"});
    function address(value) {
        if (typeof value !== "string" || value.length > 400 || /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]|[a-z][a-z\d+.-]*:\/\/|(?:https?:|javascript:|data:|file:|mailto:|www\.)/i.test(value)) return "";
        const clean = value.trim().replace(/\s+/g," ");
        return clean.length >= 6 ? clean : "";
    }
    function https(value) {
        try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; }
        catch { return null; }
    }
    function stages(route, catalog, schools) {
        if (route?.itemType !== "route" || !["study","work","move"].includes(route.metadata?.goal) || route.itemKey !== `personal:${route.metadata.goal}`) return [];
        const answers = route.metadata.answers || {};
        if (route.metadata.goal !== "study" && answers.languagePath !== "school") return [];
        const state = answers.studyPlan;
        if (!state || !catalog || !Array.isArray(schools)) return [];
        const make = (key, value) => {
            const school = schools.find(item=>item.id === value?.school);
            if (!school || !catalog.schoolCities(school).includes(value.city)) return null;
            if (key === "next" && (!['college','university'].includes(school.type) || value.type !== school.type)) return null;
            const campuses = (window.JSGCampusAccess || []).find(item=>item.schoolId === school.id && item.schoolName === school.name)?.campuses.filter(item=>item.city === value.city) || [];
            return {key,identity:`${key}:${school.id}:${value.city}`,schoolId:school.id,city:value.city,name:catalog.campusName(school,value.city),official:https(catalog.campusUrl(school,value.city)),campuses};
        };
        const first = make("first",state);
        // A malformed or missing first stage is not a confirmed school selection.
        if (!first) return [];
        const next = state.continuation?.enabled === true ? make("next",state.continuation) : null;
        return [first,next].filter(Boolean);
    }
    function maps(path, params) {
        const url = new URL(`https://www.google.com/maps/${path}/`);
        url.search = new URLSearchParams({api:"1",...params}).toString();
        return url.href.length <= 2048 ? url.href : null;
    }
    function search(destination, category = "") {
        const value = address(destination);
        if (!value || (category && !Object.hasOwn(categories,category))) return null;
        return maps("search",{query:category ? `${categories[category]} near ${value}` : value});
    }
    function directions(origin, destination, mode = "transit") {
        const start = address(origin), end = address(destination);
        if (!start || !end || !["transit","walking","bicycling"].includes(mode)) return null;
        return maps("dir",{origin:start,destination:end,travelmode:mode});
    }
    window.JSGSchoolNeighborhood = Object.freeze({address,https,stages,search,directions,categories});
})();
