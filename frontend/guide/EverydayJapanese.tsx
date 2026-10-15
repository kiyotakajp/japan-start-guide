import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { japaneseScenes } from './everyday-japanese';
import { PrintButton } from './PlanningShared';

export function EverydayJapanese() {
  const { language } = usePreferences();
  const [sceneId, setSceneId] = useState(japaneseScenes[0]!.id);
  const [practice, setPractice] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [passed, setPassed] = useState<Record<string, boolean>>({});
  const scene = japaneseScenes.find(x => x.id === sceneId)!;
  const answered = answers[scene.id], correct = answered === scene.quiz.correct;
  const count = Object.values(passed).filter(Boolean).length;
  return <>
    <div className="language-toolbar planning-panel"><div><strong>{l('15 фраз · 5 ситуаций', '15 phrases · 5 situations', '15表現・5つの場面')[language]}</strong><p className="planning-note">{l('Авторские учебные диалоги. Читай вслух, затем спрячь подсказки и проверь себя. Прогресс — только за эту сессию, не оценка уровня японского.', 'Original practice dialogues. Read aloud, hide the hints, then test yourself. Progress is for this session only, not a Japanese proficiency score.', 'オリジナルの練習会話。音読し、ヒントを隠して確認。進捗はこの画面の練習分のみで、日本語能力の評価ではありません。')[language]}</p></div><label className="planning-check"><input type="checkbox" checked={practice} onChange={e => setPractice(e.target.checked)}/><span>{l('Скрыть чтение и перевод', 'Hide readings and translations', '読み方・訳を隠す')[language]}</span></label></div>
    <div className="scene-tabs no-print" role="group" aria-label={l('Ситуации для практики','Practice situations','練習する場面')[language]}>{japaneseScenes.map(s => <button className="btn btn-secondary" type="button" key={s.id} aria-pressed={sceneId === s.id} onClick={() => setSceneId(s.id)}>{s.title[language]}{passed[s.id] ? ' ✓' : ''}</button>)}</div>
    <section className="language-scene"><h2>{scene.title[language]}</h2><p className="language-intro">{scene.intro[language]}</p><div className="language-phrases">{scene.phrases.map((p, index) => {
      const show = !practice || !!revealed[p.id];
      return <article className="planning-panel language-card" key={p.id}><p className="guide-kicker">0{index + 1} / {l('Ты говоришь', 'You say', '自分が言う')[language]}</p><h3 lang="ja">{p.japanese}</h3>
        {show && <div className="language-hint"><p lang="ja" className="language-reading">{p.reading}</p><p>{p.meaning[language]}</p></div>}
        <div className="language-reply"><span className="guide-kicker">{l('Пример ответа', 'Sample reply', '返答例')[language]}</span><p lang="ja">{p.reply}</p>{show && <><p lang="ja" className="language-reading">{p.replyReading}</p><p>{p.replyMeaning[language]}</p></>}</div>
        {show && <p className="planning-note">{p.note[language]}</p>}
        {practice && <button type="button" className="btn btn-secondary no-print" aria-expanded={show} onClick={() => setRevealed({...revealed,[p.id]:!revealed[p.id]})}>{show ? l('Скрыть подсказки','Hide hints','ヒントを隠す')[language] : l('Показать чтение и перевод','Show reading and translation','読み方・訳を表示')[language]}</button>}
      </article>;
    })}</div></section>
    <section className="planning-panel language-quiz no-print" aria-labelledby="language-quiz-heading"><div><p className="guide-kicker">{l('Твоя очередь','Your turn','練習しよう')[language]}</p><h2 id="language-quiz-heading">{scene.quiz.prompt[language]}</h2><div className="quiz-choices">{scene.quiz.choices.map((choice,index) => <button type="button" lang="ja" key={choice} aria-pressed={answered === index} disabled={!!passed[scene.id]} onClick={() => { setAnswers({...answers,[scene.id]:index}); if(index === scene.quiz.correct) setPassed({...passed,[scene.id]:true}); }}>{choice}</button>)}</div>
      <div className="quiz-feedback" role="status" aria-live="polite">{answered !== undefined && <><strong>{correct ? l('Верно ✓','Correct ✓','正解 ✓')[language] : l('Пока не то — попробуй ещё раз','Not quite — try again','もう一度考えてみよう')[language]}</strong><p>{scene.quiz.explanation[language]}</p></>}</div></div>
      <aside><strong className="quiz-count">{count} / {japaneseScenes.length}</strong><p>{l('ситуаций пройдено','situations completed','場面をクリア')[language]}</p><progress value={count} max={japaneseScenes.length} aria-label={l('Практика японского','Japanese practice','日本語の練習')[language]}/><button type="button" className="btn btn-secondary" onClick={() => {setAnswers({});setPassed({});setRevealed({});}}>{l('Начать практику заново','Restart practice','練習をリセット')[language]}</button></aside>
    </section>
    <div className="planning-actions"><PrintButton/></div>
  </>;
}
