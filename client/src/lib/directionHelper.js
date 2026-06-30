/**
 * Direction display helpers for navigation steps.
 * Maps direction codes to Korean labels, icons, and colors.
 */

// Lucide icon component names for each direction
export const directionIcons = {
  straight: 'MoveUp',
  left: 'CornerUpLeft',
  right: 'CornerUpRight',
  uturn: 'RotateCcw',
  stairs_up: 'ArrowUpFromLine',
  stairs_down: 'ArrowDownFromLine',
  elevator_up: 'ArrowUpCircle',
  elevator_down: 'ArrowDownCircle',
  start: 'MapPin',
  end: 'Flag',
};

// Korean labels
export const directionLabels = {
  straight: '직진',
  left: '좌회전',
  right: '우회전',
  uturn: 'U턴',
  stairs_up: '계단 위로',
  stairs_down: '계단 아래로',
  elevator_up: '엘리베이터 위로',
  elevator_down: '엘리베이터 아래로',
  start: '출발',
  end: '도착',
};

// Color theme per direction type
export const directionColors = {
  straight: { bg: 'bg-primary-500/20', text: 'text-primary-400', hex: '#818cf8' },
  left: { bg: 'bg-warning-500/20', text: 'text-warning-500', hex: '#f59e0b' },
  right: { bg: 'bg-warning-500/20', text: 'text-warning-500', hex: '#f59e0b' },
  uturn: { bg: 'bg-danger-500/20', text: 'text-danger-500', hex: '#ef4444' },
  stairs_up: { bg: 'bg-success-500/20', text: 'text-success-500', hex: '#10b981' },
  stairs_down: { bg: 'bg-success-500/20', text: 'text-success-500', hex: '#10b981' },
  elevator_up: { bg: 'bg-teal-500/20', text: 'text-teal-400', hex: '#2dd4bf' },
  elevator_down: { bg: 'bg-teal-500/20', text: 'text-teal-400', hex: '#2dd4bf' },
  start: { bg: 'bg-primary-500/20', text: 'text-primary-400', hex: '#818cf8' },
  end: { bg: 'bg-accent-500/20', text: 'text-accent-400', hex: '#c084fc' },
};

/**
 * Determine if a direction change should trigger haptic feedback.
 */
export function needsHaptic(direction) {
  return direction !== 'straight';
}
