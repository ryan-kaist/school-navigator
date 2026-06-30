import { useState, useCallback } from 'react';
import * as api from '../lib/api';
import { vibrateStep, vibrateDirection, vibrateArrival, vibrateFloorChange } from '../lib/hapticFeedback';
import { needsHaptic } from '../lib/directionHelper';

/**
 * Hook for managing navigation state — route calculation, step progression, haptic feedback.
 */
export function useNavigation(mapId) {
  const [startNode, setStartNode] = useState(null);
  const [endNode, setEndNode] = useState(null);
  const [route, setRoute] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Calculate route between start and end
  const calculateRoute = useCallback(
    async (fromId, toId) => {
      if (!mapId || !fromId || !toId) return;

      setLoading(true);
      setError(null);

      try {
        const result = await api.getRoute(mapId, fromId, toId);
        setRoute(result);
        setCurrentStep(0);
        return result;
      } catch (err) {
        setError(err.message);
        setRoute(null);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [mapId]
  );

  // Navigate to the next step
  const nextStep = useCallback(() => {
    if (!route?.steps) return;

    const nextIdx = currentStep + 1;

    if (nextIdx >= route.steps.length) {
      // Arrived at destination!
      vibrateArrival();
      setCurrentStep(route.steps.length);
      return;
    }

    const step = route.steps[nextIdx];

    // Trigger appropriate haptic feedback
    const isFloorChange = ['stairs_up', 'stairs_down', 'elevator_up', 'elevator_down'].includes(step.direction);
    if (isFloorChange) {
      vibrateFloorChange();
    } else if (needsHaptic(step.direction)) {
      vibrateDirection();
    } else {
      vibrateStep();
    }

    setCurrentStep(nextIdx);
  }, [route, currentStep]);

  // Navigate to the previous step
  const prevStep = useCallback(() => {
    if (currentStep > 0) {
      vibrateStep();
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  // Go to a specific step
  const goToStep = useCallback((idx) => {
    setCurrentStep(idx);
  }, []);

  // Reset navigation
  const reset = useCallback(() => {
    setEndNode(null);
    setRoute(null);
    setCurrentStep(0);
    setError(null);
  }, []);

  const isArrived = route?.steps && currentStep >= route.steps.length;
  const totalSteps = route?.steps?.length || 0;
  const currentStepData = route?.steps?.[currentStep] || null;

  return {
    startNode,
    setStartNode,
    endNode,
    setEndNode,
    route,
    currentStep,
    currentStepData,
    totalSteps,
    isArrived,
    loading,
    error,
    calculateRoute,
    nextStep,
    prevStep,
    goToStep,
    reset,
  };
}
