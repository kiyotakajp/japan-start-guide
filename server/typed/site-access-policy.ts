// Closed at the owner's request on 2026-09-27. Reopen ONLY on explicit instruction.
// See docs/PRIVATE_ACCESS.md before changing this value or deploying it.
export type SiteAccessMode = 'public' | 'owner-only';
export interface SiteAccess { mode: SiteAccessMode; ownerEmail: string }
export type Environment = Readonly<Record<string, string | undefined>>;
export const defaultSiteAccessMode: SiteAccessMode = 'owner-only';

export function siteAccessSettings(environment: Environment = {}): SiteAccess {
  const mode = environment.SITE_ACCESS_MODE ?? defaultSiteAccessMode;
  if (mode !== 'public' && mode !== 'owner-only') throw new Error('SITE_ACCESS_MODE must be public or owner-only.');
  const ownerEmail = (environment.SITE_OWNER_EMAIL ?? 'khek.khek123@gmail.com').trim().toLowerCase();
  if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(ownerEmail)) throw new Error('SITE_OWNER_EMAIL must be one valid owner email.');
  return { mode, ownerEmail };
}

export function isSiteOwner(account: { email_verified_at?: string | Date | null; email?: string | null } | null | undefined, access: SiteAccess): boolean {
  return Boolean(account?.email_verified_at && account.email?.toLowerCase() === access.ownerEmail);
}

// Exact method + path. React bundles are intentionally NOT public exceptions.
export function isPrivateAccessEntry(method: string, path: string): boolean {
  if (['GET', 'HEAD'].includes(method)) return [
    '/api/health', '/assets/css/site-access.css', '/assets/js/site-access.js', '/api/auth/password-reset/prepare',
  ].includes(path);
  return method === 'POST' && [
    '/api/auth/login', '/api/auth/password-reset/request', '/api/auth/password-reset/complete',
  ].includes(path);
}
