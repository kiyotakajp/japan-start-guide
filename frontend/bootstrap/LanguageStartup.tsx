import type {Language} from '../lib/preferences';

export const startupCopy={
 ru:['Готовим страницу…','Не удалось закончить подготовку страницы. Можно открыть исходную версию; сохранённые ответы останутся на месте.','Показать исходную страницу'],
 en:['Preparing your page…','The page has not finished loading. You can open the original version; your saved answers will remain unchanged.','Show the original page'],
 jp:['ページを準備しています…','ページの読み込みが完了していません。元の表示を開くこともできます。保存済みの回答は変更されません。','元のページを表示'],
} as const satisfies Record<Language,readonly[string,string,string]>;

/** Build-time React markup, deliberately independent of the main client bundle.
 * Root prepaint attributes select one locale/state through CSS, so recovery is
 * usable even when that bundle never executes. Inactive sections are not laid
 * out, focusable or exposed to accessibility. No translated text is rewritten. */
export function LanguageStartup(){
 return <>{(['ru','en','jp'] as const).map(language=>{
  const copy=startupCopy[language];
  return <section key={language} className="language-startup" lang={language==='jp'?'ja':language} data-language-startup={language}>
   <p role="status"><span data-startup-copy="waiting">{copy[0]}</span><span data-startup-copy="failed">{copy[1]}</span></p>
   <button type="button" data-language-startup-dismiss="">{copy[2]}</button>
  </section>;
 })}</>;
}
