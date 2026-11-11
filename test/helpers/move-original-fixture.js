import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runInContext} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';

const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const scripts=await Promise.all([
 'assets/js/move-detail-copy.js','assets/js/guide-catalog.js',
 'assets/js/institution-data.js','assets/js/college-data.js',
 'assets/js/school-profiles.js','assets/js/english-programs.js',
 'dist/client/assets/study-context.js'
].map(read));
const html=await read('move.html');
const source=await read('test/helpers/move-native-source.txt');
const guideScripts=await Promise.all(['dist/client/assets/route-languages.js','assets/js/work-explorer.js','assets/js/work-guide.js'].map(read));
// Match the pinned LF source fingerprint on Windows and Unix checkouts alike.
export const moveOriginalSourceHash=createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex');
export const moveModelFunctions=[
 'getFallbackStudyCost','getAnnualStudyCost','getPrimaryInstitutionCity',
 'getMoveResultTitleKey','getMoveResultTextKey','getInstitutionTypeLabel',
 'getRequirementInfo','getLocalizedRequirementTitle','getGenericRequirementBullets',
 'getLocalizedRequirements','getGenericInstitutionEntrance','getLocalizedInstitution',
 'getInstitutionSearchTextForLanguage','getInstitutionSearchText','institutionMatchesKeywords',
 'institutionTextMatchesKeywords','institutionMatchesCity','institutionLanguageText',
 'institutionCityLabel','institutionProgrammeCityMatches','getAvailableCityOptions',
 'getInstitutionEnglishPrograms','parseInstitutionCostValue','getFilteredInstitutions',
 'getWorkGlossary','getStudyGlossary','getLocalizedWorkPathData'
];

/** Independent, frozen native implementation. Never shipped to the browser.
 * Its complete controller runs against the real catalogue/profile services;
 * only browser layout, translation lookup and forbidden network are test ports. */
export function originalMoveFixture(initialLanguage='ru',{guide=false}={}){
 const errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error));
 const dom=new JSDOM(html,{url:'https://guide.example/move.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console});
 const w=dom.window,context=dom.getInternalVMContext();let language=initialLanguage;
 w.HTMLElement.prototype.scrollIntoView=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){if(this.open){this.open=false;this.dispatchEvent(new w.Event('close'));}};
 w.fetch=()=>{throw Error('The original move model must not make network requests');};
 w.appI18n={t:key=>key,getLanguage:()=>language};
 for(const script of scripts)runInContext(script,context);
 if(guide)for(const script of guideScripts)runInContext(script,context);
 runInContext(source,context,{filename:'move-native-source.txt'});
 const native=runInContext(`({
  ${moveModelFunctions.join(',')},
  data:moveData,institutionFieldFilters,institutionLevelFilters,institutionExtraFilters,
  currentStudyContext,isLanguagePreparation,institutionEnglishMode,studyContextCopy,
  setState(value){Object.assign(institutionFilterState,value);},
  setContext(value){institutionContext=JSGStudyContext.normalize(value);},
  editorial:{workPathData,workPathDataByLang,workStaticText,workGlossaryByLang,
   requirementI18nByLang,institutionI18n,institutionFilterText,institutionFieldFilters,
   institutionLevelFilters,institutionExtraFilters,institutionExplorerText,
   studyGlossaryByLang,studentLifeDataByLang,studentLifeStaticText,arrivalChecklistDataByLang}
 })`,context);
 const ui=runInContext(`({
  requirements(type){renderInstitutions(type);return requirementsBox.innerHTML;},
  filters(type){renderInstitutionFilters(type,getFilteredInstitutions(type).length);return institutionFilters.innerHTML;},
  cards(type){renderInstitutionCards(type,getFilteredInstitutions(type));return institutionGrid.innerHTML;},
  details(type,index){openInstitutionDetails(type,{...moveData[type].institutions[index],originalIndex:index});return getInstitutionDialog().innerHTML;},
  work(path){renderWorkPath(path);return workPathResult.innerHTML;},
  student(tab){renderStudentLifeContent(tab);return document.getElementById('studentLifeContent').innerHTML;},
  arrival(done){localStorage.setItem(arrivalChecklistStorageKey,JSON.stringify(done));renderArrivalChecklist();return document.getElementById('arrivalChecklistBox').innerHTML;}
 })`,context);
 return {window:w,model:native,ui,errors,setState:native.setState,setContext:native.setContext,setLanguage(value){language=value;},close(){w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();}};
}
