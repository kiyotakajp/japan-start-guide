import type {Language} from '../../frontend/lib/preferences';
import type {HousingGuideApi,HousingGuideBinding,HousingApplication} from '../../frontend/housing/contract';
export const housingGuideKinds:readonly string[];
export function configureHousingGuide(window:Window & typeof globalThis & {JSGHousingGuide:HousingGuideApi},host:HTMLElement,kind:string,language:Language):{controller:HousingGuideBinding|null;calls:HousingApplication[]};
export function housingGuideSemantic(node:Node):unknown;
