import type { Translate } from '../lib/i18n';

export type ServiceId = 'transfer' | 'documents' | 'consultation';
export interface ServiceRequest {
  name: string;
  method: string;
  contact: string;
  question: string;
  createdAt: string;
}
export function readServiceRequest(data: FormData, date = new Date()): ServiceRequest | null {
  const read = (key: string) => {
    const value = data.get(key);
    return typeof value === 'string' ? value.trim() : '';
  };
  const request = { name: read('name'), method: read('contact_method'), contact: read('contact'), question: read('question'), createdAt: date.toISOString() };
  return request.name && request.method && request.contact && request.question ? request : null;
}
export function requestMailto(request: ServiceRequest, t: Translate): string {
  const body = [
    `${t('serviceRequestEmailName')}: ${request.name}`,
    `${t('serviceRequestEmailMethod')}: ${request.method}`,
    `${t('serviceRequestEmailContact')}: ${request.contact}`,
    '', `${t('serviceRequestEmailQuestion')}:`, request.question,
  ].join('\n');
  return `mailto:khek.khek123@gmail.com?subject=${encodeURIComponent(t('serviceRequestEmailSubject'))}&body=${encodeURIComponent(body)}`;
}
