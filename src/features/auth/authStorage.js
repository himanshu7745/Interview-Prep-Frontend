const STORAGE_KEY = 'interview-prep-auth';
export function loadPersistedAuth() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        return { user: null, refreshToken: null };
    }
    try {
        const parsed = JSON.parse(raw);
        return {
            user: parsed.user ?? null,
            refreshToken: parsed.refreshToken ?? null
        };
    }
    catch {
        return { user: null, refreshToken: null };
    }
}
export function persistAuth(user, refreshToken) {
    const payload = { user, refreshToken };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}
export function clearPersistedAuth() {
    localStorage.removeItem(STORAGE_KEY);
}
