import { z } from 'zod';
import type { Language } from '../lib/i18n';
import type { VideoCopyKey } from './copy';

export const videoTopics = ['move', 'study', 'money', 'housing', 'work', 'travel', 'life'] as const;
export const videoFilters = ['all', ...videoTopics] as const;
export type VideoTopic = typeof videoTopics[number];
export type VideoFilter = typeof videoFilters[number];
// Preserve the existing client destinations, including the account's tasks alias.
export const videoNextSteps = { study: 'move.html#study', move: 'move.html', work: 'move.html#work', travel: 'travel.html', budget: 'account.html#budget', preparation: 'account.html#tasks' } as const;
export const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const chapter = z.object({ seconds: z.number().int().min(0).max(86400), title: z.string().max(80) });
const translation = z.object({ question: z.string().max(180), title: z.string().max(180), summary: z.string().max(700), chapterTitles: z.array(z.string().max(80)).max(12) });
export const videoItemSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/), videoId: z.string().regex(videoIdPattern),
  question: z.string().max(180), title: z.string().max(180), summary: z.string().max(700),
  topic: z.enum(videoTopics), nextStep: z.enum(['study','move','work','travel','budget','preparation']),
  publishedOn: z.iso.date(), chapters: z.array(chapter).max(12), published: z.boolean().optional(),
  translations: z.object({ en: translation.optional(), jp: translation.optional() }).optional(),
});
export type VideoItem = z.infer<typeof videoItemSchema>;
export interface VideoView extends Omit<VideoItem, 'translations'> { contentLanguage: 'ru' | 'en' | 'ja' }

export function videoCatalogue(payload: unknown, sort = true): VideoItem[] {
  // The server can return its bounded overrides plus the built-in seed entries.
  const source = z.object({ items: z.array(z.unknown()).max(1000) }).parse(payload);
  const items = source.items.flatMap(item => { const value = videoItemSchema.safeParse(item); return value.success ? [value.data] : []; });
  // Duplicate identities must not give two cards authority over one saved/editor record.
  const unique = [...new Map(items.map(item => [item.id, item])).values()];
  return sort ? unique.sort((a,b) => b.publishedOn.localeCompare(a.publishedOn) || a.id.localeCompare(b.id)) : unique;
}
export function localizedVideo(item: VideoItem, language: Language): VideoView {
  const pack = language !== 'ru' ? item.translations?.[language] : undefined;
  if (!pack) return { ...item, contentLanguage: 'ru' };
  return { ...item, ...pack, contentLanguage: language === 'jp' ? 'ja' : language,
    chapters: item.chapters.map((value,index) => ({ ...value, title: pack.chapterTitles[index] || value.title })) };
}
export function filterVideos(items: readonly VideoItem[], filter: VideoFilter, search: string, topicLabel: (topic: VideoTopic) => string): VideoItem[] {
  const terms = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return items.filter(item => (filter === 'all' || filter === item.topic) && terms.every(term => [item,...Object.values(item.translations || {})].some(view => Boolean(view && `${view.question} ${view.title} ${view.summary} ${topicLabel(item.topic)}`.toLocaleLowerCase().includes(term)))));
}
export const videoTimestamp = (seconds: number): string => seconds >= 3600 ? `${Math.floor(seconds/3600)}:${String(Math.floor(seconds/60)%60).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}` : `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
export const videoWatchUrl = (item: Pick<VideoItem,'videoId'>, start = 0): string => `https://www.youtube.com/watch?v=${item.videoId}${start ? `&t=${start}s` : ''}`;
export function parseVideoUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    let id: string | null | undefined;
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) id = url.pathname === '/watch' ? url.searchParams.get('v') : /^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)?.[2];
    return id && videoIdPattern.test(id) ? id : null;
  } catch { return null; }
}
export class VideoValidationError extends Error {
  constructor(readonly key: VideoCopyKey, readonly field: string, readonly locale: 'en'|'jp'|null = null) { super(key); }
}
export function parseVideoChapters(value: string): { seconds: number; title: string }[] {
  return value.trim() ? value.trim().split(/\r?\n/).map(line => {
    const match = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)\s+(.{1,80})$/.exec(line.trim());
    if (!match || match[1] && Number(match[2]) > 59) throw new VideoValidationError('invalidChapters','chapters');
    const seconds = Number(match[1] || 0)*3600 + Number(match[2])*60 + Number(match[3]);
    if (seconds > 86400) throw new VideoValidationError('invalidChapters','chapters');
    return { seconds, title: match[4]! };
  }) : [];
}
export interface VideoEditorFields {
  question: string; url: string; title: string; publishedOn: string; topic: string; nextStep: string;
  summary: string; chapters: string; published: boolean;
  translations: Record<'en'|'jp', { question: string; title: string; summary: string; chapterTitles: string }>;
}
export type VideoWrite = Omit<VideoItem,'id'|'published'> & { published: boolean };
export function readVideoEditor(fields: VideoEditorFields): VideoWrite {
  const videoId = parseVideoUrl(fields.url);
  if (!videoId) throw new VideoValidationError('invalidVideo','url');
  const chapters = parseVideoChapters(fields.chapters);
  if (chapters.length > 12) throw new VideoValidationError('invalidChapters','chapters');
  const translations: NonNullable<VideoItem['translations']> = {};
  for (const language of ['en','jp'] as const) {
    const raw = fields.translations[language], question = raw.question.trim(), title = raw.title.trim(), summary = raw.summary.trim(), titles = raw.chapterTitles.trim();
    if (![question,title,summary,titles].some(Boolean)) continue;
    const chapterTitles = titles ? titles.split(/\r?\n/).map(line => line.trim()) : [];
    if (question.length < 3 || question.length > 180 || title.length < 3 || title.length > 180 || summary.length < 10 || summary.length > 700 || chapterTitles.length !== chapters.length || chapterTitles.some(line => !line || line.length > 80)) throw new VideoValidationError('invalidTranslation',`${language}_question`,language);
    translations[language] = {question,title,summary,chapterTitles};
  }
  const value = { question:fields.question, videoId, title:fields.title, publishedOn:fields.publishedOn, topic:fields.topic, nextStep:fields.nextStep, summary:fields.summary, chapters, published:fields.published, translations };
  const parsed = videoItemSchema.omit({id:true}).safeParse(value);
  if (!parsed.success || fields.question.trim().length < 8 || fields.title.trim().length < 3 || fields.summary.trim().length < 15) throw new VideoValidationError('editorError',String(!parsed.success ? parsed.error.issues[0]?.path[0] || 'question' : 'question'));
  return { ...parsed.data, published:fields.published };
}
