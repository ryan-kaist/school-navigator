import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navigation, ChevronRight, Layers, ArrowUpCircle } from 'lucide-react';
import Header from '../components/shared/Header';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import RouteMap from '../components/navi/RouteMap';
import StepGuide from '../components/navi/StepGuide';
import DestinationPicker from '../components/navi/DestinationPicker';
import { useNavigation } from '../hooks/useNavigation';
import * as api from '../lib/api';
import { directionIcons, directionColors } from '../lib/directionHelper';

/**
 * Mobile-first client navigation page.
 * Uses QR checkpoint start location and destination search to calculate path.
 * Adaptively switches layout to horizontal split for desktop view and displays steps history.
 */
export default function NaviPage() {
  const [searchParams] = useSearchParams();
  const startId = searchParams.get('start');

  const [mapData, setMapData] = useState(null); // Active floor map details
  const [maps, setMaps] = useState([]);
  const [allNodes, setAllNodes] = useState([]); // Nodes from all floors for picking
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Load all maps and aggregate all nodes globally
  const initData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const allMaps = await api.getMaps();
      setMaps(allMaps);

      const nodeAggregator = [];
      let initialActiveMap = null;

      for (const m of allMaps) {
        const fullMap = await api.getMap(m.id);
        nodeAggregator.push(...fullMap.nodes);
        
        // Find which map holds the starting node
        if (startId && fullMap.nodes.some((n) => n.id === startId)) {
          initialActiveMap = fullMap;
        }
      }

      setAllNodes(nodeAggregator);

      // If no start node matches or not provided, default to first map
      if (!initialActiveMap && allMaps.length > 0) {
        initialActiveMap = await api.getMap(allMaps[0].id);
      }

      if (initialActiveMap) {
        setMapData(initialActiveMap);
      } else {
        setError('등록된 지도 데이터가 없습니다. 관리자 대시보드에서 등록해 주세요.');
      }
    } catch (err) {
      setError('데이터 로드 실패: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [startId]);

  useEffect(() => {
    initData();
  }, [initData]);

  // Navigation hook
  const navigation = useNavigation(mapData?.id);
  const {
    startNode,
    setStartNode,
    endNode,
    setEndNode,
    route,
    currentStep,
    currentStepData,
    totalSteps,
    isArrived,
    loading: routeLoading,
    error: routeError,
    calculateRoute,
    nextStep,
    prevStep,
    goToStep,
    reset,
  } = navigation;

  // Set start node once allNodes is populated
  useEffect(() => {
    if (startId && allNodes.length > 0) {
      const node = allNodes.find((n) => n.id === startId);
      if (node) setStartNode(node);
    }
  }, [startId, allNodes, setStartNode]);

  // Dynamic floor switching: Switch mapData as navigation steps proceed to different floors
  useEffect(() => {
    if (currentStepData?.from?.map_id) {
      const activeMapId = currentStepData.from.map_id;
      if (mapData && mapData.id !== activeMapId) {
        api.getMap(activeMapId)
          .then(setMapData)
          .catch((err) => console.error('Failed to switch floor map:', err));
      }
    }
  }, [currentStepData, mapData]);

  // Handle destination selection
  const handleSelectDestination = useCallback(
    async (node) => {
      setEndNode(node);
      if (startNode) {
        await calculateRoute(startNode.id, node.id);
      }
    },
    [startNode, setEndNode, calculateRoute]
  );

  // ── Loading state ────────────────────────────────
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-950">
        <LoadingSpinner size="lg" text="길찾기 데이터를 불러오는 중..." />
      </div>
    );
  }

  // ── Error state ──────────────────────────────────
  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-surface-950 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-danger-500/15 flex items-center justify-center mb-4">
          <Navigation size={28} className="text-danger-500" />
        </div>
        <h2 className="text-lg font-bold text-surface-200 mb-2">오류가 발생했습니다</h2>
        <p className="text-sm text-surface-400 mb-6">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 rounded-xl gradient-primary text-white text-sm font-medium"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-surface-950 overflow-hidden">
      {/* Header */}
      <Header
        title="학교 길찾기"
        subtitle={startNode ? `현재 위치: ${startNode.name} (${startNode.floor}층)` : '위치를 확인하세요'}
      />

      {/* Info bar — start and destination */}
      <div className="px-4 py-3 border-b border-surface-700/40 glass shrink-0 z-10">
        <div className="flex items-center gap-2">
          {/* Start */}
          <div className="flex-1 flex items-center gap-2 min-w-0">
            <div className="w-3 h-3 rounded-full bg-primary-500 shrink-0 shadow-md shadow-primary-500/30" />
            <span className="text-sm text-surface-200 truncate">
              {startNode ? `${startNode.name} (${startNode.floor}F)` : 'QR 스캔 필요'}
            </span>
          </div>

          <ChevronRight size={16} className="text-surface-600 shrink-0" />

          {/* Destination button */}
          <button
            onClick={() => setPickerOpen(true)}
            className={`flex-1 flex items-center gap-2 min-w-0 px-3 py-2 rounded-lg transition-colors text-left ${
              endNode
                ? 'bg-accent-500/10 border border-accent-500/20'
                : 'bg-surface-800/60 border border-surface-700/40 hover:border-primary-500/40'
            }`}
          >
            <div
              className={`w-3 h-3 rounded-full shrink-0 ${
                endNode ? 'bg-accent-500 shadow-md shadow-accent-500/30' : 'bg-surface-600'
              }`}
            />
            <span
              className={`text-sm truncate ${
                endNode ? 'text-accent-300 font-medium' : 'text-surface-400'
              }`}
            >
              {endNode ? `${endNode.name} (${endNode.floor}F)` : '목적지를 선택하세요'}
            </span>
          </button>
        </div>

        {/* Route error */}
        {routeError && (
          <p className="text-xs text-danger-500 mt-2 px-1">{routeError}</p>
        )}
      </div>

      {/* Responsive Content Container */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0 relative">
        {/* Left Side: Map Viewport */}
        <main className="flex-1 overflow-hidden p-4 flex flex-col justify-center min-h-0 relative">
          {mapData && (
            <div className="flex-1 min-h-0 flex flex-col justify-center">
              <RouteMap
                map={mapData}
                route={route}
                currentStep={currentStep}
                startNodeId={startNode?.id}
                endNodeId={endNode?.id}
              />
            </div>
          )}

          {routeLoading && (
            <div className="absolute inset-0 bg-surface-950/40 backdrop-blur-sm z-30 flex items-center justify-center">
              <LoadingSpinner size="sm" text="최적 경로 계산 중..." />
            </div>
          )}
        </main>

        {/* Right Side: Step Histroy & Controls */}
        <div className="w-full md:w-80 lg:w-96 p-4 shrink-0 flex flex-col justify-between max-md:pb-4 md:border-l border-surface-700/40 glass overflow-hidden">
          {/* Step history - Desktop only */}
          <div className="flex-1 overflow-y-auto max-md:hidden pr-1 mb-4">
            <h4 className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Layers size={12} />
              전체 이동 경로 ({route?.steps?.length || 0}단계)
            </h4>
            
            {route?.steps && route.steps.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {route.steps.map((step, idx) => {
                  const colorMap = directionColors[step.direction] || directionColors.straight;
                  return (
                    <div
                      key={idx}
                      onClick={() => goToStep(idx)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all duration-200 flex gap-3 items-start ${
                        currentStep === idx
                          ? 'bg-primary-500/15 border-primary-500/35 ring-1 ring-primary-500/10'
                          : 'bg-surface-900/50 border-surface-800 hover:bg-surface-800/40'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${colorMap.bg} ${colorMap.text}`}>
                        <span className="text-xs font-bold">{idx + 1}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-surface-200">
                          {step.from.name} → {step.to.name}
                        </p>
                        <p className="text-[11px] text-surface-400 mt-1 line-clamp-2">
                          {step.instruction}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-center text-surface-500">
                <Navigation size={24} className="mb-2 opacity-30" />
                <p className="text-xs">목적지를 지정하면</p>
                <p className="text-xs">이동 경로 리스트가 표시됩니다.</p>
              </div>
            )}
          </div>

          {/* Step Controller (Haptic navigation action block) */}
          <div className="shrink-0">
            <StepGuide
              steps={route?.steps}
              currentStep={currentStep}
              isArrived={isArrived}
              onNext={nextStep}
              onPrev={prevStep}
              startNodeName={startNode?.name}
              endNodeName={endNode?.name}
            />
          </div>
        </div>
      </div>

      {/* Destination Picker Modal */}
      <DestinationPicker
        nodes={allNodes}
        isOpen={pickerOpen}
        onSelect={handleSelectDestination}
        onClose={() => setPickerOpen(false)}
        excludeNodeId={startNode?.id}
      />
    </div>
  );
}
