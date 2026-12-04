import React, { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  FlaskConical,
  Lightbulb,
  LogOut,
  MousePointerClick,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProductTour } from '@/tour/ProductTourContext';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 8;
const CARD_WIDTH = 390;

export function TrainingSandboxBanner() {
  const {
    isSandboxActive,
    isGuidedOpen,
    currentStepIndex,
    steps,
    resumeGuidedTour,
    resetDummyData,
    exitSandbox,
  } = useProductTour();

  if (!isSandboxActive) return null;

  return (
    <div className="sticky top-0 z-40 w-full bg-gradient-to-r from-[#20243A] via-[#3a2459] to-[#20243A] text-white border-b border-white/15 px-3 sm:px-5 py-2 shadow-md">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-300/30 shrink-0">
            <FlaskConical className="h-3.5 w-3.5" />
            Sandbox Mode
          </span>
          <p className="text-xs sm:text-sm font-medium text-white/90 truncate">
            Showing <strong className="text-white font-semibold">100% Dummy Training Data</strong> — your real organisation data is untouched.
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isGuidedOpen && (
            <Button
              size="sm"
              variant="secondary"
              onClick={resumeGuidedTour}
              className="h-7 px-2.5 text-xs font-semibold rounded-[8px] bg-white/15 text-white hover:bg-white/25 border border-white/20 gap-1.5"
            >
              <Play className="h-3 w-3 fill-current" />
              Resume Tour ({currentStepIndex + 1}/{steps.length})
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={resetDummyData}
            className="h-7 px-2.5 text-xs font-medium rounded-[8px] text-white/85 hover:text-white hover:bg-white/10 gap-1"
            title="Reset all dummy records back to initial state"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Reset Dummy Data</span>
          </Button>
          <Button
            size="sm"
            onClick={exitSandbox}
            className="h-7 px-3 text-xs font-semibold rounded-[8px] bg-rose-500 hover:bg-rose-600 text-white gap-1.5 shadow-sm"
          >
            <LogOut className="h-3 w-3" />
            Exit Tour
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ProductTourOverlay() {
  const {
    isSandboxActive,
    isGuidedOpen,
    currentStepIndex,
    currentStep,
    steps,
    nextStep,
    prevStep,
    goToStep,
    pauseGuidedTour,
    exitSandbox,
  } = useProductTour();

  const location = useLocation();
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ w: typeof window !== 'undefined' ? window.innerWidth : 1280, h: typeof window !== 'undefined' ? window.innerHeight : 800 });

  const isRouteAligned = location.pathname === currentStep.route;
  const isLastStep = currentStepIndex === steps.length - 1;

  // Locate and track the target DOM element across route transitions, lazy loads, scroll & resize
  useLayoutEffect(() => {
    if (!isSandboxActive || !isGuidedOpen) {
      setRect(null);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let scrolledForStep = false;

    const updateMeasurement = () => {
      if (cancelled) return;
      setViewport({ w: window.innerWidth, h: window.innerHeight });

      if (!currentStep.selector || currentStep.placement === 'center' || !isRouteAligned) {
        setRect(null);
        return;
      }

      const el = document.querySelector(currentStep.selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        if (attempts < 25) {
          attempts += 1;
          retryTimer = setTimeout(updateMeasurement, 120);
        }
        return;
      }

      const raw = el.getBoundingClientRect();
      if (raw.width === 0 || raw.height === 0) {
        setRect(null);
        if (attempts < 25) {
          attempts += 1;
          retryTimer = setTimeout(updateMeasurement, 120);
        }
        return;
      }

      if (!scrolledForStep) {
        scrolledForStep = true;
        const outOfView = raw.top < 64 || raw.bottom > window.innerHeight - 40;
        if (outOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
          retryTimer = setTimeout(updateMeasurement, 260);
        }
      }

      const clampedHeight = Math.min(raw.height, window.innerHeight - 110);
      const clampedTop = Math.max(52, raw.top);

      setRect({
        top: clampedTop - PADDING,
        left: Math.max(6, raw.left - PADDING),
        width: Math.min(raw.width + PADDING * 2, window.innerWidth - 12),
        height: clampedHeight + PADDING * 2,
      });

      if (!resizeObserver && typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => updateMeasurement());
        resizeObserver.observe(el);
      }
    };

    updateMeasurement();

    const onScrollOrResize = () => updateMeasurement();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [isSandboxActive, isGuidedOpen, currentStep, isRouteAligned]);

  // Keyboard navigation (Left / Right / Escape)
  useEffect(() => {
    if (!isSandboxActive || !isGuidedOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextStep();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevStep();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        pauseGuidedTour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSandboxActive, isGuidedOpen, nextStep, prevStep, pauseGuidedTour]);

  if (!isSandboxActive || !isGuidedOpen || typeof document === 'undefined') {
    return null;
  }

  // Compute smart popover position relative to spotlight cutout (always clamped in viewport)
  const cardWidth = Math.min(CARD_WIDTH, viewport.w - 24);
  const estimatedCardHeight = 290;
  const gap = 16;

  let cardStyle: React.CSSProperties;
  if (!rect || viewport.w < 640) {
    cardStyle = {
      top: viewport.w < 640 ? Math.max(68, viewport.h - estimatedCardHeight - 20) : Math.max(80, (viewport.h - estimatedCardHeight) / 2),
      left: Math.max(12, (viewport.w - cardWidth) / 2),
      width: cardWidth,
    };
  } else {
    const pref = currentStep.placement || 'bottom';
    let top = rect.top + rect.height + gap;
    let left = rect.left;

    if (pref === 'right' && rect.left + rect.width + gap + cardWidth <= viewport.w - 12) {
      left = rect.left + rect.width + gap;
      top = Math.min(Math.max(64, rect.top), viewport.h - estimatedCardHeight - 16);
    } else if (pref === 'left' && rect.left - gap - cardWidth >= 12) {
      left = rect.left - gap - cardWidth;
      top = Math.min(Math.max(64, rect.top), viewport.h - estimatedCardHeight - 16);
    } else if (pref === 'top' || rect.top + rect.height + gap + estimatedCardHeight > viewport.h - 12) {
      if (rect.top - gap - estimatedCardHeight >= 60) {
        top = rect.top - gap - estimatedCardHeight;
      } else {
        // Large section covering most height: dock neatly at bottom-right inside viewport
        top = Math.max(68, viewport.h - estimatedCardHeight - 20);
        left = viewport.w - cardWidth - 24;
      }
    }

    left = Math.max(12, Math.min(left, viewport.w - cardWidth - 12));
    top = Math.max(60, Math.min(top, viewport.h - estimatedCardHeight - 12));

    cardStyle = { top, left, width: cardWidth };
  }

  const progressPct = Math.round(((currentStepIndex + 1) / steps.length) * 100);

  return createPortal(
    <div className="fixed inset-0 z-[90] pointer-events-none select-none">
      {/* Dark backdrop with smooth rounded spotlight cutout */}
      <svg className="fixed inset-0 w-full h-full pointer-events-auto" onClick={pauseGuidedTour}>
        <defs>
          <mask id="pype-tour-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {rect && (
              <rect
                x={rect.left}
                y={rect.top}
                width={rect.width}
                height={rect.height}
                rx={14}
                ry={14}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(15, 18, 32, 0.62)"
          mask="url(#pype-tour-spotlight-mask)"
        />
      </svg>

      {/* Animated spotlight focus ring — pointer-events-none so user can inspect/hover target */}
      <AnimatePresence>
        {rect && (
          <motion.div
            key={`ring-${currentStep.id}`}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{
              opacity: 1,
              scale: 1,
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed rounded-[14px] ring-2 ring-[#9654B5] shadow-[0_0_0_4px_rgba(150,84,181,0.28),0_0_28px_rgba(69,184,61,0.35)] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Guided Popover Card */}
      <motion.div
        key={currentStep.id}
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        style={cardStyle}
        onClick={(e) => e.stopPropagation()}
        className="fixed z-[95] pointer-events-auto rounded-2xl bg-card text-card-foreground border border-border shadow-2xl overflow-hidden select-text"
      >
        {/* Top Progress Bar */}
        <div className="h-1 w-full bg-muted overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#9654B5] to-[#45B83D] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {/* Header Row: Chapter jumper + step badge + close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#9654B5]/12 text-[#9654B5]">
                <Compass className="h-3 w-3" />
                {currentStep.chapter}
              </span>
              <select
                aria-label="Jump to tour step"
                value={currentStepIndex}
                onChange={(e) => goToStep(Number(e.target.value))}
                className="text-[11px] font-medium bg-muted/60 hover:bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 border border-border/60 focus:outline-none cursor-pointer max-w-[140px] truncate"
              >
                {steps.map((s, idx) => (
                  <option key={s.id} value={idx}>
                    {idx + 1}. {s.chapter}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-semibold text-muted-foreground">
                {currentStepIndex + 1} / {steps.length}
              </span>
              <button
                type="button"
                onClick={pauseGuidedTour}
                title="Minimize tooltip & explore dummy data freely"
                className="h-6 w-6 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Step Title & Body */}
          <div className="space-y-1.5">
            <h3 className="text-base font-bold font-poppins text-foreground leading-snug flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#9654B5] shrink-0" />
              {currentStep.title}
            </h3>
            <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
              {currentStep.description}
            </p>
          </div>

          {/* Optional Pro Tip */}
          {currentStep.tip && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-3 py-2">
              <Lightbulb className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-foreground/85 leading-relaxed">{currentStep.tip}</p>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={pauseGuidedTour}
              className="h-8 px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground gap-1 rounded-[8px]"
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              Practice Here
            </Button>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={prevStep}
                disabled={currentStepIndex === 0}
                className="h-8 px-2.5 text-xs rounded-[8px]"
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-0.5" />
                Back
              </Button>

              {isLastStep ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={exitSandbox}
                  className="h-8 px-3.5 text-xs font-semibold rounded-[8px] bg-[#45B83D] hover:bg-[#3da535] text-white gap-1 shadow-sm"
                >
                  Finish &amp; Exit
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={nextStep}
                  className="h-8 px-3.5 text-xs font-semibold rounded-[8px] bg-[#9654B5] hover:bg-[#8446a1] text-white gap-1 shadow-sm"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
