/* Account-only applications. Drafts and in-flight responses are scoped to the live session. */
(() => {
    "use strict";
    let owner = null, epoch = 0, items = [], loaded = false, loading = false, loadError = false;
    let editor = null, busy = false, message = "", filter = "", search = "";
    const model = () => window.JSGAdmissions, c = () => model().copy(currentLanguage);
    const node = (tag, text = "", cls = "") => { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; return el; };
    const host = () => document.getElementById("accountAdmissions");
    function button(text, key, action, cls = "btn btn-secondary") {
        const el = node("button",text,cls); el.type = "button"; el.dataset.admissionFocus = key; el.addEventListener("click",action); el.disabled = busy || loading; return el;
    }
    function link(text, href) {
        const el = node("a",text,"planner-link"); el.href = href;
        if (href.startsWith("https:")) { el.target = "_blank"; el.rel = "noopener noreferrer"; } return el;
    }
    function reset() {
        epoch++; owner = null; items = []; loaded = false; loading = false; loadError = false;
        editor = null; busy = false; message = ""; filter = ""; search = ""; host()?.replaceChildren();
    }
    const live = (user, generation) => user && accountState.user?.id === user && owner === user && epoch === generation;
    function keepEditor() { return !editor?.dirty || window.confirm(c().discard); }
    async function load(discard = false) {
        if (loading || busy || !owner) return;
        if (discard && editor && !window.confirm(c().reloadConfirm)) return;
        const user = owner, generation = epoch;
        loading = true; loadError = false; render();
        try {
            const result = await accountApi("/api/admissions");
            if (!live(user,generation)) return;
            if (!Array.isArray(result.admissions)) throw new Error("Invalid applications response");
            items = result.admissions; loaded = true;
            if (discard) { editor = null; message = ""; }
        } catch {
            if (live(user,generation)) loadError = true;
        } finally { if (live(user,generation)) { loading = false; render(); } }
    }
    function open(value, card = null) {
        if (busy || loading || !loaded || !keepEditor()) return;
        editor = {id:card?.id || crypto.randomUUID(),version:card?.version ?? null,value:{...value},dirty:false,conflict:false,picker:{type:"",city:"",query:""},schoolChanged:false};
        message = ""; render(); document.getElementById("admissionEditorTitle")?.focus();
    }
    async function save(event) {
        event.preventDefault(); const draft = editor;
        if (!draft || busy || loading || draft.conflict || !event.currentTarget.reportValidity()) return;
        const user = owner, generation = epoch;
        busy = true; message = ""; render();
        try {
            const creating = draft.version === null;
            const response = await accountApi(creating ? "/api/admissions" : `/api/admissions/${encodeURIComponent(draft.id)}`, {
                method:creating ? "POST" : "PATCH",body:creating ? {id:draft.id,details:draft.value} : {details:draft.value,version:draft.version}
            });
            if (!live(user,generation)) return;
            items = [response.admission,...items.filter(item=>item.id !== response.admission.id)];
            editor = null; message = "saved";
        } catch (error) {
            if (!live(user,generation)) return;
            message = error.code === "ADMISSION_LIMIT" ? "limit" : ["ADMISSION_CONFLICT","NOT_FOUND"].includes(error.code) ? "conflict" : "error";
            if (message === "conflict") draft.conflict = true;
        } finally { if (live(user,generation)) { busy = false; render(); if (!editor) host()?.querySelector('[data-admission-focus="add"]')?.focus(); } }
    }
    async function remove(card) {
        if (busy || loading || !window.confirm(c().deleteConfirm)) return;
        if (editor?.id === card.id && !keepEditor()) return;
        const user = owner, generation = epoch;
        busy = true; message = ""; render();
        try {
            await accountApi(`/api/admissions/${encodeURIComponent(card.id)}`,{method:"DELETE",body:{version:card.version}});
            if (!live(user,generation)) return;
            items = items.filter(item=>item.id !== card.id); if (editor?.id === card.id) editor = null; message = "deleted";
        } catch (error) { if (live(user,generation)) message = ["ADMISSION_CONFLICT","NOT_FOUND"].includes(error.code) ? "conflict" : "error"; }
        finally { if (live(user,generation)) { busy = false; render(); host()?.querySelector('[data-admission-focus="add"]')?.focus(); } }
    }
    function field(name, type, max, value) {
        const label = node("label","","account-field"), input = node(type === "textarea" ? "textarea" : type === "select" ? "select" : "input");
        label.append(node("span",c()[name])); input.name = name; input.dataset.admissionFocus = name;
        if (type === "select") for (const stage of model().stages) { const option = node("option",c()[stage]); option.value = stage; input.append(option); }
        else if (type !== "textarea") input.type = type;
        if (max) input.maxLength = max;
        input.value = value || ""; input.disabled = busy || loading; input.autocomplete = "off";
        input.addEventListener(type === "select" ? "change" : "input",()=> { editor.value[name] = type === "date" ? input.value || null : input.value; editor.dirty = true; validate(); });
        label.append(input); return label;
    }
    function validate() {
        if (!editor) return;
        const form = host()?.querySelector("form"); if (!form) return;
        form.elements.deadlineSource.required = Boolean(editor.value.deadlineDate);
        form.elements.nextAction.required = Boolean(editor.value.nextActionDate);
    }
    function cataloguePicker() {
        const box = node("fieldset","","admissions-catalogue admissions-wide"); box.append(node("legend",c().catalogueTitle));
        const catalog = window.JSGGuideCatalog;
        const choices = model().catalogue(catalog,window.JSGStudyPlan?.schools(catalog) || []);
        if (!choices.length) { box.append(node("p",c().catalogueMissing,"planner-muted")); return box; }
        box.append(node("p",c().catalogueHint,"planner-muted"));
        const picker = editor.picker, controls = node("div","","admissions-catalogue-filters");
        const cityLabel = city => catalog.cityLabel(city,currentLanguage);
        const selectField = (title,key,options,value,action) => {
            const label = node("label","","account-field"), select = node("select"); label.append(node("span",title)); select.dataset.admissionFocus = key; select.disabled = busy || loading;
            for (const [value,text] of options) { const option = node("option",text); option.value = value; select.append(option); }
            select.value = value; select.addEventListener("change",()=>action(select.value)); label.append(select); return label;
        };
        controls.append(selectField(c().catalogueType,"catalogue-type",[["",c().catalogueAllTypes],...["language","college","university"].map(type=>[type,c()[type]])],picker.type,value=>{picker.type=value;render();}));
        controls.append(selectField(c().catalogueCity,"catalogue-city",[["",c().catalogueAllCities],...[...new Set(choices.map(choice=>choice.city))].sort((a,b)=>cityLabel(a).localeCompare(cityLabel(b))).map(city=>[city,cityLabel(city)])],picker.city,value=>{picker.city=value;render();}));
        const searchLabel = node("label","","account-field"), input = node("input"); searchLabel.append(node("span",c().catalogueSearch)); input.type = "search"; input.maxLength = 180; input.value = picker.query; input.disabled = busy || loading; input.dataset.admissionFocus = "catalogue-search";
        input.addEventListener("input",()=>{picker.query=input.value;render();}); searchLabel.append(input); controls.append(searchLabel); box.append(controls);
        const fold = value=>value.toLocaleLowerCase().replace(/ё/g,"е").trim();
        const filtered = choices.filter(choice=>(!picker.type || choice.type === picker.type) && (!picker.city || choice.city === picker.city) && fold([choice.schoolName,choice.city,cityLabel(choice.city)].join(" ")).includes(fold(picker.query)));
        const current = choices.find(choice=>choice.schoolName === editor.value.schoolName && choice.city === editor.value.city && choice.schoolUrl === model().https(editor.value.schoolUrl));
        const label = choice=>[choice.schoolName,cityLabel(choice.city),c()[choice.type]].join(" · ");
        const options = [["",c().choose],...filtered.map(choice=>[choice.key,label(choice)])];
        // Filtering is read-only: keep the selected campus visible even outside new filters.
        if (current && !filtered.includes(current)) options.splice(1,0,[current.key,`${c().catalogueCurrent}: ${label(current)}`]);
        box.append(selectField(c().catalogueSchool,"catalogue-school",options,current?.key || "",key=> {
            const chosen = choices.find(choice=>choice.key === key);
            if (!chosen || busy || loading) {render();return;}
            const replacing = Boolean(editor.value.schoolName) && ["schoolName","city","schoolUrl"].some(name=>editor.value[name] !== chosen[name]);
            if (replacing && !window.confirm(c().catalogueReplace)) {render();return;}
            for (const name of ["schoolName","city","schoolUrl"]) editor.value[name] = chosen[name];
            editor.dirty = true; editor.schoolChanged = editor.schoolChanged || replacing; render();
        }));
        if (!filtered.length) box.append(node("p",c().catalogueEmpty,"planner-muted"));
        if (editor.schoolChanged) box.append(node("p",c().catalogueChanged,"admissions-warning"));
        return box;
    }
    function form() {
        const box = node("section","","admissions-editor admissions-card");
        const heading = node("h2",editor.version === null ? c().newTitle : c().editTitle); heading.id = "admissionEditorTitle"; heading.tabIndex = -1; box.append(heading);
        const el = node("form","","admissions-fields"); el.addEventListener("submit",save);
        el.append(cataloguePicker());
        for (const [name,type,max] of [["schoolName","text",180],["city","text",120],["program","text",180],["schoolUrl","url",2048],["stage","select"],["deadlineDate","date"],["deadlineSource","text",300],["nextAction","text",240],["nextActionDate","date"],["notes","textarea",2000]]) {
            const fieldEl = field(name,type,max,editor.value[name]);
            if (["deadlineSource","notes","nextAction"].includes(name)) fieldEl.classList.add("admissions-wide");
            if (name === "schoolName") fieldEl.querySelector("input").required = true;
            if (name === "schoolUrl") fieldEl.querySelector("input").pattern = "https://.*";
            if (name === "deadlineDate") { const hint = node("small",c().deadlineHint); hint.id = "admissionDeadlineHint"; fieldEl.append(hint); fieldEl.querySelector("input").setAttribute("aria-describedby",hint.id); }
            if (name === "deadlineSource") fieldEl.querySelector("input").placeholder = c().deadlineSourceHint;
            el.append(fieldEl);
        }
        el.append(node("p",c().privacy,"admissions-wide planner-muted"));
        const actions = node("div","","admissions-actions admissions-wide"), submit = node("button",busy ? c().saving : c().save,"btn btn-primary");
        submit.type = "submit"; submit.disabled = busy || loading || editor.conflict; submit.dataset.admissionFocus = "save";
        actions.append(submit,button(c().cancel,"cancel",()=> { if (keepEditor()) {editor = null; message = ""; render(); host()?.querySelector('[data-admission-focus="add"]')?.focus();} }));
        el.append(actions); box.append(el); return box;
    }
    const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    function dateText(date) {
        return new Intl.DateTimeFormat({ru:"ru-RU",en:"en-US",jp:"ja-JP"}[currentLanguage] || "ru-RU",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(`${date.slice(0,10)}T12:00:00Z`));
    }
    function card(item) {
        const value = item.details, box = node("article","","admissions-card"); box.dataset.admissionId = item.id;
        const top = node("div","","admissions-card-head"), title = node("div"); title.append(node("h2",value.schoolName));
        if (value.city || value.program) title.append(node("p",[value.city,value.program].filter(Boolean).join(" · "),"planner-muted"));
        top.append(title,node("span",c()[value.stage],"admissions-stage")); box.append(top);
        const rail = node("ol","","admissions-rail"); rail.setAttribute("aria-label",c().stage);
        for (const stage of model().stages) { const step = node("li",c()[stage]); if (stage === value.stage) step.setAttribute("aria-current","step"); rail.append(step); } box.append(rail);
        const facts = node("div","","admissions-facts"), next = node("section");
        next.append(node("h3",value.nextAction ? c().ownStep : c().suggestedStep),node("p",value.nextAction || c().suggested[model().stages.indexOf(value.stage)]));
        if (value.nextActionDate) { next.append(node("p",dateText(value.nextActionDate),"admissions-date")); if (value.nextActionDate <= today()) next.append(node("p",value.nextActionDate === today() ? c().today : c().stepOverdue,"admissions-warning")); }
        const deadline = node("section"); deadline.append(node("h3",c().deadlineDate));
        deadline.append(node("p",value.deadlineDate ? dateText(value.deadlineDate) : c().noDeadline,"admissions-date"));
        if (value.deadlineDate) { deadline.append(node("p",c().confirmedBy.replace("{source}",value.deadlineSource),"planner-muted")); if (value.stage !== "response" && value.stage !== "submitted" && value.deadlineDate <= today()) deadline.append(node("p",value.deadlineDate === today() ? c().today : c().past,"admissions-warning")); }
        facts.append(next,deadline); box.append(facts);
        if (value.notes) { const notes = node("section","","admissions-notes"); notes.append(node("h3",c().notes),node("p",value.notes)); box.append(notes); }
        const actions = node("div","","admissions-actions");
        actions.append(button(c().edit,`edit:${item.id}`,()=>open(value,item)),button(c().remove,`delete:${item.id}`,()=>remove(item),"btn btn-quiet"));
        const safeUrl = model().https(value.schoolUrl); if (safeUrl) actions.append(link(c().official,safeUrl)); box.append(actions); return box;
    }
    function render() {
        const root = host(); if (!root) return;
        if (owner !== accountState.user?.id) { reset(); owner = accountState.user?.id || null; }
        if (!owner || plannerUi.view !== "admissions") return;
        const active = root.contains(document.activeElement) ? document.activeElement : null;
        const focus = active?.dataset.admissionFocus, selection = active?.selectionStart;
        root.replaceChildren();
        const hero = node("section","","admissions-hero admissions-card"); hero.append(node("span","01 — 05","admissions-kicker"),node("h2",c().hero),node("p",c().intro));
        const tools = node("div","","admissions-actions"), add = button(c().add,"add",()=>open(model().blank()),"btn btn-primary"); add.disabled = busy || loading || !loaded;
        tools.append(add,button(c().refresh,"refresh",()=>load(Boolean(editor)))); hero.append(tools); root.append(hero);
        const status = node("p",message ? c()[message] : "","admissions-status"); status.setAttribute("role",["conflict","error","limit"].includes(message) ? "alert" : "status"); root.append(status);
        if (message === "conflict") root.append(button(c().reload,"reload",()=>load(true)));
        if (loading) root.append(node("p",c().loading,"planner-muted"));
        if (loadError) { root.append(node("p",c().loadError,"admissions-warning"),button(c().retry,"retry",()=>load())); }
        if (!loaded) { if (!loading && !loadError) void load(); return; }
        const choices = model().suggestions(accountState.savedItems,window.JSGGuideCatalog,window.JSGStudyPlan?.schools(window.JSGGuideCatalog) || []);
        if (choices.length && !editor) {
            const label = node("label","","account-field admissions-source"); label.append(node("span",c().fromSaved)); const select = node("select"), placeholder = node("option",c().choose); placeholder.value = ""; select.append(placeholder); select.dataset.admissionFocus = "source";
            choices.forEach((value,index)=> { const option = node("option",[value.schoolName,value.city].filter(Boolean).join(" · ")); option.value = String(index); select.append(option); });
            select.disabled = busy || loading; select.addEventListener("change",()=> { if (select.value !== "") open(choices[Number(select.value)]); }); label.append(select,node("small",c().sourceHint)); root.append(label);
        }
        if (editor) { root.append(form()); validate(); }
        const filters = node("div","","admissions-filters");
        const label = node("label","","account-field"); label.append(node("span",c().search)); const input = node("input"); input.type = "search"; input.maxLength = 180; input.value = search; input.dataset.admissionFocus = "search"; input.addEventListener("input",()=>{search = input.value;render();}); label.append(input);
        const stageLabel = node("label","","account-field"); stageLabel.append(node("span",c().stage)); const select = node("select"), all = node("option",c().all); all.value = ""; select.append(all); select.dataset.admissionFocus = "filter";
        model().stages.forEach(stage=> { const option = node("option",c()[stage]); option.value = stage; select.append(option); }); select.value = filter; select.addEventListener("change",()=>{filter=select.value;render();}); stageLabel.append(select); filters.append(label,stageLabel); root.append(filters,node("p",c().count.replace("{count}",items.length),"planner-muted"));
        const list = node("div","","admissions-list"), shown = items.filter(item=>model().match(item,search,filter));
        shown.forEach(item=>list.append(card(item))); root.append(list);
        if (!items.length) { const empty = node("section","","admissions-card admissions-empty"); empty.append(node("h2",c().empty),node("p",c().emptyHint)); root.append(empty); }
        else if (!shown.length) root.append(node("p",c().noMatches));
        const footer = node("aside","","admissions-disclaimer"); footer.append(node("p",c().disclaimer),node("p",c().noReminders)); const links = node("div","","admissions-actions"); links.append(link(c().guide,"guide.html#admission"),link(c().flow,"https://www.studyinjapan.go.jp/en/planning/flow-chart/")); footer.append(links); root.append(footer);
        if (focus) { const target = [...root.querySelectorAll("[data-admission-focus]")].find(el=>el.dataset.admissionFocus === focus); target?.focus({preventScroll:true}); if (selection !== null && target?.type === "search") target.setSelectionRange(selection,selection); }
    }
    for (const lang of ["ru","en","jp"]) Object.assign(translations[lang],{viewAdmissions:model().copy(lang).title,admissionsDescription:model().copy(lang).description});
    window.addEventListener("beforeunload",event=> { if (editor?.dirty && owner === accountState.user?.id) { event.preventDefault(); event.returnValue = ""; } });
    window.JSGAccountAdmissions = Object.freeze({render,reset,confirmLeave:keepEditor});
})();
