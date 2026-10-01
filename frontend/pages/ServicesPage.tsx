import { useEffect, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import { ServicesContent } from './ServicesContent';
import { usePreferences } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
import { writeStorage } from '../lib/storage';
import { readServiceRequest, requestMailto } from './services-model';
import type { ServiceId } from './services-model';

function scrollTo(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start',
  }));
}

export function ServicesPage() {
  const { t } = usePreferences();
  const [selected, setSelected] = useState<ServiceId | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [status, setStatus] = useState<MessageKey | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    const hash = () => {
      if (window.location.hash === '#serviceRequestForm') { setRequestOpen(true); scrollTo('serviceRequestForm'); }
    };
    hash();
    window.addEventListener('hashchange', hash);
    return () => window.removeEventListener('hashchange', hash);
  }, []);
  const selectService = (id: ServiceId) => {
    const next = selected === id ? null : id;
    setSelected(next);
    if (next) scrollTo(`service-details-${id}`);
  };
  const openRequest = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault(); setRequestOpen(true); scrollTo('serviceRequestForm');
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const request = readServiceRequest(new FormData(event.currentTarget));
    if (!request) { setStatus('serviceRequestStatusNeed'); setEmail(null); return; }
    // Browser storage can be disabled or full; email preparation must still work.
    writeStorage('jsgServiceRequestDraft', JSON.stringify(request));
    const url = requestMailto(request, t);
    setEmail(url);
    setStatus('serviceRequestStatusOpeningEmail');
    window.location.href = url;
  };
  return <ServicesContent selected={selected} selectService={selectService} requestOpen={requestOpen} openRequest={openRequest} submit={submit} status={status} email={email} />;
}
