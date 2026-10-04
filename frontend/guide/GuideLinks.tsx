import type { Language } from '../lib/i18n';
import { guideCopy } from './copy';
export function GuideLinks({ language, kind }: { language: Language; kind: 'study' | 'work' }) {
  const links = kind === 'study' ? [
    ['admission', { ru: 'Документы для поступления', en: 'Admission documents', jp: '出願書類' }],
    ['jlpt', { ru: 'JLPT и уровни языка', en: 'JLPT levels', jp: 'JLPTのレベル' }],
    ['eju', { ru: 'Что такое EJU', en: 'What is EJU?', jp: 'EJUとは' }],
  ] as const : [
    ['job-search', { ru: 'Где искать работу', en: 'Where to find work', jp: '仕事の探し方' }],
    ['resume', { ru: 'Японское резюме', en: 'Japanese CV', jp: '応募書類' }],
    ['job-offer', { ru: 'Проверка договора', en: 'Check employment terms', jp: '雇用条件の確認' }],
  ] as const;
  return <nav className="route-guide-links" aria-label={guideCopy[language].contextual}><strong>{guideCopy[language].contextual}</strong><div>{links.map(([id, title]) => <a href={`guide.html#${id}`} key={id}>{title[language]} ↗</a>)}</div></nav>;
}
