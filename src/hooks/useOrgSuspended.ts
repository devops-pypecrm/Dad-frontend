import { useEffect, useState } from 'react';

/** True when the signed-in user's organisation was suspended by the platform (super admin). */
export function readOrgSuspended(): boolean {
  try {
    const u = JSON.parse(localStorage.getItem('userInfo') || 'null');
    return !u?.isSuperAdmin && u?.organisation?.status === 'suspended';
  } catch { return false; }
}

/** Remember the status so every part of the app (and the next page load) agrees on it. */
export function setStoredOrgStatus(status: 'active' | 'suspended') {
  try {
    const u = JSON.parse(localStorage.getItem('userInfo') || 'null');
    if (!u?.organisation || u.organisation.status === status) return;
    u.organisation.status = status;
    localStorage.setItem('userInfo', JSON.stringify(u));
    window.dispatchEvent(new CustomEvent('org-status', { detail: status }));
  } catch { /* ignore */ }
}

export function useOrgSuspended(): boolean {
  const [suspended, setSuspended] = useState(readOrgSuspended);

  useEffect(() => {
    const sync = () => setSuspended(readOrgSuspended());
    window.addEventListener('org-status', sync);
    window.addEventListener('auth-refresh', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('org-status', sync);
      window.removeEventListener('auth-refresh', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // While suspended, check once a minute so reactivation takes effect without logging in again
  useEffect(() => {
    if (!suspended) return;
    let stop = false;
    const check = async () => {
      try {
        const { api } = await import('@/services/api');
        const res = await api.get('/auth/me', { timeout: 8000 });
        if (!stop && res.data?.organisation?.status) setStoredOrgStatus(res.data.organisation.status);
      } catch { /* try again next minute */ }
    };
    const t = setInterval(check, 60000);
    return () => { stop = true; clearInterval(t); };
  }, [suspended]);

  return suspended;
}
