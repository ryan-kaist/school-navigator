import {
  MoveUp,
  CornerUpLeft,
  CornerUpRight,
  RotateCcw,
  ArrowUpFromLine,
  ArrowDownFromLine,
  ArrowUpCircle,
  ArrowDownCircle,
  MapPin,
  Flag,
  ChevronLeft,
  ChevronRight,
  PartyPopper,
} from 'lucide-react';
import { directionLabels, directionColors } from '../../lib/directionHelper';

// Map direction to Lucide icon component
const DIRECTION_ICONS = {
  straight: MoveUp,
  left: CornerUpLeft,
  right: CornerUpRight,
  uturn: RotateCcw,
  stairs_up: ArrowUpFromLine,
  stairs_down: ArrowDownFromLine,
  elevator_up: ArrowUpCircle,
  elevator_down: ArrowDownCircle,
  start: MapPin,
  end: Flag,
};

/**
 * Step-by-step navigation guide with direction pictograms and haptic feedback trigger.
 */
export default function StepGuide({
  steps,
  currentStep,
  isArrived,
  onNext,
  onPrev,
  startNodeName,
  endNodeName,
}) {
  const totalSteps = steps?.length || 0;
  const step = steps?.[currentStep];

  // Before navigation starts (no route calculated)
  if (!steps || totalSteps === 0) {
    return (
      <div className="glass rounded-2xl p-5 animate-slide-up">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-500/15 flex items-center justify-center">
            <MapPin size={20} className="text-primary-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-surface-200">
              {startNodeName ? `현재 위치: ${startNodeName}` : '출발지를 확인하세요'}
            </p>
            <p className="text-xs text-surface-400 mt-0.5">
              목적지를 선택하면 경로 안내를 시작합니다
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Arrived!
  if (isArrived) {
    return (
      <div className="glass rounded-2xl p-5 animate-slide-up">
        <div className="flex flex-col items-center text-center py-2">
          <div className="w-16 h-16 rounded-2xl bg-success-500/15 flex items-center justify-center mb-3">
            <PartyPopper size={28} className="text-success-500" />
          </div>
          <h3 className="text-lg font-bold text-surface-100 mb-1">목적지에 도착했습니다!</h3>
          <p className="text-sm text-surface-400">{endNodeName}</p>
        </div>
      </div>
    );
  }

  // Active navigation step
  const direction = step?.direction || 'straight';
  const DirectionIcon = DIRECTION_ICONS[direction] || MoveUp;
  const colors = directionColors[direction] || directionColors.straight;
  const label = directionLabels[direction] || '이동';

  return (
    <div className="glass rounded-2xl overflow-hidden animate-slide-up">
      {/* Progress bar */}
      <div className="h-1 bg-surface-800">
        <div
          className="h-full gradient-primary transition-all duration-500 ease-out rounded-r-full"
          style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
        />
      </div>

      <div className="p-4">
        {/* Step counter */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-surface-400">
            단계 <span className="text-primary-400">{currentStep + 1}</span> / {totalSteps}
          </span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colors.bg} ${colors.text}`}>
            {label}
          </span>
        </div>

        {/* Direction display */}
        <div className="flex items-center gap-4 mb-4">
          <div className={`w-14 h-14 rounded-2xl ${colors.bg} flex items-center justify-center shrink-0`}>
            <DirectionIcon size={28} className={colors.text} />
          </div>
          <div className="min-w-0">
            <p className="text-base font-semibold text-surface-100 leading-snug">
              {step?.instruction}
            </p>
            <p className="text-xs text-surface-400 mt-1">
              {step?.from?.name} → {step?.to?.name}
            </p>
          </div>
        </div>

        {/* Navigation buttons */}
        <div className="flex gap-3">
          <button
            onClick={onPrev}
            disabled={currentStep === 0}
            className="flex items-center justify-center gap-1 px-4 py-3 rounded-xl bg-surface-800/60 text-surface-300 text-sm font-medium hover:bg-surface-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft size={16} />
            이전
          </button>

          <button
            onClick={onNext}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl gradient-primary text-white text-sm font-semibold shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 active:scale-[0.98] transition-all"
          >
            {currentStep < totalSteps - 1 ? (
              <>
                다음 안내
                <ChevronRight size={16} />
              </>
            ) : (
              <>
                도착 확인
                <Flag size={16} />
              </>
            )}
          </button>
        </div>

        {/* Haptic support notice */}
        {step?.needsAlert && (
          <p className="text-[10px] text-surface-500 text-center mt-2">
            📳 방향 전환 시 진동으로 알려드립니다
          </p>
        )}
      </div>
    </div>
  );
}
