import { z } from 'zod';
import { workChoiceSchema, workPathId } from './WorkPathPicker';
import { sectorChoiceSchema, sectorIds } from './WorkSectorPicker';

const source = z.tuple([z.string(), z.string().url().refine(value => {
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
})]);
const path = z.tuple([z.string(), z.string(), z.array(z.string()), z.array(z.string())]);
const copySchema = z.object({
  heading: z.string(), choose: z.string(), other: z.string(), compare: z.string(),
  requirements: z.string(), search: z.string(), steps: z.string(), documents: z.string(),
  offer: z.string(), more: z.string(), checked: z.string(), note: z.string(),
  language: z.string(), sswLanguage: z.string(), lower: z.string(), noDegree: z.string(),
  family: z.string(), allSectors: z.string(), suggestedDegree: z.string(),
  suggestedPractical: z.string(), city: z.string(), anyCity: z.string(), abroad: z.string(),
  sswSearch: z.string(), hello: z.string(), jetro: z.string(), board: z.string(),
  docText: z.string(), process: z.string(), offerText: z.string(), safety: z.string(),
  moreText: z.string(), sectorQuestion: z.tuple([z.string(), z.string()]),
  paths: z.object({ company: path, ssw: path, transfer: path, hsp: path, baito: path }),
});
const workSector = z.enum(['undecided', ...sectorIds, 'other']);
export const workGuideSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), checked: z.string(), copy: copySchema,
  sources: z.record(z.string(), source),
  value: z.object({ workTarget: z.enum(['undecided', 'company', 'ssw', 'transfer', 'hsp', 'baito']), workSector }),
  profile: z.object({ education: z.string(), japanese: z.string(), companions: z.string(), city: z.string() }),
  paths: workChoiceSchema, sectors: sectorChoiceSchema,
  overview: z.string(), fieldHeading: z.string(),
  searchCity: z.string().optional(),
  excludeTargets: z.array(workPathId), externalSectorPicker: z.boolean(),
  sectorOptions: z.array(z.tuple([workSector, z.string()])),
}).superRefine((data, ctx) => {
  const required = ['company', 'statuses', 'ssw', 'tests', 'hsp', 'hspQa', 'baito',
    'contract', 'hello', 'foreign', 'jetro', 'career', 'daijob', 'procedure', 'conditions'];
  if (required.some(key => !data.sources[key])) ctx.addIssue({ code: 'custom', message: 'Missing work guide source' });
  if (new Set(data.paths.items.map(item => item.id)).size !== data.paths.items.length || data.paths.items.length !== 5) {
    ctx.addIssue({ code: 'custom', message: 'Work guide needs five unique paths' });
  }
  if (new Set(data.sectorOptions.map(([id]) => id)).size !== data.sectorOptions.length ||
      !data.sectorOptions.some(([id]) => id === data.value.workSector)) {
    ctx.addIssue({ code: 'custom', message: 'Invalid work sector options' });
  }
  for (const link of [...data.paths.glossarySources, ...data.paths.items.flatMap(item => item.sources)]) {
    const url = new URL(link.url);
    if (url.username || url.password) ctx.addIssue({ code: 'custom', message: 'Credential-bearing work source' });
  }
});
export type WorkGuideData = z.infer<typeof workGuideSchema>;
export type WorkGuidePatch = { workTarget: z.infer<typeof workPathId>; workSector: string } | { workSector: string };
export interface WorkGuideActions { editable: () => boolean; onChange: (value: WorkGuidePatch) => void }
export const workGuideParts = ['heading', 'reviewed', 'note', 'requirements', 'other', 'search', 'documents', 'offer', 'more', 'steps'] as const;
export type WorkGuidePart = typeof workGuideParts[number];
export type WorkGuideSlots = Record<WorkGuidePart, HTMLElement>;
export interface WorkGuideView { key: string; host: HTMLElement; slots: WorkGuideSlots; attach:Record<WorkGuidePart,(node:HTMLElement|null)=>void>;data: WorkGuideData; disabled: boolean; suppressed?:readonly WorkGuidePart[];onChange: (value: WorkGuidePatch) => void }

/** The work plan repeats these same cautions outside the folded guide. Keep
 * that projection on the canonical guide data, not cloned rendered DOM. */
export function workGuideCautions(data:WorkGuideData):string[]{
  const {cautions}=workGuideView(data);
  return [...(cautions.company===null?[]:[cautions.company]),...cautions.field,...(cautions.family===null?[]:[cautions.family])];
}

const cities = {
  ru: { tokyo: 'Токио', osaka: 'Осака', kyoto: 'Киото', fukuoka: 'Фукуока', sapporo: 'Саппоро', okinawa: 'Окинава' },
  en: { tokyo: 'Tokyo', osaka: 'Osaka', kyoto: 'Kyoto', fukuoka: 'Fukuoka', sapporo: 'Sapporo', okinawa: 'Okinawa' },
  jp: { tokyo: '東京', osaka: '大阪', kyoto: '京都', fukuoka: '福岡', sapporo: '札幌', okinawa: '沖縄' },
} as const;
const guideTitles = {
  ru: ['Где искать работу: памятка', 'Как подготовить японское резюме', 'Что проверить в договоре'],
  en: ['Job-search guide', 'Preparing a Japanese CV', 'Check employment terms'],
  jp: ['仕事探しのガイド', '日本の応募書類を準備', '雇用条件を確認'],
} as const;
const sourceKeys = {
  company: ['company'], ssw: ['ssw', 'tests'], transfer: ['company', 'statuses'],
  hsp: ['hsp', 'hspQa'], baito: ['baito'],
} as const;

/** Readonly projection of the existing editorial content, not an eligibility rule. */
export function workGuideView(data: WorkGuideData) {
  const { copy: c, value, profile, language } = data;
  const chosen = value.workTarget === 'undecided' ? null : c.paths[value.workTarget];
  const field=data.sectors.groups.flatMap(group=>group.items).find(item=>item.id===value.workSector);
  const recommended = ['unknown', 'other', 'studying'].includes(profile.education) ? null :
    ['bachelor', 'master'].includes(profile.education) ? 'company' : 'ssw';
  const city = Object.entries(cities[language]).find(([id]) => id === profile.city)?.[1];
  const boards: readonly (readonly [string, string])[] = value.workTarget === 'ssw' ?
    [['contract', c.sswSearch], ['hello', c.hello], ['foreign', c.hello]] : value.workTarget === 'baito' ?
      [['baito', c.paths.baito[3][1] ?? ''], ['hello', c.hello], ['foreign', c.hello]] :
      [['jetro', c.jetro], ['career', c.board], ['daijob', c.board], ['hello', c.hello]];
  return {
    chosen, recommended, boards, city: data.searchCity ?? (city ? c.city.replace('{city}', city) : c.anyCity),
    advice: value.workTarget === 'ssw' ? c.sswLanguage : value.workTarget === 'baito' ? c.paths.baito[2][0] ?? '' : c.language,
    sources: value.workTarget === 'undecided' ? [] : sourceKeys[value.workTarget],
    explanation: data.paths.items.find(item => item.id === value.workTarget),
    field,
    cautions:{
      company:chosen&&value.workTarget==='company'&&!['bachelor','master'].includes(profile.education)?c.noDegree:null,
      field:chosen&&value.workTarget==='ssw'?(field?.paragraphs.filter(line=>line.caution).map(line=>line.text)??[]):[],
      family:chosen&&value.workTarget==='ssw'&&['partner','family'].includes(profile.companions)?c.family:null,
    },
    guideTitles: guideTitles[language],
  };
}
