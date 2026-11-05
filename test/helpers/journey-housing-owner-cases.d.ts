export function housingOwnerTick():Promise<void>;
export function housingOwnerFixture(language:'ru'|'en'|'jp'):Promise<{d:Document;errors:unknown[];unmount:()=>void;page:(name:string)=>void;change:(selector:string,value:string)=>void;click:(selector:string)=>void;snapshot:(step:string)=>Record<string,unknown>}>;
export function closeHousingOwnerFixtures():void;
