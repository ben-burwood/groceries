export class AuthRedirectError extends Error {
    constructor() {
        super("auth redirect");
        this.name = "AuthRedirectError";
    }
}

// If an API call is challenged for auth, reload the page: the navigation goes through whatever
// sits in front of the app (if anything), which can redirect to its login page natively.
// The timestamp (kept in sessionStorage so it survives the reload) ensures we reload at most once, never loop.
const RELOAD_KEY = "auth-reload-at";
const RELOAD_WINDOW_MS = 30_000;

let reloading = false;

function session(op: (s: Storage) => string | null | void): string | null {
    try {
        return op(sessionStorage) ?? null;
    } catch {
        return null; // storage unavailable — in-memory guard still applies
    }
}

function reloadForAuth() {
    if (reloading) return;
    const lastReload = Number(session((s) => s.getItem(RELOAD_KEY))) || 0;
    if (Date.now() - lastReload < RELOAD_WINDOW_MS) return; // already tried — don't loop
    reloading = true;
    session((s) => s.setItem(RELOAD_KEY, String(Date.now())));
    window.location.reload();
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    // redirect:'manual' turns an auth proxy's login redirect into a detectable
    // opaqueredirect, instead of fetch following it cross-origin and failing
    // with a CORS error we'd mistake for being offline.
    const res = await fetch(input, { ...init, redirect: "manual" });

    if (res.type === "opaqueredirect" || res.status === 401 || res.status === 403) {
        reloadForAuth();
        throw new AuthRedirectError();
    }

    session((s) => s.removeItem(RELOAD_KEY)); // authenticated — reset the guard
    return res;
}
