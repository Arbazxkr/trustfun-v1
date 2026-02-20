// Stub file for Raydium SDK compatibility
export const isLocal = false;
export const isProdEnv = true;

export const isValidUrl = (url: string) => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

export const setStorageItem = (key: string, value: any) => {
    if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(value));
    }
};

export const getStorageItem = (key: string) => {
    if (typeof window !== 'undefined') {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : null;
    }
    return null;
};

export const retry = async <T>(fn: () => Promise<T>, retries = 3): Promise<T> => {
    try {
        return await fn();
    } catch (error) {
        if (retries > 0) {
            return retry(fn, retries - 1);
        }
        throw error;
    }
};

