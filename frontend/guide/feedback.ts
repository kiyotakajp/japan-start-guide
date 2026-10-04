import type { Language } from '../lib/i18n';
import type { Guide } from './content';

export const feedbackEmail = 'khek.khek123@gmail.com';
export const feedbackLimit = 500;
export const feedbackCopy = {
  ru: { title: 'Что осталось непонятно?', hint: 'Помоги улучшить памятку. Без паспортных данных, документов и других личных сведений.', label: 'Твой вопрос или замечание', prepare: 'Подготовить письмо', empty: 'Напиши короткий вопрос или замечание.', ready: 'Письмо подготовлено, но не отправлено. Открой почту и отправь его сам.', mail: 'Открыть почту', copy: 'Копировать текст', copied: 'Текст скопирован. Отправь его на указанный адрес.', fallback: 'Копирование недоступно. Выдели и скопируй текст ниже вручную.', draft: 'Текст письма', recipient: 'Кому', subject: 'Вопрос о памятке', article: 'Памятка', question: 'Вопрос', noMail: 'Если почта не открывается, скопируй текст и отправь на этот адрес. Черновик не сохраняется после ухода со страницы.' },
  en: { title: 'What is still unclear?', hint: 'Help improve this guide. Do not include passport details, documents or other personal information.', label: 'Your question or comment', prepare: 'Prepare an email', empty: 'Write a short question or comment.', ready: 'Email prepared, not sent. Open your email app and send it yourself.', mail: 'Open email', copy: 'Copy text', copied: 'Text copied. Send it to the address shown.', fallback: 'Clipboard unavailable. Select and copy the text below manually.', draft: 'Email text', recipient: 'To', subject: 'Question about a guide', article: 'Guide', question: 'Question', noMail: 'If email does not open, copy the text and send it to this address. The draft is not retained after leaving this page.' },
  jp: { title: 'まだ分からないことは？', hint: 'ガイド改善のための質問・ご意見をどうぞ。旅券情報・書類・個人情報は入力しないでください。', label: '質問・ご意見', prepare: 'メールを作成', empty: '短い質問・ご意見を入力してください。', ready: 'メールの下書きを作成しました。未送信です。メールアプリでご自身で送信してください。', mail: 'メールを開く', copy: '文章をコピー', copied: 'コピーしました。表示された宛先に送信してください。', fallback: 'コピーできません。下の文章を選択し、手動でコピーしてください。', draft: 'メール本文', recipient: '宛先', subject: 'ガイドについての質問', article: 'ガイド', question: '質問', noMail: 'メールが開かない場合は文章をコピーしてこの宛先に送信してください。ページを離れると下書きは保持されません。' },
} as const;

export function prepareFeedback(guide: Guide, language: Language, value: string) {
  // No location.href, account data or form answers. Fixed recipient; encode each
  // mailto value separately so user text cannot inject recipients or headers.
  // Unicode mode preserves valid emoji pairs and replaces lone surrogates.
  const question = value.slice(0, feedbackLimit).replace(/[\uD800-\uDFFF]/gu, '\uFFFD').trim();
  if (!question) return null;
  const c = feedbackCopy[language];
  const subject = c.subject + ': ' + guide.title[language];
  const body = c.article + ': ' + guide.title[language] + '\nhttps://japan-start-guide-ru.onrender.com/guide.html#' + guide.id + '\n\n' + c.question + ':\n' + question;
  return { body, href: 'mailto:' + feedbackEmail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body) };
}
