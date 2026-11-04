const cities=new Set(['tokyo','kyoto','osaka','fukuoka','sapporo','okinawa','nara','kanazawa','hiroshima','hakone']);
export function accountCityPhoto(city:unknown){
  const key=typeof city==='string'?city.trim().toLowerCase():'';
  return cities.has(key)?{src:`assets/images/travel/${key}-card.webp`,width:1200,height:800}:null;
}
export function accountStepStates(completed:readonly (boolean|undefined)[]){
  const next=completed.findIndex(value=>value===false);
  return completed.map((value,index)=>({label:value?'✓':String(index+1).padStart(2,'0'),state:value?'done':index===next?'next':'pending'}));
}
