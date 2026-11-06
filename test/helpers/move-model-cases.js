/** These cases contain inputs only. Every expected answer is obtained from
 * the independently retained native implementation, not the new TS model. */
export const moveTypes=['language','university','college'];
export const moveLanguages=['ru','en','jp'];
export const emptyMoveFilters=()=>({search:'',teaching:'all',advancedOpen:false,englishHelpOpen:false,city:'all',field:[],level:[],extra:[],sort:'default'});
export function moveFilterCases(model,type){
 const cases=[emptyMoveFilters()];
 const add=value=>cases.push({...emptyMoveFilters(),...value});
 const cities=['all','hokkaido','oita','beppu','unknown-city',...model.getAvailableCityOptions(type).map(city=>city.value)];
 for(const city of new Set(cities))for(const teaching of ['all','japanese','english','both']){
  add({city,teaching});
  for(const sort of ['name','priceAsc','priceDesc'])add({city,teaching,sort});
 }
 for(const search of ['ISI','Kyoto','Tokyo','IT','AI','JLPT','N1','N2','N3','N4','N5','design','business','Global','International','京都','大阪','Токио','  kyoto  ','<img src=x>','not-a-school']){
  for(const teaching of ['all','japanese','english','both'])add({search,teaching});
 }
 for(const [group,options]of [['field',model.institutionFieldFilters[type]],['level',model.institutionLevelFilters],['extra',model.institutionExtraFilters]]){
  for(const option of options)add({[group]:[option.value]});
  for(let index=1;index<options.length;index++)add({[group]:[options[index-1].value,options[index].value]});
  add({[group]:options.map(option=>option.value)});
 }
 add({field:model.institutionFieldFilters[type].slice(0,2).map(x=>x.value),level:['n2','n3'],extra:model.institutionExtraFilters.map(x=>x.value),sort:'priceDesc'});
 return cases;
}

export function moveModelPacket(model,ports){
 const packet={languages:[]};
 for(const language of moveLanguages){
  ports.setLanguage(language);
  const frame={language,types:[],work:[],costs:[],requirements:[],keywords:[],cities:[]};
  for(const type of moveTypes){
   ports.setState(emptyMoveFilters());ports.setContext({path:type});
   const schools=model.data[type].institutions;
   const item={type,title:model.getMoveResultTitleKey(type),text:model.getMoveResultTextKey(type),label:model.getInstitutionTypeLabel(type),requirements:model.getLocalizedRequirements(type),glossary:model.getStudyGlossary(type),cities:model.getAvailableCityOptions(type),schools:[],filters:[],contexts:[]};
   for(const [index,school]of schools.entries()){
    const listed={...school,originalIndex:index};
    item.schools.push({school,view:model.getLocalizedInstitution(school),annual:model.getAnnualStudyCost(type,school),search:model.getInstitutionSearchText(school),languages:moveLanguages.map(lang=>model.getInstitutionSearchTextForLanguage(school,lang)),languageText:model.institutionLanguageText(school),programmes:model.getInstitutionEnglishPrograms(type,listed),matchedProgrammes:model.getInstitutionEnglishPrograms(type,listed,{...emptyMoveFilters(),teaching:'english',city:'kyoto',field:['it'],search:'global'},true)});
   }
   for(const state of moveFilterCases(model,type)){
    ports.setState(state);
    item.filters.push({state,schools:model.getFilteredInstitutions(type)});
   }
   for(const path of ['all','language','college','university','language-college','language-university','study-work'])for(const teaching of ['all','japanese','english','both']){
    ports.setContext({path,city:'kyoto',teaching});ports.setState({...emptyMoveFilters(),city:'kyoto',teaching});
    item.contexts.push({path,teaching,context:model.currentStudyContext(),languagePreparation:model.isLanguagePreparation(type),englishMode:model.institutionEnglishMode(type),schools:model.getFilteredInstitutions(type)});
   }
   frame.types.push(item);
  }
  for(const path of ['baito','ssw','career'])frame.work.push({path,data:model.getLocalizedWorkPathData(path),glossary:model.getWorkGlossary(path)});
  for(const value of [undefined,null,'','unknown','¥0','¥1','¥800,000','¥500,000–¥1,000,000','¥25,000 / week','¥25,000 / неделя','¥25,000 / 週間','¥100,000 / 3 months','¥100,000 / 3 месяца','¥100,000 / 3か月','¥50,000 / month','¥50,000 / месяц','¥50,000 / 月'])frame.costs.push({value,cost:model.parseInstitutionCostValue(value),city:model.getPrimaryInstitutionCity(value)});
  const requirements=[...new Set(moveTypes.flatMap(type=>model.data[type].requirements.items)),null,undefined,'','unrecognized requirement'];
  for(const requirement of requirements)frame.requirements.push({requirement,info:model.getRequirementInfo(requirement),title:typeof requirement==='string'?model.getLocalizedRequirementTitle(requirement):null});
  for(const text of ['IT','University','Digital IT','AI','training','AI / IT','N1','N10','N2 / N3','JLPT N2','JLPT N20'])for(const keywords of [['it'],['ai'],['n1'],['n2'],['n3'],['n2','n3']])frame.keywords.push({text,keywords,match:model.institutionTextMatchesKeywords(text,keywords)});
  for(const city of ['Tokyo','Kyoto','Osaka','Hiroshima','Sapporo','Beppu','Fukuoka','unknown'])frame.cities.push({city,label:model.institutionCityLabel(city),matches:['all','hokkaido','oita','kyoto','beppu'].map(selected=>model.institutionProgrammeCityMatches(city,selected))});
  packet.languages.push(frame);
 }
 return packet;
}

/** Preserve undefined and non-finite prices as values, not dropped JSON fields. */
export function movePacketJSON(value){return JSON.stringify(value,(_key,item)=>item===undefined?{$moveValue:'undefined'}:typeof item==='number'&&!Number.isFinite(item)?{$moveValue:String(item)}:item);}
