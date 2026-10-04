import type { Language } from '../lib/i18n';
import { guideCopy } from './copy';
export function GuideLinks({ language, kind }: { language: Language; kind: 'study' | 'work' }) {
  const links = kind === 'study' ? [
    ['admission', { ru: 'Документы для поступления', en: 'Admission documents', jp: '出願書類' }],
    ['jlpt', { ru: 'JLPT и уровни языка', en: 'JLPT levels', jp: 'JLPTのレベル' }],
    ['eju', { ru: 'Что такое EJU', en: 'What is EJU?', jp: 'EJUとは' }],
  ] as const : [
    ['jlpt', { ru: 'JLPT и уровни языка', en: 'JLPT levels', jp: 'JLPTのレベル' }],
    ['arrival', { ru: 'После переезда', en: 'After moving', jp: '来日後' }],
    ['daily-life', { ru: 'Банк, связь и жильё', en: 'Bank, phone & housing', jp: '銀行・携帯・住まい' }],
  ] as const;
  return <nav className="route-guide-links" aria-label={guideCopy[language].contextual}><strong>{guideCopy[language].contextual}</strong><div>{links.map(([id, title]) => <a href={`guide.html#${id}`} key={id}>{title[language]} ↗</a>)}</div></nav>;
}
