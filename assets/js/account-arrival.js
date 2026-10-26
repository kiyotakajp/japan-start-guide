/* Private, account-backed arrival dashboard. Never cache authenticated pages offline. */
(() => {
    "use strict";
    const drafts = new Map(), messages = new Map(), pending = new Set();
    let owner = null, epoch = 0;
    const el = (tag, value = "", className) => {
        const node = document.createElement(tag); node.textContent = value;
        if (className) node.className = className;
        return node;
    };
    const c = () => JSGArrival.copy(currentLanguage);
    const today = () => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const link = (title, href, className) => {
        const node = el("a", title, className); node.href = href;
        if (/^https:/.test(href)) { node.target = "_blank"; node.rel = "noopener noreferrer"; }
        return node;
    };
    function button(title, action, focusKey, className = "btn btn-secondary") {
        const node = el("button",title,className); node.type = "button"; node.dataset.arrivalFocus = focusKey;
        node.addEventListener("click",action); return node;
    }
    function currentModel() {
        const context = window.JSGAccountRoute?.currentBudget();
        if (!context) return null;
        const {route,study,state,work,trip,a} = context;
        const city = work ? work.state.city : trip ? trip.state.city : study ? state.city : a.city;
        const school = study ? JSGStudyPlan.schools(JSGGuideCatalog).find(item=>item.id === state.school) : null;
        return {route,lang:currentLanguage,city:window.JSGGuideCatalog?.cityLabel(city,currentLanguage) || c().unknown,
            schoolName: school ? JSGGuideCatalog.campusName(school,city) : "",
            schoolUrl: school ? JSGArrival.https(JSGGuideCatalog.campusUrl(school,city)) : null,
            steps:JSGArrival.tasks(route,currentLanguage,accountState.checklistItems)};
    }
    function reset() {
        epoch++; owner = null; drafts.clear(); messages.clear(); pending.clear();
        document.getElementById("accountArrival")?.replaceChildren();
        document.getElementById("view-overview")?.removeAttribute("data-arrived");
    }
    function heading() {
        if (plannerUi.view !== "overview" || !accountState.user) return;
        const arrived = currentModel()?.route.arrivalState?.enabled === true;
        const title = document.getElementById("plannerViewTitle"), description = document.getElementById("plannerViewDescription");
        if (arrived) { delete title.dataset.i18n; title.textContent = c().title; description.textContent = c().overview; }
        else { title.dataset.i18n = "viewOverview"; title.textContent = accountT("viewOverview"); description.textContent = accountT("overviewDescription"); }
    }
    async function save(route, value, version, clearDraft = true) {
        if (pending.has(route.id)) return;
        const user = accountState.user?.id, generation = epoch;
        pending.add(route.id); messages.delete(route.id); render();
        try {
            const response = await accountApi(`/api/saved-items/${encodeURIComponent(route.id)}/arrival`, {
                method:"PATCH", body:{arrivalState:value,arrivalVersion:version}
            });
            if (accountState.user?.id !== user || generation !== epoch) return;
            const item = accountState.savedItems.find(saved=>saved.id === route.id);
            // A removed route or a response to an earlier session must not revive private details.
            if (item) Object.assign(item,{arrivalState:response.savedItem.arrivalState,arrivalVersion:response.savedItem.arrivalVersion});
            if (clearDraft) drafts.delete(route.id);
            else if (drafts.get(route.id)?.version === version) drafts.get(route.id).version = response.savedItem.arrivalVersion;
            messages.set(route.id,{key:"saved"});
        } catch (error) {
            if (accountState.user?.id !== user || generation !== epoch) return;
            messages.set(route.id,{key:error.code === "ARRIVAL_CONFLICT" ? "conflict" : "error",error:true});
        } finally {
            if (generation === epoch && accountState.user?.id === user) { pending.delete(route.id); render(); }
        }
    }
    async function addTasks(model) {
        const {route} = model;
        if (pending.has(route.id)) return;
        const user = accountState.user?.id, generation = epoch;
        const items = model.steps.filter(step=>!step.task).map(step=>({category:"arrival",itemKey:step.itemKey,title:step.title,completed:false,dueDate:null}));
        if (!items.length) return;
        if (accountState.checklistItems.length + items.length > 500) { messages.set(route.id,{key:"taskLimit",error:true}); render(); return; }
        pending.add(route.id); messages.delete(route.id); render();
        try {
            await accountApi("/api/checklist-items/import",{method:"POST",body:{items}});
            if (accountState.user?.id !== user || epoch !== generation) return;
            const response = await accountApi("/api/checklist-items");
            if (accountState.user?.id !== user || epoch !== generation) return;
            accountState.checklistItems = response.checklistItems;
            messages.set(route.id,{key:"tasksAdded"}); renderChecklist();
        } catch {
            if (accountState.user?.id === user && epoch === generation) messages.set(route.id,{key:"tasksError",error:true});
        } finally {
            if (generation === epoch && accountState.user?.id === user) { pending.delete(route.id); render(); }
        }
    }
    function download(model, includePrivate) {
        try {
            const blob = new Blob([JSGArrival.offlineDocument(model,includePrivate)],{type:"text/html;charset=utf-8"});
            const url = URL.createObjectURL(blob), anchor = document.createElement("a");
            anchor.href = url; anchor.download = "japan-start-arrival.html"; document.body.append(anchor); anchor.click(); anchor.remove();
            setTimeout(()=>URL.revokeObjectURL(url),1000);
            messages.set(model.route.id,{key:"offlineSaved"});
        } catch { messages.set(model.route.id,{key:"offlineError",error:true}); }
        render();
    }
    function form(model, state) {
        const {route} = model, copy = c();
        const draft = drafts.get(route.id), values = draft?.value || state;
        const node = el("form","","arrival-details arrival-card");
        node.append(el("h3",copy.details),el("p",copy.privacy,"arrival-muted"));
        const fields = el("div","","arrival-fields");
        for (const [name,max] of [["arrivalDate",null],["accommodationAddress",400],["schoolAddress",400],["contactNote",600]]) {
            if (name === "schoolAddress" && !model.schoolName && !state.schoolAddress) continue;
            const label = el("label","","account-field"); label.append(el("span",copy[name]));
            const input = document.createElement(name === "arrivalDate" ? "input" : "textarea");
            input.name = name; input.dataset.arrivalFocus = name; input.value = values[name] || "";
            if (max) { input.maxLength = max; input.rows = 2; }
            else { input.type = "date"; input.max = today(); }
            input.addEventListener("input",()=> {
                const next = drafts.get(route.id) || {value:{...state},version:route.arrivalVersion || 0};
                next.value[name] = input.value || (name === "arrivalDate" ? null : ""); drafts.set(route.id,next);
            });
            label.append(input); fields.append(label);
        }
        node.append(fields);
        const submit = el("button",copy.save,"btn btn-primary"); submit.type = "submit"; submit.dataset.arrivalFocus = "save";
        node.append(submit);
        node.addEventListener("submit",event=> {
            event.preventDefault();
            const update = drafts.get(route.id) || {value:state,version:route.arrivalVersion || 0};
            if (update.value.arrivalDate && (!JSGArrival.validDate(update.value.arrivalDate) || update.value.arrivalDate > today())) { messages.set(route.id,{key:"dateError",error:true}); render(); return; }
            void save(route,{...update.value,enabled:true},update.version);
        });
        return node;
    }
    function render() {
        const host = document.getElementById("accountArrival"), view = document.getElementById("view-overview");
        if (!host || !accountState.user) return;
        if (owner !== accountState.user.id) { reset(); owner = accountState.user.id; }
        const focused = host.contains(document.activeElement) ? document.activeElement.dataset.arrivalFocus : null;
        const copy = c(), model = currentModel(), state = JSGArrival.normalize(model?.route.arrivalState);
        host.replaceChildren(); view.dataset.arrived = String(state.enabled); heading();
        const hero = el("div","",`arrival-hero ${state.enabled ? "is-arrived" : ""}`);
        const intro = el("div"); intro.append(el("span",state.enabled ? "WELCOME TO JAPAN" : "YOUR NEXT CHAPTER","arrival-kicker"),el("h2",state.enabled ? copy.welcome : copy.startTitle),el("p",model ? state.enabled ? copy.intro : copy.startHint : copy.noRoute));
        hero.append(intro);
        if (!model) { hero.append(link(copy.create,"personal-route.html","btn btn-primary")); host.append(hero); return; }
        const {route} = model;
        hero.append(button(state.enabled ? copy.disable : copy.enable,()=>void save(route,{...state,enabled:!state.enabled},route.arrivalVersion || 0,false),"mode",state.enabled ? "btn btn-secondary" : "btn btn-primary"));
        host.append(hero);
        const notice = messages.get(route.id);
        if (notice) {
            const feedback = el("div",copy[notice.key],"arrival-feedback"); feedback.setAttribute("role",notice.error ? "alert" : "status");
            if (notice.key === "conflict") feedback.append(button(copy.reload,async()=> {
                if (!window.confirm(copy.reloadConfirm)) return;
                const user = accountState.user?.id, generation = epoch;
                try {
                    const response = await accountApi(`/api/saved-items/${encodeURIComponent(route.id)}/arrival`);
                    if (accountState.user?.id !== user || generation !== epoch) return;
                    const existing = accountState.savedItems.find(item=>item.id === route.id);
                    if (!existing) { messages.set(route.id,{key:"error",error:true}); render(); return; }
                    Object.assign(existing,{arrivalState:response.arrivalState,arrivalVersion:response.arrivalVersion});
                    drafts.delete(route.id); messages.delete(route.id); render();
                } catch { if (accountState.user?.id === user && generation === epoch) { messages.set(route.id,{key:"error",error:true}); render(); } }
            },"reload"));
            host.append(feedback);
        }
        if (state.enabled) {
            const routeBar = el("div","","arrival-route-bar arrival-card");
            const routes = accountState.savedItems.filter(item=>item.itemType === "route" && ["study","work","move","travel"].includes(item.metadata?.goal) && item.itemKey === `personal:${item.metadata.goal}`);
            const choose = el("label","","account-field"); choose.append(el("span",copy.choose));
            const select = document.createElement("select"); select.dataset.arrivalFocus = "route";
            routes.forEach(item=> { const option = el("option",item.title); option.value = item.itemKey; option.selected = item.id === route.id; select.append(option); });
            select.addEventListener("change",()=>JSGAccountRoute.selectRoute(select.value)); choose.append(select); routeBar.append(choose);
            const location = el("div"); location.append(el("small",copy.city),el("strong",model.city)); routeBar.append(location);
            if (model.schoolName) {
                const school = el("div"); school.append(el("small",copy.school),el("strong",model.schoolName));
                if (model.schoolUrl) school.append(link(copy.official,model.schoolUrl));
                school.append(el("small",copy.schoolHint));
                if (window.JSGAccountNeighborhood) school.append(button(JSGAccountNeighborhood.label(),()=>JSGAccountNeighborhood.open(),"neighborhood","btn btn-secondary account-neighborhood-entry"));
                routeBar.append(school);
            }
            host.append(routeBar);
            const columns = el("div","","arrival-columns"), main = el("div","","arrival-main"), side = el("aside","","arrival-side");
            const tasks = el("section","","arrival-card arrival-tasks"); tasks.append(el("h3",copy.tasks));
            const done = model.steps.filter(step=>step.task?.completed).length;
            const progressText = copy.progress.replace("{done}",done).replace("{total}",model.steps.length);
            tasks.append(el("p",progressText,"arrival-progress-text"));
            const progress = document.createElement("progress"); progress.max = model.steps.length; progress.value = done; progress.setAttribute("aria-label",progressText); tasks.append(progress);
            for (const group of ["first","next"]) {
                tasks.append(el("h4",copy[group]));
                for (const step of model.steps.filter(item=>item.group === group)) {
                    const row = el("label","","arrival-task");
                    const check = document.createElement("input"); check.type = "checkbox"; check.checked = step.task?.completed === true; check.disabled = !step.task;
                    check.dataset.arrivalFocus = `task-${step.key}`; check.dataset.arrivalTask = step.key;
                    check.addEventListener("change",async()=> {
                        const generation = epoch, user = accountState.user?.id, completed = check.checked;
                        messages.delete(route.id); pending.add(route.id); render();
                        try { await updateChecklistItem(step.task.id,{completed}); }
                        finally { if (epoch === generation && user === accountState.user?.id) { pending.delete(route.id); render(); } }
                    });
                    const description = el("span",step.title);
                    if (!step.task) description.append(el("small",copy.missing));
                    else if (step.task.dueDate) description.append(el("small",formatDate(step.task.dueDate)));
                    row.append(check,description); tasks.append(row);
                }
            }
            tasks.append(el("p",copy.taskHint,"arrival-muted"));
            if (model.steps.some(step=>!step.task)) tasks.append(button(model.steps.some(step=>step.task) ? copy.restore : copy.add,()=>void addTasks(model),"add-tasks","btn btn-primary"));
            tasks.append(button(copy.openTasks,()=>setPlannerView("tasks",true),"all-tasks","planner-link"));
            if (route.metadata.goal !== "travel") { const note = el("div","","arrival-legal"); note.append(el("p",copy.legal),link(copy.guidance,JSGArrival.sources.isa)); tasks.append(note); }
            main.append(tasks);
            const help = el("section","","arrival-card arrival-help"); help.append(el("h3",copy.help));
            JSGArrival.contacts(currentLanguage).forEach(item=> { const row = link("",`tel:${item.number}`,"arrival-contact"); row.append(el("span",item.title),el("strong",item.number)); help.append(row); });
            help.append(el("p",copy.hotlineHint,"arrival-muted"),link(copy.checked,JSGArrival.sources.jnto,"arrival-source"));
            const guides = el("section","","arrival-card"); guides.append(el("h3",copy.guides));
            JSGArrival.guides(currentLanguage).forEach(item=>guides.append(link(`${item.title} →`,item.href,"arrival-guide")));
            side.append(help,guides); columns.append(main,side); host.append(columns,form(model,state));
            const offline = el("section","","arrival-card arrival-offline"); offline.append(el("h3",copy.offline),el("p",copy.offlineHint));
            const include = el("label","","arrival-task"), check = document.createElement("input"); check.type="checkbox"; check.id="arrivalIncludePrivate";
            include.append(check,el("span",copy.includePrivate)); offline.append(include,button(copy.download,()=>download(model,check.checked),"download","btn btn-primary"),el("p",copy.offlinePrivacy,"arrival-muted")); host.append(offline);
        }
        if (pending.has(route.id)) host.querySelectorAll("button,input,textarea,select").forEach(control=>{control.disabled=true;});
        if (focused) [...host.querySelectorAll("[data-arrival-focus]")].find(node=>node.dataset.arrivalFocus === focused)?.focus({preventScroll:true});
    }
    window.JSGAccountArrival = Object.freeze({render,heading,reset,currentModel});
})();
