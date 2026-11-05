import type {Language} from '../../frontend/route/languages';
import type {DatesFixture} from './journey-dates-cases.js';
import type {SchoolInquiryDraft} from '../../frontend/route/school-inquiry-model';
export interface InquiryFixture extends DatesFixture {w:DatesFixture['w'] & {JSGSchoolInquiry:{build:(state:unknown,answers:unknown,language:unknown)=>SchoolInquiryDraft|null;mount:(section:HTMLElement,read:()=>unknown,answers:unknown,language:Language)=>unknown}}}
export function inquiryFixture(kind:string,language:Language):Promise<InquiryFixture>;
export function inquirySnapshot(ctx:InquiryFixture):{exists:boolean;htmlHash:string;hidden:boolean|null;open:boolean|null;selected:string|null;letter:string|null;status:string|null;href:string|null;buttonDisabled:boolean|null};
export function inquirySemantic(node:Node|null):unknown;
export function closeInquiryFixtures():void;
export function inquiryTick():Promise<void>;
