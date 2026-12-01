import { useCallback, useState } from 'react';

/**
 * Local "I'm not a robot" check for the login form — UI only, no third-party
 * service. Ticking runs a short verify animation, then marks the user verified.
 */

export type HumanCheckStatus = 'off' | 'loading' | 'idle' | 'verifying' | 'verified' | 'error';

export function useHumanCheck() {
    const [status, setStatus] = useState<HumanCheckStatus>('idle');

    const verify = useCallback(() => {
        if (status !== 'idle') return;
        setStatus('verifying');
        setTimeout(() => setStatus('verified'), 800);
    }, [status]);

    const reset = useCallback(() => setStatus('idle'), []);

    return { status, verify, reset, required: true };
}
