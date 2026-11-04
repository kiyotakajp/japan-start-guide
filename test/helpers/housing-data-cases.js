export function housingDataCases(data){
 const rows=[];
 const add=(family,input,result)=>rows.push({family,input,result});
 for(const value of [undefined,null,'',' ',0,1,-1,1.5,100000000,100000001,Infinity,NaN,'1','1.0','1.2','1e3','0x10',true,false,[],{}])add('money',String(value),data.money(value));
 const cities=[undefined,null,'',' Kyoto ','kyoto','Tokyo','Fukuoka','Okinawa','Kumamoto','constructor','__proto__','Kyoto / Tokyo',...data.cities];
 for(const city of cities){add('cityKey',String(city),data.cityKey(city));for(const school of ['', 'ISI Japanese Language School','Other school'])add('get',[String(city),school],data.get(city,school));}
 const plans=[];
 for(const type of ['apartment','share','dorm','travel','other',undefined])for(const rent of [undefined,null,'',0,1,50000,60000,100000000,-1,1.5,'1e3'])for(const city of ['Kyoto','Tokyo','Okinawa','Tsukuba']){
  const input={type,rent,city,school:'Other school'},plan=data.planning(input);add('planning',input,plan);if(plan&&rent===50000)plans.push(plan);
 }
 const costs={rent:50000,utilities:8000,management:5000,fees:90000,deposit:50000};
 for(const months of [-1,0,1,1.5,12,24,72,73,'12',null,'']){
  add('calculate',{months},data.calculate({months,...costs}));
  for(const key of Object.keys(costs))for(const value of [undefined,null,'',0,-1,1.5,100000001])add('calculate-missing',{months,key,value},data.calculate({months,...costs,[key]:value}));
  for(const plan of plans)add('planningTotal',{months,type:plan.type,city:plan.sources[0]?.name},data.planningTotal(plan,months));
 }
 for(const city of ['Kyoto','Tokyo','Okinawa','Tsukuba'])for(const housing of ['apartment','share','dorm'])for(const rent of [0,1,68800,129100,'68800','bad'])for(const id of ['kyoto-apartment','tokyo-apartment','kyoto-share','kyoto-isi-dorm','unknown'])add('reference',{city,housing,rent,id},data.reference({id,rent,url:'javascript:ignored'},{city,housing,rent}));
 return rows;
}
export function stableHousingValue(value){if(Array.isArray(value))return value.map(stableHousingValue);if(value!==null&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableHousingValue(value[key])]));return value;}
