import {readTravelCatalogue} from './catalogue';
interface CatalogueHost {JSGTravelCatalogue?:{read:typeof readTravelCatalogue}}
const host=window as unknown as CatalogueHost;
if(host.JSGTravelCatalogue && host.JSGTravelCatalogue.read!==readTravelCatalogue)throw Error('A different travel catalogue is already installed');
host.JSGTravelCatalogue??=Object.freeze({read:readTravelCatalogue});
