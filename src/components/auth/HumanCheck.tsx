import { Check, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { HumanCheckStatus } from './useHumanCheck';

/**
 * PypeCRM-styled "I'm not a robot" check backed by Google reCAPTCHA v3
 * (invisible). Google's own widget is never shown; the badge is hidden in
 * index.css and the required attribution text is rendered below instead.
 *
 * The site key comes from GET /api/public/recaptcha-config — when the server
 * has no keys configured, `enabled` is false and nothing renders.
 */

export function HumanCheck({ status, onVerify, highlight }: { status: HumanCheckStatus; onVerify: () => void; highlight?: boolean }) {
    if (status === 'off') return null;
    const verified = status === 'verified';
    const busy = status === 'verifying' || status === 'loading';

    return (
        <div className="space-y-1.5">
            <button
                type="button"
                onClick={onVerify}
                disabled={busy || verified}
                aria-pressed={verified}
                aria-label="I'm not a robot"
                className={cn(
                    'group w-full flex items-center gap-3 rounded-[10px] border px-3.5 py-3 text-left transition-all duration-300 select-none',
                    verified
                        ? 'border-[hsl(var(--chart-5))]/50 bg-[hsl(var(--chart-5))]/[0.06]'
                        : highlight && !busy
                            ? 'border-red-400 bg-red-50/60 animate-[shake_0.35s_ease-in-out]'
                            : 'border-input bg-white hover:border-[hsl(var(--chart-5))]/50',
                    !verified && !busy && 'cursor-pointer',
                )}
            >
                {/* custom checkbox */}
                <span className={cn(
                    'relative h-7 w-7 shrink-0 rounded-[8px] border-2 flex items-center justify-center transition-all duration-300',
                    verified ? 'border-[hsl(var(--chart-5))] bg-[hsl(var(--chart-5))] scale-100'
                        : busy ? 'border-transparent'
                            : 'border-gray-300 bg-white group-hover:border-[hsl(var(--chart-5))]/70',
                )}>
                    {busy && <Loader2 className="h-6 w-6 animate-spin text-[hsl(var(--chart-5))]" />}
                    {verified && <Check className="h-4.5 w-4.5 text-white animate-in zoom-in-50 duration-300" strokeWidth={3} />}
                    {status === 'error' && <RotateCcw className="h-3.5 w-3.5 text-red-500" />}
                </span>

                <span className="flex-1 min-w-0">
                    <span className={cn('block text-sm font-medium', verified ? 'text-[hsl(var(--chart-5))]' : 'text-foreground')}>
                        {verified ? "You're verified" : status === 'verifying' ? 'Checking…' : status === 'loading' ? 'Loading security check…' : "I'm not a robot"}
                    </span>
                    <span className="block text-[11px] text-muted-foreground leading-tight">
                        {status === 'error'
                            ? 'Security check could not load. Tap to retry, or disable ad-blockers.'
                            : verified ? 'Human check passed' : busy ? 'Running a quick security check' : 'Tap to confirm before signing in'}
                    </span>
                </span>

                {/* brand mark */}
                <span className="flex flex-col items-center shrink-0 pl-2 border-l border-border/70">
                    <ShieldCheck className={cn('h-6 w-6 transition-colors', verified ? 'text-[hsl(var(--chart-5))]' : 'text-gray-400')} strokeWidth={1.75} />
                    <span className="text-[9px] font-semibold tracking-wide text-muted-foreground mt-0.5">PYPE SHIELD</span>
                </span>
            </button>
            <p className="text-[10px] leading-snug text-muted-foreground text-center px-2">
                Protected by reCAPTCHA. Google{' '}
                <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="underline hover:text-foreground">Privacy Policy</a>{' '}and{' '}
                <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="underline hover:text-foreground">Terms</a>{' '}apply.
            </p>
        </div>
    );
}
