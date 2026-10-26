import { commuterGuide } from './commuter-guide';
import { studentDiscountsGuide } from './student-discounts-guide';
import { loyaltyGuide } from './loyalty-guide';
import { bankingGuide } from './banking-guide';
import { asEverydayGuide, everydayChecked, type EverydayEntry, type EverydayId } from './everyday-model';
import type { GuideReading } from './reference-model';

export const everydayEntries = [commuterGuide, studentDiscountsGuide, loyaltyGuide, bankingGuide];
export const everydayGuides = everydayEntries.map(asEverydayGuide);
const reading = (entry: EverydayEntry): GuideReading => ({ ...entry, checked: everydayChecked });
export const everydayReading = {
  'commuter-passes': reading(commuterGuide),
  'student-discounts': reading(studentDiscountsGuide),
  'loyalty-points': reading(loyaltyGuide),
  'bank-accounts-cards': reading(bankingGuide),
} satisfies Record<EverydayId, GuideReading>;
