// Closed at the owner's request on 2026-09-27. Reopen ONLY on explicit instruction.
// See docs/PRIVATE_ACCESS.md before changing this value or deploying it.
export const defaultSiteAccessMode = "owner-only"; // "public" | "owner-only"

export function siteAccessSettings(environment = {}) {
    const mode = environment.SITE_ACCESS_MODE ?? defaultSiteAccessMode;
    if (!["public", "owner-only"].includes(mode)) throw new Error("SITE_ACCESS_MODE must be public or owner-only.");
    // Separate from editorial permissions: adding a video editor grants no site access.
    const ownerEmail = (environment.SITE_OWNER_EMAIL ?? "khek.khek123@gmail.com").trim().toLowerCase();
    if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(ownerEmail)) throw new Error("SITE_OWNER_EMAIL must be one valid owner email.");
    return { mode, ownerEmail };
}

export function isSiteOwner(account, access) {
    return Boolean(account?.email_verified_at && account.email?.toLowerCase() === access.ownerEmail);
}

// Exact method + path, never prefix matching. No registration, catalogues or
// application scripts belong here. Recovery handlers separately verify ownership.
export function isPrivateAccessEntry(method, path) {
    if (["GET", "HEAD"].includes(method)) return [
        "/api/health", "/assets/css/site-access.css", "/assets/js/site-access.js",
        "/api/auth/password-reset/prepare"
    ].includes(path);
    return method === "POST" && [
        "/api/auth/login", "/api/auth/password-reset/request", "/api/auth/password-reset/complete"
    ].includes(path);
}
