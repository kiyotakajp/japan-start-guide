import { l, type ReferenceSource } from './reference-model';
import type { WorkError } from './student-work-model';
export const workSources: ReferenceSource[] = [
  { title: 'JASSO · Part-time work', url: 'https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/' },
  { title: 'ISA · 資格外活動許可', url: 'https://www.moj.go.jp/isa/applications/guide/shikakugai.html' },
  { title: 'MHLW · Перерывы / Breaks / 休憩', url: 'https://www.mhlw.go.jp/bunya/roudoukijun/faq_kijyunhou_13.html' },
];
export const workRules = [
  { title: l('Сначала — разрешение', 'Permission comes first', 'まず許可を確認'), text: l('Статус «留学» сам по себе не разрешает подработку. До первой смены проверь 資格外活動許可 и его условия. Запрещённые виды деятельности нельзя разрешить уменьшением часов.', 'Student status alone does not permit a part-time job. Check permission for activities outside your status and its conditions before starting. Fewer hours do not make prohibited work permissible.', '「留学」だけではアルバイトはできません。開始前に資格外活動許可と条件を確認。時間を減らしても禁止業務は認められません。') },
  { title: l('Часы складываются', 'Add all jobs together', 'すべての仕事を合計'), text: l('При стандартном разрешении ориентир во время учёбы — до 28 часов в неделю суммарно, а не у каждого работодателя. Учитывай также работу, которой нет в этом журнале.', 'Under the standard permission, the term-time limit is up to 28 hours a week in total, not per employer. Include work not recorded in this journal too.', '包括許可の通常の上限は週28時間以内。勤務先ごとではなく合計です。この記録にない仕事も含めてください。') },
  { title: l('Каникулы — по календарю школы', 'Use the school’s holiday dates', '学校が定める長期休業'), text: l('До 8 часов в день предусмотрено на установленных школой длительных каникулах. Обычный выходной не считается такими каникулами. Требования трудового права, отдыха и твоего разрешения продолжают действовать.', 'Up to 8 hours a day applies during the school’s designated long vacations, not an ordinary day off. Labour-law, rest and individual permit requirements still apply.', '学校が定める長期休業中は1日8時間以内。通常の休日は該当しません。労働法・休息・個別の許可条件は引き続き適用されます。') },
  { title: l('Учёба остаётся основной', 'Study remains the priority', '学業が本来の活動'), text: l('Работа не должна мешать занятиям. Не строй оплату всей учёбы только на будущей подработке. До согласия на смены письменно уточни ставку, обязанности, выплаты и перерывы; сохраняй договор, расписание и расчётные листки.', 'Work must not interfere with classes. Do not rely on future part-time work to fund all your studies. Clarify pay, duties, payday and breaks in writing; keep the contract, schedules and payslips.', '仕事で授業に支障を出さないこと。学費全額を将来のアルバイト頼みにせず、時給・仕事内容・支払日・休憩を文書で確認し、契約・シフト・給与明細を保管しましょう。') },
];
export const workErrors: Record<WorkError, ReturnType<typeof l>> = {
  format: l('Файл не соответствует формату журнала v1. Записи не изменены.', 'This is not a valid v1 journal file. Records were not changed.', 'v1形式の記録ではありません。データは変更されていません。'),
  employer: l('Укажи название или псевдоним места работы: до 50 символов.', 'Enter an employer name or alias, up to 50 characters.', '勤務先名または略称を50文字以内で入力してください。'),
  time: l('Проверь начало и конец: реальные даты 2000–2099, смена больше 0 и не больше 24 часов.', 'Check start and end: valid dates in 2000–2099, duration over 0 and at most 24 hours.', '開始・終了を確認。2000～2099年の有効な日時で、勤務は0時間超・24時間以内です。'),
  rate: l('Ставка: целое число от 1 до 100 000 JPY в час или пустое поле, если неизвестна.', 'Rate: a whole number from 1 to 100,000 JPY/hour, or blank if unknown.', '時給は1～100,000円の整数。不明なら空欄にしてください。'),
  breaks: l('До трёх перерывов: внутри смены, конец позже начала, без пересечений. Должно остаться рабочее время.', 'Up to three breaks, inside the shift, end after start, no overlaps. Some working time must remain.', '休憩は3件まで、勤務時間内で開始より後に終了し、重複しないこと。実働時間も必要です。'),
  overlap: l('Эта смена пересекается с другой записью. Проверь даты у всех работодателей.', 'This shift overlaps another record. Check dates across all employers.', '他の勤務記録と重複しています。すべての勤務先の日時を確認してください。'),
  limit: l('В одном журнале максимум 60 смен. Скачай резервную копию перед очисткой старых записей.', 'A journal holds up to 60 shifts. Download a backup before removing older records.', '記録は60件まで。古い記録を削除する前にバックアップしてください。'),
  holiday: l('Для каникул укажи обе даты: конец не раньше начала, даты 2000–2099.', 'For a vacation, enter both dates: end on or after start, within 2000–2099.', '長期休業は開始日・終了日の両方を2000～2099年で入力。終了日は開始日以降です。'),
};
