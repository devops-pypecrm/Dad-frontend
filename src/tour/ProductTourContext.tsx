import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  disableTourSandbox,
  enableTourSandbox,
  isTourSandboxActive,
  resetTourDummyStore,
  subscribeTourSandbox,
} from './tourSandbox';
import { PRODUCT_TOUR_STEPS, type ProductTourStep } from './tourSteps';

const TOUR_GUIDED_KEY = 'pype_training_tour_guided';
const TOUR_STEP_KEY = 'pype_training_tour_step';

interface ProductTourContextValue {
  isSandboxActive: boolean;
  isGuidedOpen: boolean;
  currentStepIndex: number;
  currentStep: ProductTourStep;
  steps: ProductTourStep[];
  startTour: (moduleIdOrStepIndex?: string | number) => void;
  startSandboxOnly: () => void;
  resumeGuidedTour: () => void;
  pauseGuidedTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  resetDummyData: () => void;
  exitSandbox: () => void;
}

const ProductTourContext = createContext<ProductTourContextValue | null>(null);

export function ProductTourProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [isSandboxActive, setIsSandboxActive] = useState<boolean>(() => isTourSandboxActive());
  const [isGuidedOpen, setIsGuidedOpen] = useState<boolean>(() => {
    try {
      return isTourSandboxActive() && sessionStorage.getItem(TOUR_GUIDED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(() => {
    try {
      const saved = Number(sessionStorage.getItem(TOUR_STEP_KEY) || '0');
      return Number.isFinite(saved) && saved >= 0 && saved < PRODUCT_TOUR_STEPS.length ? saved : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    return subscribeTourSandbox(() => {
      setIsSandboxActive(isTourSandboxActive());
    });
  }, []);

  const persistStep = useCallback((idx: number, guided: boolean) => {
    setCurrentStepIndex(idx);
    setIsGuidedOpen(guided);
    try {
      sessionStorage.setItem(TOUR_STEP_KEY, String(idx));
      sessionStorage.setItem(TOUR_GUIDED_KEY, String(guided));
    } catch {
      // ignore
    }
  }, []);

  const navigateToStep = useCallback(
    (idx: number) => {
      const bounded = Math.max(0, Math.min(PRODUCT_TOUR_STEPS.length - 1, idx));
      const step = PRODUCT_TOUR_STEPS[bounded];
      persistStep(bounded, true);
      if (location.pathname !== step.route) {
        navigate(step.route);
      }
    },
    [location.pathname, navigate, persistStep]
  );

  const startTour = useCallback(
    (moduleIdOrStepIndex?: string | number) => {
      let startIdx = 0;
      if (typeof moduleIdOrStepIndex === 'number') {
        startIdx = Math.max(0, Math.min(PRODUCT_TOUR_STEPS.length - 1, moduleIdOrStepIndex));
      } else if (typeof moduleIdOrStepIndex === 'string') {
        const foundIdx = PRODUCT_TOUR_STEPS.findIndex((s) => s.moduleId === moduleIdOrStepIndex);
        if (foundIdx >= 0) startIdx = foundIdx;
      }

      // Expand sidebar on desktop so navigation steps are clearly visible
      try {
        localStorage.setItem('sidebar-collapsed', 'false');
      } catch {
        // ignore
      }

      enableTourSandbox();
      queryClient.clear();
      const targetStep = PRODUCT_TOUR_STEPS[startIdx];
      persistStep(startIdx, true);
      navigate(targetStep.route);
      toast.success('Training Sandbox activated — showing 100% dummy data.');
    },
    [navigate, persistStep, queryClient]
  );

  const startSandboxOnly = useCallback(() => {
    enableTourSandbox();
    queryClient.clear();
    persistStep(0, false);
    navigate('/dashboard');
    toast.success('Sandbox Practice Mode enabled — explore freely with dummy data!');
  }, [navigate, persistStep, queryClient]);

  const resumeGuidedTour = useCallback(() => {
    navigateToStep(currentStepIndex);
  }, [currentStepIndex, navigateToStep]);

  const pauseGuidedTour = useCallback(() => {
    persistStep(currentStepIndex, false);
    toast.info('Guided tooltips paused — feel free to click around the dummy data! Use the top banner to resume or exit.');
  }, [currentStepIndex, persistStep]);

  const nextStep = useCallback(() => {
    if (currentStepIndex < PRODUCT_TOUR_STEPS.length - 1) {
      navigateToStep(currentStepIndex + 1);
    }
  }, [currentStepIndex, navigateToStep]);

  const prevStep = useCallback(() => {
    if (currentStepIndex > 0) {
      navigateToStep(currentStepIndex - 1);
    }
  }, [currentStepIndex, navigateToStep]);

  const goToStep = useCallback(
    (index: number) => {
      navigateToStep(index);
    },
    [navigateToStep]
  );

  const resetDummyData = useCallback(() => {
    resetTourDummyStore();
    queryClient.clear();
    toast.success('Dummy sandbox data reset to initial state.');
  }, [queryClient]);

  const exitSandbox = useCallback(() => {
    disableTourSandbox();
    try {
      sessionStorage.removeItem(TOUR_GUIDED_KEY);
      sessionStorage.removeItem(TOUR_STEP_KEY);
    } catch {
      // ignore
    }
    setIsGuidedOpen(false);
    setCurrentStepIndex(0);
    // Purge all dummy cache entries so real CRM data reloads fresh immediately
    queryClient.clear();
    navigate('/training');
    toast.success('Exited Training Sandbox — your live CRM workspace is restored.');
  }, [navigate, queryClient]);

  // Ensure guided step stays aligned if user hits next/prev quickly
  const currentStep = PRODUCT_TOUR_STEPS[currentStepIndex] || PRODUCT_TOUR_STEPS[0];

  const value = useMemo<ProductTourContextValue>(
    () => ({
      isSandboxActive,
      isGuidedOpen,
      currentStepIndex,
      currentStep,
      steps: PRODUCT_TOUR_STEPS,
      startTour,
      startSandboxOnly,
      resumeGuidedTour,
      pauseGuidedTour,
      nextStep,
      prevStep,
      goToStep,
      resetDummyData,
      exitSandbox,
    }),
    [
      isSandboxActive,
      isGuidedOpen,
      currentStepIndex,
      currentStep,
      startTour,
      startSandboxOnly,
      resumeGuidedTour,
      pauseGuidedTour,
      nextStep,
      prevStep,
      goToStep,
      resetDummyData,
      exitSandbox,
    ]
  );

  return <ProductTourContext.Provider value={value}>{children}</ProductTourContext.Provider>;
}

export function useProductTour() {
  const ctx = useContext(ProductTourContext);
  if (!ctx) {
    throw new Error('useProductTour must be used within ProductTourProvider');
  }
  return ctx;
}
