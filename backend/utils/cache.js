const store = new Map();

const DEFAULT_TTL_MS = 60 * 1000;

exports.getCache = (key) => {
    const entry = store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        store.delete(key);
        return null;
    }
    return entry.value;
};

exports.setCache = (key, value, ttlMs = DEFAULT_TTL_MS) => {
    store.set(key, {
        value,
        expiresAt: Date.now() + ttlMs
    });
};

exports.invalidateCache = (prefix) => {
    for (const key of store.keys()) {
        if (!prefix || key.startsWith(prefix)) {
            store.delete(key);
        }
    }
};
