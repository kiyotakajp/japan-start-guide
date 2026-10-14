import { visaBasics, visaStudy } from './visa-entry-guides';
import { visaWork, visaTalent } from './visa-work-guides';
import { visaFamily, visaPermanent } from './visa-family-guides';
import { visaDocuments, visaRenewal, visaResident } from './visa-procedure-guides';
import { asVisaGuide, asVisaReading } from './visa-model';
import type { VisaGuideId } from './visa-taxonomy';
import type { GuideReading } from './reference-model';

export const visaEntries = [visaBasics, visaStudy, visaWork, visaFamily, visaTalent, visaPermanent, visaDocuments, visaRenewal, visaResident];
export const visaGuides = visaEntries.map(asVisaGuide);
export const visaReading = Object.fromEntries(visaEntries.map(entry => [entry.id, asVisaReading(entry)])) as Record<VisaGuideId, GuideReading>;
