import { useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';

const CONTROLS = 'button, input, select, textarea, [role=button], [role=switch], [role=checkbox], [role=radio], [role=combobox], [role=tab], [role=menuitem], [role=option], summary';
// Where controls are locked: the page itself and anything that opens on top of it. The sidebar and the top bar stay
// usable so people can still move between pages and sign out.
const ZONES = 'main, [role=dialog], [role=alertdialog], [role=menu], [role=listbox], [data-radix-popper-content-wrapper]';
const KEEP = '[data-suspended-ok]';

const inLockedZone = (el: Element) => !!el.closest(ZONES) && !el.closest(KEEP);

function lockAll(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(CONTROLS).forEach((el) => {
    if (!inLockedZone(el) || el.dataset.suspendedLocked) return;
    if ('disabled' in el) {
      if ((el as HTMLButtonElement).disabled) return; // already disabled by the page: leave it alone
      (el as HTMLButtonElement).disabled = true;
    } else {
      el.setAttribute('aria-disabled', 'true');
    }
    el.dataset.suspendedLocked = '1';
  });
}

function unlockAll() {
  document.querySelectorAll<HTMLElement>('[data-suspended-locked]').forEach((el) => {
    if ('disabled' in el) (el as HTMLButtonElement).disabled = false; else el.removeAttribute('aria-disabled');
    delete el.dataset.suspendedLocked;
  });
}

/**
 * Suspended organisation: people can sign in and look, but every input and button on the page is switched off.
 * (The server also refuses every write, so this is the friendly layer on top of a hard stop.)
 */
export function SuspensionLock({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    document.documentElement.classList.add('org-suspended');
    lockAll(document);
    const mo = new MutationObserver(() => lockAll(document));
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });

    // Widgets that are not native controls (or re-enabled by a page): stop the event itself
    const block = (e: Event) => {
      const t = e.target as Element | null;
      if (!t || !t.closest) return;
      const c = t.closest(CONTROLS);
      if (!c || !inLockedZone(c)) return;
      if (e.type === 'keydown') {
        const k = (e as KeyboardEvent).key;
        if (k === 'Tab' || k.startsWith('Arrow') || k === 'Escape' || k === 'Shift') return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    const events = ['click', 'mousedown', 'pointerdown', 'keydown', 'input', 'change', 'submit', 'paste', 'drop'];
    events.forEach((n) => document.addEventListener(n, block, true));

    return () => {
      mo.disconnect();
      events.forEach((n) => document.removeEventListener(n, block, true));
      document.documentElement.classList.remove('org-suspended');
      unlockAll();
    };
  }, [active]);

  if (!active) return null;
  return (
    <div data-suspended-ok className="sticky top-0 z-30 flex items-start gap-3 border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-semibold">Your organisation is suspended</p>
        <p>You can sign in and look around, but every change is turned off and new leads are paused. Please contact support to get it reactivated.</p>
      </div>
    </div>
  );
}
