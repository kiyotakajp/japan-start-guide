import {tick} from './account-planner-fixture.js';
export const accountShellKinds=['guest-login', 'guest-register', 'login-draft', 'register-draft', 'reset-request', 'reset-request-draft', 'resend', 'resend-draft', 'reset-new-password', 'reset-password-draft', 'reset-invalid-url', 'verification-invalid-url', 'verified-url', 'signed-profile', 'profile-draft', 'profile-unsafe-name', 'load-error', 'notice-error', 'notice-success'];
export const accountShellIds=['accountGuestIntro', 'accountAuth', 'view-profile', 'accountLoading', 'accountLoadError', 'accountNotice'];
export function accountShellSemantic(node) {
  if (node.nodeType === 3) return node.textContent.trim() ? node.textContent : null;
  if (node.nodeType !== 1) return null;
  const attrs = [...node.attributes].filter(a => !['value', 'checked', 'selected'].includes(a.name)&&!((node.hasAttribute('data-account-auth-owned')||node.hasAttribute('data-account-navigation-owned')||node.hasAttribute('data-account-status-owned'))&&['data-account-auth-owned','data-account-navigation-owned','data-account-status-owned','data-summary-root'].includes(a.name))).map(a => [a.name, a.value]).sort((a, b) => a[0].localeCompare(b[0], 'en'));
  const field = ['INPUT', 'SELECT', 'TEXTAREA'].includes(node.tagName) ? [{ value: node.value, disabled: node.disabled ?? false, required: node.required ?? false, readOnly: node.readOnly ?? false, checked: ['checkbox', 'radio'].includes(node.type) ? node.checked : undefined }] : [];
  return [node.localName, attrs, ...field, ...[...node.childNodes].map(accountShellSemantic).filter(value => value !== null)];
}
export function accountShellOptions(kind){const signedIn=kind.startsWith('profile')||kind==='signed-profile'||kind==='load-error';const query=kind.startsWith('reset-new')||kind==='reset-password-draft'?'?reset=1':kind==='reset-invalid-url'?'?reset=invalid':kind==='verification-invalid-url'?'?verification=invalid':kind==='verified-url'?'?verified=1':'';return{signedIn,failLoad:kind==='load-error',fixedNow:'2026-11-05T03:00:00Z',plainReadings:true,url:'https://guide.example/account.html'+query};}
export async function configureAccountShell(ctx,kind,language){const{w,document:d}=ctx;const{signedIn}=accountShellOptions(kind);
    w.testAccount.changeLanguage(language);
    if (kind === 'guest-register' || kind === 'register-draft') d.getElementById('registerTab').click();
    if (kind === 'login-draft') {
      d.getElementById('loginForm').elements.email.value = 'synthetic@example.test';
      d.getElementById('loginForm').elements.password.value = 'SYNTHETIC-NOT-A-REAL-PASSWORD';
    }
    if (kind === 'register-draft') {
      const fields = d.getElementById('registerForm').elements;
      fields.displayName.value = 'Synthetic QA'; fields.email.value = 'synthetic@example.test'; fields.password.value = 'SYNTHETIC-NOT-A-REAL-PASSWORD';
    }
    if (kind.startsWith('reset-request')) {
      d.getElementById('forgotPasswordBtn').click();
      if (kind.endsWith('draft')) d.getElementById('passwordResetRequestForm').elements.email.value = 'synthetic@example.test';
    }
    if (kind === 'resend' || kind === 'resend-draft') {
      w.showAuthFollowup(d.getElementById('verificationResendForm'));
      if (kind.endsWith('draft')) {
        const fields = d.getElementById('verificationResendForm').elements;
        fields.email.value = 'synthetic@example.test'; fields.password.value = 'SYNTHETIC-NOT-A-REAL-PASSWORD';
      }
    }
    if (kind === 'reset-password-draft') {
      const fields = d.getElementById('passwordResetForm').elements;
      fields.password.value = 'SYNTHETIC-NOT-A-REAL-PASSWORD'; fields.passwordConfirm.value = 'SYNTHETIC-CONFIRM-DRAFT';
    }
    if (signedIn && kind !== 'load-error') {
      w.testAccount.setPlannerView('profile');
      if (kind === 'profile-draft') {
        d.getElementById('profileForm').elements.displayName.value = 'Unsaved synthetic name';
        d.getElementById('profileForm').elements.language.value = 'jp';
      }
      if (kind === 'profile-unsafe-name') {
        await w.showLoggedIn({ user: { ...w.testAccount.state.user, displayName: '<img src=x onerror=alert(1)>' }, csrfToken: 'csrf-test' });
        w.testAccount.setPlannerView('profile');
      }
    }
    if (kind === 'notice-error') w.showAccountNotice(w.accountT('validationError'), true);
    if (kind === 'notice-success') w.showAccountNotice(w.accountT('logoutSuccessNotice'));
    await tick();
    if (ctx.calls.some(row => ['POST', 'PATCH', 'DELETE'].includes(row.method ?? ''))) throw Error('Preflight must not write: ' + kind);
}
