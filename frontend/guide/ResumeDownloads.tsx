import { usePreferences } from '../lib/i18n';

export const resumeFiles = [
  { kind: 'template', href: 'assets/downloads/japan-resume-template-v1.docx' },
  { kind: 'example', href: 'assets/downloads/japan-resume-example-v1.docx' },
] as const;

export const resumeDownloadCopy = {
  ru: {
    title: 'Резюме в Word',
    intro: 'Два редактируемых файла: инструкция, общие сведения (rirekisho) и описание опыта (shokumu keirekisho). Поля на японском, подсказки на русском.',
    template: 'Шаблон для заполнения', templateNote: 'Пустые поля и подсказки по каждой части.',
    example: 'Заполненный пример', exampleNote: 'Вымышленный кандидат: видно, как связать опыт с вакансией.',
    download: 'Скачать DOCX ↓',
    note: 'Это наш рабочий шаблон, не официальный бланк и не единый стандарт всех компаний. Сначала проверь требования вакансии. Заполняй файл у себя; сайт не получает введённые данные. Удали подсказки перед отправкой работодателю.',
  },
  en: {
    title: 'Word CV files',
    intro: 'Two editable files with instructions, rirekisho and shokumu keirekisho. Japanese fields with Russian guidance; the documents themselves are not translated by the site-language switch.',
    template: 'Blank template', templateNote: 'Editable fields with guidance for each part.',
    example: 'Completed example', exampleNote: 'A fictional applicant showing how experience relates to a role.',
    download: 'Download DOCX ↓',
    note: 'Our working template, not an official form or a universal company standard. Check the vacancy’s requirements first. Complete it on your device; the site does not receive your entries. Remove hints before submitting.',
  },
  jp: {
    title: 'Wordの応募書類',
    intro: '説明・履歴書・職務経歴書を含む編集可能な2つのファイル。項目は日本語、補助説明はロシア語です。サイトの言語を切り替えてもファイルの言語は変わりません。',
    template: '記入用テンプレート', templateNote: '入力欄と各項目の説明。',
    example: '記入例', exampleNote: '架空の応募者の経験と希望職種を結び付けた例。',
    download: 'DOCXをダウンロード ↓',
    note: '当サイト独自の作業用書式で、公式様式や全企業共通の書式ではありません。応募先の指定を優先し、端末で記入してください。記入内容はサイトに送信されません。提出前に補助説明を削除しましょう。',
  },
} as const;

export function ResumeDownloads() {
  const { language } = usePreferences();
  const c = resumeDownloadCopy[language];
  return <section className="guide-downloads" aria-labelledby="guide-section-downloads">
    <h2 id="guide-section-downloads" className="guide-download-heading" tabIndex={-1}>{c.title}</h2><p>{c.intro}</p>
    <div className="guide-download-grid">{resumeFiles.map(file => <a className="guide-download" href={file.href} download key={file.kind}>
      <strong>{c[file.kind]}</strong><span>{file.kind === 'template' ? c.templateNote : c.exampleNote}</span><b>{c.download}</b>
    </a>)}</div>
    <p>{c.note}</p>
  </section>;
}
