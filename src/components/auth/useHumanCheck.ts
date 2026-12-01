import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';

/**
 * reCAPTCHA v3 (invisible) loader + state for the PypeCRM-styled HumanCheck.
 * Site key comes from GET /api/public/recaptcha-config; when the server has no
 * keys configured, status is 'off' and nothing is loaded or required.
 */

declare global {
    interface Window {
        grecaptcha?: {
            ready: (cb: () => void) => void;
            execute: (siteKey: string, opts: { action: string }) => Promise<string>;
        };
    }
}

type Config = { enabled: boolean; siteKey: string | null };
let configPromise: Promise<Config> | null = null;
const loadConfig = () => {
    configPromise ??= api.get<Config>('/public/recaptcha-config')
        .then((r) => r.data)
        .catch(() => ({ enabled: false, siteKey: null }));
    return configPromise;
};

let scriptPromise: Promise<void> | null = null;
const loadScript = (siteKey: string) => {
    scriptPromise ??= new Promise<void>((resolve, reject) => {
        const s = document.createElement('script');
        s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
        s.async = true;
        s.onload = () => window.grecaptcha?.ready(() => resolve());
        s.onerror = () => { scriptPromise = null; reject(new Error('script')); };
        document.head.appendChild(s);
    });
    return scriptPromise;
};

export type HumanCheckStatus = 'off' | 'loading' | 'idle' | 'verifying' | 'verified' | 'error';

/** State + token getter for the login form. `getToken` always fetches a fresh token (v3 tokens expire after 2 minutes). */
export function useHumanCheck(action: string) {
    const [status, setStatus] = useState<HumanCheckStatus>('loading');
    const siteKey = useRef<string | null>(null);

    useEffect(() => {
        let alive = true;
        loadConfig().then((c) => {
            if (!alive) return;
            if (!c.enabled || !c.siteKey) { setStatus('off'); return; }
            siteKey.current = c.siteKey;
            loadScript(c.siteKey).then(() => alive && setStatus('idle')).catch(() => alive && setStatus('error'));
        });
        return () => { alive = false; };
    }, []);

    const getToken = useCallback(async () => {
        if (!siteKey.current || !window.grecaptcha) throw new Error('not-ready');
        return window.grecaptcha.execute(siteKey.current, { action });
    }, [action]);

    const verify = useCallback(async () => {
        if (status === 'verifying' || status === 'verified' || status === 'off') return;
        if (status === 'error' || !siteKey.current) {
            setStatus('loading');
            try { await loadScript(siteKey.current || ''); } catch { setStatus('error'); return; }
        }
        setStatus('verifying');
        const started = Date.now();
        try {
            await getToken(); // warms Google's risk analysis; the real token is fetched at submit
            const wait = Math.max(0, 700 - (Date.now() - started)); // let the animation read as a check
            setTimeout(() => setStatus('verified'), wait);
        } catch {
            setStatus('error');
        }
    }, [status, getToken]);

    const reset = useCallback(() => setStatus((s) => (s === 'off' ? s : 'idle')), []);

    return { status, verify, reset, getToken, required: status !== 'off' };
}
