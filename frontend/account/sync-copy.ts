export const accountLimitCopy = {
  ru: ['В аккаунте уже 500 сохранений. Удали ненужное, чтобы добавить новое. Текущие записи не изменены.', 'Открыть сохранения', 'Закрыть'],
  en: ['Your account has 500 saved items. Remove an unused item to add another. Existing items are unchanged.', 'Open saved items', 'Dismiss'],
  jp: ['保存項目が500件に達しています。不要な項目を削除してから追加してください。既存の項目は変更されていません。', '保存項目を開く', '閉じる'],
} as const;
export type AccountLimitCopy = readonly [string, string, string];
