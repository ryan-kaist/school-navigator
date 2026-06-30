/**
 * Haptic feedback utilities using the Web Vibration API.
 * Provides graceful fallback for unsupported browsers/devices.
 */

const isSupported = typeof navigator !== 'undefined' && 'vibrate' in navigator;

function vibrate(pattern) {
  if (!isSupported) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

/** Quick tap — next step confirmation */
export function vibrateStep() {
  return vibrate([50]);
}

/** Direction change alert — short-long pattern */
export function vibrateDirection() {
  return vibrate([100, 50, 200]);
}

/** Arrival celebration — triple pulse */
export function vibrateArrival() {
  return vibrate([100, 50, 100, 50, 100]);
}

/** Floor change alert — long pulse */
export function vibrateFloorChange() {
  return vibrate([300]);
}

/** Check if vibration is supported */
export function isVibrationSupported() {
  return isSupported;
}
