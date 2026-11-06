import type {MovePagePresentation} from './page-types';
import {retiredInstitutionCopy} from './page-types';
import {moveRead} from './read';
/** The original page layout expressed as JSX. No runtime HTML parser, copied
 * DOM, template string injection or legacy controller owns this subtree. */
export function MovePage(p:MovePagePresentation){
 const t=p.model.t,student=p.model.editorial.studentLifeStaticText[p.language],arrivalItems=p.model.editorial.arrivalChecklistDataByLang[p.language];
 const landing=(key:keyof typeof p.model.editorial.landingCopy)=>p.model.editorial.landingCopy[key][{ru:0,en:1,jp:2}[p.language]];
 const text=(value:string|undefined)=>moveRead(value,p.language,p.visitor??null);
 return <>
<section className="move-landing-hero" aria-labelledby="moveLandingTitle"><div className="container"><div className="move-hero-surface"><div className="move-hero-copy"><p className="move-kicker" data-move-copy="eyebrow">{text(landing("eyebrow"))}</p>
    <h1 id="moveLandingTitle"><span data-move-copy="titleLead">{text(landing("titleLead"))}</span>
     <br/>
     <span data-move-copy="titleRest">{text(landing("titleRest"))}</span></h1>
    <p className="move-hero-description" data-move-copy="heroText">{text(landing("heroText"))}</p>
    <div className="move-hero-actions"><button className="btn btn-primary" id="startGoalBtn" type="button" onClick={p.actions.start}><span data-move-copy="choosePath">{text(landing("choosePath"))}</span>
      <span aria-hidden="true">{"→"}</span></button>
     <a className="btn btn-secondary" href="guide.html"><span data-move-copy="openGuide">{text(landing("openGuide"))}</span>
      <span aria-hidden="true">{"↗"}</span></a></div>
    <ul className="move-hero-benefits"><li data-move-copy="clearSteps">{text(landing("clearSteps"))}</li>
     <li data-move-copy="sources">{text(landing("sources"))}</li>
     <li data-move-copy="experience">{text(landing("experience"))}</li></ul></div>
   <span className="move-hero-signature" lang="ja" aria-hidden="true">{"日本で、新しいスタート。 ✦"}</span></div></div></section>
<section className="section move-landing-section move-choices-section" aria-labelledby="moveGoalTitle"><div className="container"><div className="move-app"><div className="move-choice-area" id="goalOptions"><div className="move-section-heading"><div><p className="move-kicker" data-move-copy="goalEyebrow">{text(landing("goalEyebrow"))}</p>
      <h2 id="moveGoalTitle" tabIndex={-1} data-move-copy="goalTitle">{text(landing("goalTitle"))}</h2></div>
     <p data-move-copy="goalNote">{text(landing("goalNote"))}</p></div>
    <div className="move-choice-grid"><button className={"move-choice-card move-goal-card"+(p.goal==="study"?' active':'')} data-goal="study" type="button" aria-controls="studyOptions" aria-expanded={p.studyVisible} onClick={()=>p.actions.goal("study")}><div className="move-choice-card-media"><img alt="" src="assets/images/move/study-goal-card.webp" width="1200" height="800" loading="lazy" decoding="async"/>
       <span className="move-goal-badge" data-move-copy="education">{text(landing("education"))}</span></div>
      <div className="move-choice-card-body"><h3 data-move-copy="studyTitle">{text(landing("studyTitle"))}</h3>
       <span className="move-goal-arrow" aria-hidden="true">{"↗"}</span>
       <p data-move-copy="studyText">{text(landing("studyText"))}</p>
       <div className="move-goal-tags" aria-hidden="true"><span data-move-copy="programmes">{text(landing("programmes"))}</span>
        <span data-move-copy="admission">{text(landing("admission"))}</span>
        <span data-move-copy="visa">{text(landing("visa"))}</span>
        <span data-move-copy="costs">{text(landing("costs"))}</span></div></div></button>
     <button className={"move-choice-card move-goal-card"+(p.goal==="work"?' active':'')} data-goal="work" type="button" aria-controls="workEmptyBox" aria-expanded={p.workVisible} onClick={()=>p.actions.goal("work")}><div className="move-choice-card-media"><img alt="" src="assets/images/move/work-goal-card.webp" width="1200" height="800" loading="lazy" decoding="async"/>
       <span className="move-goal-badge" data-move-copy="career">{text(landing("career"))}</span></div>
      <div className="move-choice-card-body"><h3 data-move-copy="workTitle">{text(landing("workTitle"))}</h3>
       <span className="move-goal-arrow" aria-hidden="true">{"↗"}</span>
       <p data-move-copy="workText">{text(landing("workText"))}</p>
       <div className="move-goal-tags" aria-hidden="true"><span data-move-copy="jobSearch">{text(landing("jobSearch"))}</span>
        <span data-move-copy="statuses">{text(landing("statuses"))}</span>
        <span data-move-copy="documents">{text(landing("documents"))}</span>
        <span data-move-copy="regions">{text(landing("regions"))}</span></div></div></button></div></div>
   <span className="page-anchor" id="work" aria-hidden="true"></span>
   <div className={"move-empty-box work-path-area"+(p.workVisible?'':' hidden-content')} id="workEmptyBox"><div className="work-path-header"><h2 data-i18n="moveWorkTitle">{text(t("moveWorkTitle"))}</h2>
     <p className="section-text" data-i18n="moveWorkText">{text(t("moveWorkText"))}</p></div>
    <div className="work-path-grid"><button className={"work-path-card work-path-card-media"+(p.workPath==="baito"?' active':'')} data-work-path="baito" type="button" onClick={()=>p.actions.work("baito")}><div className="work-path-image-wrap"><img alt={t("moveWorkBaitoAlt")} data-i18n-alt="moveWorkBaitoAlt" src="assets/images/work/baito-card.webp" loading="lazy" decoding="async"/></div>
      <div className="work-path-content"><span className="work-path-icon">{text("🕒")}</span>
       <span className="work-path-kicker">{text("学生・生活費")}</span>
       <h3 data-i18n="moveWorkBaitoTitle">{text(t("moveWorkBaitoTitle"))}</h3>
       <p data-i18n="moveWorkBaitoText">{text(t("moveWorkBaitoText"))}</p></div></button>
     <button className={"work-path-card work-path-card-media"+(p.workPath==="ssw"?' active':'')} data-work-path="ssw" type="button" onClick={()=>p.actions.work("ssw")}><div className="work-path-image-wrap"><img alt={t("moveWorkSswAlt")} data-i18n-alt="moveWorkSswAlt" src="assets/images/work/ssw-card.webp" loading="lazy" decoding="async"/></div>
      <div className="work-path-content"><span className="work-path-icon">{text("🛠️")}</span>
       <span className="work-path-kicker">{text("特定技能")}</span>
       <h3 data-i18n="moveWorkSswTitle">{text(t("moveWorkSswTitle"))}</h3>
       <p data-i18n="moveWorkSswText">{text(t("moveWorkSswText"))}</p></div></button>
     <button className={"work-path-card work-path-card-media"+(p.workPath==="career"?' active':'')} data-work-path="career" type="button" onClick={()=>p.actions.work("career")}><div className="work-path-image-wrap"><img alt={t("moveWorkCareerAlt")} data-i18n-alt="moveWorkCareerAlt" src="assets/images/work/career-card.webp" loading="lazy" decoding="async"/></div>
      <div className="work-path-content"><span className="work-path-icon">{text("💼")}</span>
       <span className="work-path-kicker">{text("就労ビザ")}</span>
       <h3 data-i18n="moveWorkCareerTitle">{text(t("moveWorkCareerTitle"))}</h3>
       <p data-i18n="moveWorkCareerText">{text(t("moveWorkCareerText"))}</p></div></button></div>
    <details aria-label={t("moveStudyTermsTitle")} data-i18n-aria-label="moveStudyTermsTitle" className="simple-term-box move-term-box term-drawer"><summary className="simple-term-summary"><span className="simple-term-icon">{text("🧩")}</span>
      <h3 data-i18n="moveWorkTermsTitle">{text(t("moveWorkTermsTitle"))}</h3></summary>
     <div className="term-drawer-content"><div className="simple-term-grid"><article className="simple-term-item"><span className="simple-term-word" data-i18n="moveWorkTermBaitoName">{text(t("moveWorkTermBaitoName"))}</span>
        <p data-i18n="moveWorkTermBaitoText">{text(t("moveWorkTermBaitoText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveWorkTermSswName">{text(t("moveWorkTermSswName"))}</span>
        <p data-i18n="moveWorkTermSswText">{text(t("moveWorkTermSswText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveWorkTermWorkVisaName">{text(t("moveWorkTermWorkVisaName"))}</span>
        <p data-i18n="moveWorkTermWorkVisaText">{text(t("moveWorkTermWorkVisaText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveWorkTermPermissionName">{text(t("moveWorkTermPermissionName"))}</span>
        <p data-i18n="moveWorkTermPermissionText">{text(t("moveWorkTermPermissionText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveWorkTermResidenceName">{text(t("moveWorkTermResidenceName"))}</span>
        <p data-i18n="moveWorkTermResidenceText">{text(t("moveWorkTermResidenceText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveWorkTermResumeName">{text(t("moveWorkTermResumeName"))}</span>
        <p data-i18n="moveWorkTermResumeText">{text(t("moveWorkTermResumeText"))}</p></article></div></div></details>
    <div className={'work-path-result'+(p.workPath?'':' hidden-content')} id="workPathResult">{p.slots.work}</div></div>
   <span className="page-anchor" id="study" aria-hidden="true"></span>
   {p.notice&&<p id="institutionLinkNotice" role="status">{retiredInstitutionCopy[p.language]}</p>}
<div className={"move-choice-area"+(p.studyVisible?'':' hidden-content')} id="studyOptions"><h2 data-i18n="moveStudyTitle">{text(t("moveStudyTitle"))}</h2>
    <p className="section-text" data-i18n="moveStudyText">{text(t("moveStudyText"))}</p>
    <div className="move-choice-grid"><button className={"move-choice-card"+(p.type==="language"?' active':'')} data-study="language" type="button" onClick={()=>p.actions.study("language")}><div className="move-choice-card-media"><img alt={t("moveStudyLanguageAlt")} data-i18n-alt="moveStudyLanguageAlt" src="assets/images/move/language-path-card.webp" loading="lazy" decoding="async"/></div>
      <div className="move-choice-card-body"><h3 data-i18n="moveStudyLanguageTitle">{text(t("moveStudyLanguageTitle"))}</h3>
       <p data-i18n="moveStudyLanguageText">{text(t("moveStudyLanguageText"))}</p></div></button>
     <button className={"move-choice-card"+(p.type==="university"?' active':'')} data-study="university" type="button" onClick={()=>p.actions.study("university")}><div className="move-choice-card-media"><img alt={t("moveStudyUniversityAlt")} data-i18n-alt="moveStudyUniversityAlt" src="assets/images/move/university-path-card.webp" loading="lazy" decoding="async"/></div>
      <div className="move-choice-card-body"><h3 data-i18n="moveStudyUniversityTitle">{text(t("moveStudyUniversityTitle"))}</h3>
       <p data-i18n="moveStudyUniversityText">{text(t("moveStudyUniversityText"))}</p></div></button>
     <button className={"move-choice-card"+(p.type==="college"?' active':'')} data-study="college" type="button" onClick={()=>p.actions.study("college")}><div className="move-choice-card-media"><img alt={t("moveStudyCollegeAlt")} data-i18n-alt="moveStudyCollegeAlt" src="assets/images/move/college-path-card.webp" loading="lazy" decoding="async"/></div>
      <div className="move-choice-card-body"><h3 data-i18n="moveStudyCollegeTitle">{text(t("moveStudyCollegeTitle"))}</h3>
       <p data-i18n="moveStudyCollegeText">{text(t("moveStudyCollegeText"))}</p></div></button></div>
    <details aria-label={t("moveStudyTermsTitle")} data-i18n-aria-label="moveStudyTermsTitle" className="simple-term-box move-term-box term-drawer"><summary className="simple-term-summary"><span className="simple-term-icon">{text("🧩")}</span>
      <h3 data-i18n="moveStudyTermsTitle">{text(t("moveStudyTermsTitle"))}</h3></summary>
     <div className="term-drawer-content"><div className="simple-term-grid"><article className="simple-term-item"><span className="simple-term-word" data-i18n="moveStudyTermJlptName">{text(t("moveStudyTermJlptName"))}</span>
        <p data-i18n="moveStudyTermJlptText">{text(t("moveStudyTermJlptText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveStudyTermEjuName">{text(t("moveStudyTermEjuName"))}</span>
        <p data-i18n="moveStudyTermEjuText">{text(t("moveStudyTermEjuText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveStudyTermSenmonName">{text(t("moveStudyTermSenmonName"))}</span>
        <p data-i18n="moveStudyTermSenmonText">{text(t("moveStudyTermSenmonText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveStudyTermCoeName">{text(t("moveStudyTermCoeName"))}</span>
        <p data-i18n="moveStudyTermCoeText">{text(t("moveStudyTermCoeText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveStudyTermBachelorName">{text(t("moveStudyTermBachelorName"))}</span>
        <p data-i18n="moveStudyTermBachelorText">{text(t("moveStudyTermBachelorText"))}</p></article>
       <article className="simple-term-item"><span className="simple-term-word" data-i18n="moveStudyTermJapaneseSchoolName">{text(t("moveStudyTermJapaneseSchoolName"))}</span>
        <p data-i18n="moveStudyTermJapaneseSchoolText">{text(t("moveStudyTermJapaneseSchoolText"))}</p></article></div></div></details></div>
   <div className={"move-result"+(p.resultVisible?'':' hidden-content')} id="moveResult"><div className="move-result-header"><div><h2 data-i18n="moveResultTitle" id="resultTitle">{text(p.resultTitle)}</h2>
      <p className="section-text" data-i18n="moveResultText" id="resultText">{text(p.resultText)}</p></div>
     <button className="btn btn-secondary" data-i18n="moveBackBtn" id="backToStudyBtn" type="button" onClick={p.actions.back}>{text(t("moveBackBtn"))}</button></div>
    <div className="institution-filters" id="institutionFilters">{p.slots.filters}</div>
    <div className="institution-grid" id="institutionGrid">{p.slots.cards}</div>
    <div className="requirements-box" id="requirementsBox">{p.slots.requirements}</div></div></div></div></section>
<section className="section move-landing-section move-roadmap-section" aria-labelledby="moveRoadmapTitle"><div className="container"><div className="move-roadmap"><div className="move-roadmap-heading"><h2 id="moveRoadmapTitle"><span data-move-copy="roadmapLead">{text(landing("roadmapLead"))}</span>
     <em data-move-copy="roadmapAccent">{text(landing("roadmapAccent"))}</em>
     <span data-move-copy="roadmapRest">{text(landing("roadmapRest"))}</span></h2>
    <p data-move-copy="roadmapNote">{text(landing("roadmapNote"))}</p></div>
   <ol className="move-roadmap-steps"><li><a href="#goalOptions"><span className="move-step-number" aria-hidden="true">{"01"}</span>
      <span className="move-step-card move-step-goal"><svg className="move-step-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 9a9 9 0 1 1-5.5-5.5M15.5 10a4 4 0 1 1-1.5-1.5M12 12l9-9M17 3h4v4"></path></svg>
       <span className="move-step-copy"><strong data-move-copy="stepGoal">{text(landing("stepGoal"))}</strong>
        <small data-move-copy="stepGoalNote">{text(landing("stepGoalNote"))}</small></span></span></a>
     <svg className="move-step-connector" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 8C30 8 28 24 56 24S80 17 100 17"></path>
      <circle cx="56" cy="24" r="3"></circle></svg></li>
    <li><a href="guide.html"><span className="move-step-number" aria-hidden="true">{"02"}</span>
      <span className="move-step-card move-step-rules"><svg className="move-step-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8M8 17h6"></path></svg>
       <span className="move-step-copy"><strong data-move-copy="stepRules">{text(landing("stepRules"))}</strong>
        <small data-move-copy="stepRulesNote">{text(landing("stepRulesNote"))}</small></span></span></a>
     <svg className="move-step-connector" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 8C30 8 28 24 56 24S80 17 100 17"></path>
      <circle cx="56" cy="24" r="3"></circle></svg></li>
    <li><a href="personal-route.html"><span className="move-step-number" aria-hidden="true">{"03"}</span>
      <span className="move-step-card move-step-prepare"><svg className="move-step-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="7" width="18" height="14" rx="2"></rect>
        <path d="M8 7V4h8v3M3 12c6 3 12 3 18 0M10 13v3h4v-3"></path></svg>
       <span className="move-step-copy"><strong data-move-copy="stepPrepare">{text(landing("stepPrepare"))}</strong>
        <small data-move-copy="stepPrepareNote">{text(landing("stepPrepareNote"))}</small></span></span></a>
     <svg className="move-step-connector" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 8C30 8 28 24 56 24S80 17 100 17"></path>
      <circle cx="56" cy="24" r="3"></circle></svg></li>
    <li><a href="#student-life"><span className="move-step-number" aria-hidden="true">{"04"}</span>
      <span className="move-step-card move-step-arrive"><svg className="move-step-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m17.8 8.6 3.1-3.1a2.1 2.1 0 0 0-3-3l-3.1 3.1-10.3-2L2 5.5l8.6 4.6-4.3 4.3-2.8-.4L2 15.5l4.5 2 2 4.5 1.5-1.5-.4-2.8 4.3-4.3 4.6 8.6 1.9-2.5-2-10.9Z"></path></svg>
       <span className="move-step-copy"><strong data-move-copy="stepArrive">{text(landing("stepArrive"))}</strong>
        <small data-move-copy="stepArriveNote">{text(landing("stepArriveNote"))}</small></span></span></a></li></ol></div></div></section>
<section className="section student-life-section move-landing-section" id="student-life" aria-labelledby="moveArrivalTitle"><div className="container"><div className="move-section-heading"><div><p className="move-kicker" data-move-copy="arrivalEyebrow">{text(landing("arrivalEyebrow"))}</p>
    <h2 id="moveArrivalTitle" data-move-copy="arrivalTitle">{text(landing("arrivalTitle"))}</h2></div>
   <p data-move-copy="arrivalNote">{text(landing("arrivalNote"))}</p></div>
  <div className="student-life-collapsible"><div className="move-arrival-grid"><article className="move-arrival-preview" aria-labelledby="moveChecklistTitle"><div className="move-preview-heading"><h3 id="moveChecklistTitle" data-move-copy="checklistTitle">{text(landing("checklistTitle"))}</h3>
      <span className="move-preview-badge" data-move-copy="checklistBadge">{text(landing("checklistBadge"))}</span></div>
     <p data-move-copy="checklistNote">{text(landing("checklistNote"))}</p>
     <div className="move-quick-checks"><label><input type="checkbox" data-move-arrival="zairyu-card" checked={p.done.includes("zairyu-card")} disabled={!arrivalItems.some(item=>item.id==="zairyu-card")} onChange={event=>p.actions.arrival("zairyu-card",event.currentTarget.checked)}/>
       <span data-move-copy="checkResidence">{text(landing("checkResidence"))}</span></label>
      <label><input type="checkbox" data-move-arrival="address-registration" checked={p.done.includes("address-registration")} disabled={!arrivalItems.some(item=>item.id==="address-registration")} onChange={event=>p.actions.arrival("address-registration",event.currentTarget.checked)}/>
       <span data-move-copy="checkAddress">{text(landing("checkAddress"))}</span></label>
      <label><input type="checkbox" data-move-arrival="health-insurance" checked={p.done.includes("health-insurance")} disabled={!arrivalItems.some(item=>item.id==="health-insurance")} onChange={event=>p.actions.arrival("health-insurance",event.currentTarget.checked)}/>
       <span data-move-copy="checkInsurance">{text(landing("checkInsurance"))}</span></label>
      <label><input type="checkbox" data-move-arrival="phone-bank" checked={p.done.includes("phone-bank")} disabled={!arrivalItems.some(item=>item.id==="phone-bank")} onChange={event=>p.actions.arrival("phone-bank",event.currentTarget.checked)}/>
       <span data-move-copy="checkPhoneBank">{text(landing("checkPhoneBank"))}</span></label></div>
     <p className="move-checklist-status" aria-live="polite"><span data-move-copy="fullProgress">{text(landing("fullProgress"))}</span>
      <span id="moveArrivalProgress">{arrivalItems.filter(item=>p.done.includes(item.id)).length}{' / '}{arrivalItems.length}</span></p></article>
    <aside className="move-arrival-aside"><span className="move-arrival-jp" lang="ja" aria-hidden="true">{"新しい暮らし"}</span>
     <h3 data-move-copy="arrivalAsideTitle">{text(landing("arrivalAsideTitle"))}</h3>
     <p data-move-copy="arrivalAsideText">{text(landing("arrivalAsideText"))}</p>
     <button aria-controls="studentLifePanel" aria-expanded={p.studentOpen} className="student-life-main-toggle move-arrival-open" id="studentLifeToggle" type="button" aria-label={`${(student.toggleTitle as string)||student.title}: ${p.studentOpen?student.toggleClose:student.toggleOpen}`} onClick={p.actions.toggleStudent}><span className="site-sr-only" id="studentLifeToggleText">{text((student.toggleTitle as string)||student.title)}</span>
      <span className="student-life-toggle-action" id="studentLifeToggleAction">{text(landing(p.studentOpen?'closeChecklist':'openChecklist'))}</span>
      <span aria-hidden="true">{"↗"}</span></button></aside></div>
   <div className={"student-life-collapsible-panel"+(p.studentOpen?'':' hidden-content')} id="studentLifePanel" tabIndex={-1}><div className="student-life-intro"><h2 data-i18n="studentLifeTitle" id="studentLifeTitle">{text(student.title)}</h2>
     <p className="section-text" data-i18n="studentLifeText" id="studentLifeText">{text(student.text)}</p></div>
    <div className="arrival-checklist-box" id="arrivalChecklistBox">{p.slots.arrival}</div>
    <div aria-label={student.tabsLabel} className="student-life-tabs" data-i18n-aria-label="studentLifeTabsAria" id="studentLifeTabs"><button className={'student-life-tab'+(p.tab==="arrival"?' active':'')} data-i18n="studentTabArrival" data-student-tab="arrival" type="button" onClick={()=>p.actions.studentTab("arrival")}>{text(student.tabs["arrival"])}</button>
     <button className={'student-life-tab'+(p.tab==="cityhall"?' active':'')} data-i18n="studentTabCityhall" data-student-tab="cityhall" type="button" onClick={()=>p.actions.studentTab("cityhall")}>{text(student.tabs["cityhall"])}</button>
     <button className={'student-life-tab'+(p.tab==="workpermit"?' active':'')} data-i18n="studentTabWorkpermit" data-student-tab="workpermit" type="button" onClick={()=>p.actions.studentTab("workpermit")}>{text(student.tabs["workpermit"])}</button>
     <button className={'student-life-tab'+(p.tab==="mynumber"?' active':'')} data-i18n="studentTabMynumber" data-student-tab="mynumber" type="button" onClick={()=>p.actions.studentTab("mynumber")}>{text(student.tabs["mynumber"])}</button>
     <button className={'student-life-tab'+(p.tab==="pension"?' active':'')} data-i18n="studentTabPension" data-student-tab="pension" type="button" onClick={()=>p.actions.studentTab("pension")}>{text(student.tabs["pension"])}</button>
     <button className={'student-life-tab'+(p.tab==="parttime"?' active':'')} data-i18n="studentTabParttime" data-student-tab="parttime" type="button" onClick={()=>p.actions.studentTab("parttime")}>{text(student.tabs["parttime"])}</button>
     <button className={'student-life-tab'+(p.tab==="housing"?' active':'')} data-i18n="studentTabHousing" data-student-tab="housing" type="button" onClick={()=>p.actions.studentTab("housing")}>{text(student.tabs["housing"])}</button>
     <button className={'student-life-tab'+(p.tab==="useful"?' active':'')} data-i18n="studentTabUseful" data-student-tab="useful" type="button" onClick={()=>p.actions.studentTab("useful")}>{text(student.tabs["useful"])}</button></div>
    <div className="student-life-content" id="studentLifeContent">{p.slots.student}</div></div></div></div></section>
<section className="section move-landing-section move-video-section" aria-labelledby="moveVideoTitle"><div className="container"><div className="move-video-banner"><div><p className="move-kicker" data-move-copy="videoEyebrow">{text(landing("videoEyebrow"))}</p>
    <h2 id="moveVideoTitle" data-move-copy="videoTitle">{text(landing("videoTitle"))}</h2>
    <p data-move-copy="videoText">{text(landing("videoText"))}</p>
    <a className="btn btn-primary" href="videos.html"><span data-move-copy="videoAction">{text(landing("videoAction"))}</span>
     <span aria-hidden="true">{"→"}</span></a></div>
   <a className="move-video-art" href="videos.html?topic=move" aria-labelledby="moveVideoCaption"><span className="move-video-play" aria-hidden="true">{"▶"}</span>
    <span id="moveVideoCaption" data-move-copy="videoCaption">{text(landing("videoCaption"))}</span></a></div></div></section>
<section className="section move-trust-section move-landing-section" aria-labelledby="moveTrustTitle"><div className="container"><details className="ui-source-note"><summary data-i18n="uiOfficialSources">{text(t("uiOfficialSources"))}</summary>
   <div className="move-trust-card"><div className="move-trust-copy"><span className="move-trust-eyebrow" data-i18n="moveTrustEyebrow">{text(t("moveTrustEyebrow"))}</span>
     <h2 id="moveTrustTitle" data-i18n="moveTrustTitle">{text(t("moveTrustTitle"))}</h2>
     <p data-i18n="moveTrustText">{text(t("moveTrustText"))}</p>
     <p className="move-trust-updated"><span data-i18n="moveTrustUpdatedLabel">{text(t("moveTrustUpdatedLabel"))}</span>
      <time dateTime="2026-08-15" data-i18n="moveTrustDate">{text(t("moveTrustDate"))}</time></p></div>
    <div className="move-trust-links" aria-label={t("moveTrustLinksAria")} data-i18n-aria-label="moveTrustLinksAria"><a href="https://www.moj.go.jp/isa/applications/status/student.html" target="_blank" rel="noopener noreferrer" data-i18n="moveTrustVisaLink">{text(t("moveTrustVisaLink"))}</a>
     <a href="https://www.jasso.go.jp/en/ryugaku/scholarship_j/kokuhi.html" target="_blank" rel="noopener noreferrer" data-i18n="moveTrustMextLink">{text(t("moveTrustMextLink"))}</a>
     <a href="https://www.jasso.go.jp/en/ryugaku/scholarship_j/" target="_blank" rel="noopener noreferrer" data-i18n="moveTrustJassoLink">{text(t("moveTrustJassoLink"))}</a></div>
    <p className="move-trust-disclaimer" data-i18n="moveTrustDisclaimer">{text(t("moveTrustDisclaimer"))}</p></div></details></div></section>
</>;
}
