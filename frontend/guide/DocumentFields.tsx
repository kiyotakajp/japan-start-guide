import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import type { Localized } from './content';

export type DocumentField = { label: string; where: Localized; action: 'check' | 'write' | 'office' | 'online'; help: Localized };
export const fieldActions = {
  check: l('Проверь', 'Check', '確認する'),
  write: l('Заполни в заявлении', 'Fill in the application', '申請書に記入'),
  office: l('Не заполняй', 'Leave unchanged', '記入しない'),
  online: l('Введи при оформлении', 'Enter when requesting', '手続き時に入力'),
};
export function DocumentFields({ fields }: { fields: readonly DocumentField[] }) {
  const { language } = usePreferences();
  return <dl className="document-fields">{fields.map((field, i) => <div key={field.label} className={`document-field document-field--${field.action}`}>
    <dt><span className="document-field-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span lang="ja">{field.label}</span><span className="document-field-action">{fieldActions[field.action][language]}</span></dt>
    <dd><small>{field.where[language]}</small><p>{field.help[language]}</p></dd>
  </div>)}</dl>;
}
