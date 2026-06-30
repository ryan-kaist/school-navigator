import { useRef, useState, useEffect } from 'react';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

/**
 * Read-only route visualization on the floor plan.
 * Draws the calculated path with animated line, markers, and supports Pan & Zoom.
 * Ensures map image and SVG overlay bounds are perfectly aligned under any ratio.
 */
export default function RouteMap({ map, route, currentStep, startNodeId, endNodeId }) {
  const containerRef = useRef(null);
  const ratioContainerRef = useRef(null);

  // Pan & Zoom States
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Touch gesture states
  const [touchStartDist, setTouchStartDist] = useState(null);
  const [touchStartZoom, setTouchStartZoom] = useState(1);

  const imageUrl = map?.image_filename ? `/uploads/${map.image_filename}` : null;
  const nodes = map?.nodes || [];
  const pathNodes = route?.path || [];
  const steps = route?.steps || [];
  const imageWidth = map?.image_width || 1000;
  const imageHeight = map?.image_height || 1000;

  // Aspect ratio definition
  const aspectRatio = imageWidth / imageHeight;

  if (!imageUrl) return null;

  const findNode = (id) => nodes.find((n) => n.id === id);

  // Build SVG path segment string that is only visible for the current floor
  const drawFloorPath = () => {
    const segments = [];
    for (let i = 0; i < pathNodes.length - 1; i++) {
      const from = pathNodes[i];
      const to = pathNodes[i + 1];
      
      // Render only if both nodes are on the currently active floor
      if (from.map_id === map.id && to.map_id === map.id) {
        segments.push(`M ${from.x * 100} ${from.y * 100} L ${to.x * 100} ${to.y * 100}`);
      }
    }
    return segments.join(' ');
  };

  // ── Drag & Pan handlers ──────────────────────────
  
  const handleMouseDown = (e) => {
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (!isPanning) return;
    setPan((prev) => ({
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y,
    }));
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  // Wheel Zoom
  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    const nextZoom = e.deltaY < 0 ? zoom * zoomFactor : zoom / zoomFactor;
    const boundedZoom = Math.max(0.8, Math.min(6, nextZoom));
    
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    setPan((prev) => ({
      x: mouseX - (mouseX - prev.x) * (boundedZoom / zoom),
      y: mouseY - (mouseY - prev.y) * (boundedZoom / zoom),
    }));
    setZoom(boundedZoom);
  };

  // Touch Pan & Pinch Zoom
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsPanning(true);
      setPanStart({
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y,
      });
    } else if (e.touches.length === 2) {
      setIsPanning(false);
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setTouchStartDist(dist);
      setTouchStartZoom(zoom);
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 1 && isPanning) {
      setPan((prev) => ({
        x: e.touches[0].clientX - panStart.x,
        y: e.touches[0].clientY - panStart.y,
      }));
    } else if (e.touches.length === 2 && touchStartDist) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchStartDist;
      const nextZoom = Math.max(0.8, Math.min(6, touchStartZoom * factor));
      
      const rect = containerRef.current.getBoundingClientRect();
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      
      setPan((prev) => ({
        x: midX - (midX - prev.x) * (nextZoom / zoom),
        y: midY - (midY - prev.y) * (nextZoom / zoom),
      }));
      setZoom(nextZoom);
    }
  };

  const handleTouchEnd = () => {
    setIsPanning(false);
    setTouchStartDist(null);
  };

  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomIn = () => {
    setZoom((z) => Math.min(6, z * 1.25));
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(0.8, z / 1.25));
  };

  // Get current step's "from" node for position highlighting
  const currentFromNode = steps[currentStep]?.from;
  const isArrived = currentStep >= steps.length && steps.length > 0;

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative select-none overflow-hidden rounded-xl border border-surface-700/40 bg-surface-900/50 cursor-grab active:cursor-grabbing w-full h-[55vh] md:h-[65vh]"
    >
      {/* Zoomable / Pannable content wrapper */}
      <div
        className="absolute inset-0 origin-top-left flex items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          width: '100%',
          height: '100%',
        }}
      >
        {/* 
          Image Ratio Container:
          Constrains SVG boundary to match the image boundary exactly under any viewport.
        */}
        <div
          ref={ratioContainerRef}
          className="relative max-w-full max-h-full"
          style={{
            aspectRatio: aspectRatio,
            width: aspectRatio > 1 ? '100%' : 'auto',
            height: aspectRatio > 1 ? 'auto' : '100%',
          }}
        >
          {/* Background image */}
          <img
            src={imageUrl}
            alt={map.name}
            className="w-full h-full block pointer-events-none"
            draggable={false}
          />

          {/* SVG overlay */}
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ pointerEvents: 'none' }}
          >
            <defs>
              {/* Arrow marker for path direction */}
              <marker
                id="arrowhead"
                markerWidth="8"
                markerHeight="6"
                refX="4"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="#818cf8" />
              </marker>

              {/* Glow filter */}
              <filter id="glow">
                <feGaussianBlur stdDeviation="0.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* All edges of this map (dimmed) */}
            {map?.edges?.map((edge) => {
              const from = findNode(edge.from_node);
              const to = findNode(edge.to_node);
              if (!from || !to) return null;
              return (
                <line
                  key={edge.id}
                  x1={from.x * 100}
                  y1={from.y * 100}
                  x2={to.x * 100}
                  y2={to.y * 100}
                  stroke="rgba(99, 102, 241, 0.12)"
                  strokeWidth="0.4"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Route path segment for current floor (highlighted) */}
            {pathNodes.length >= 2 && (
              <>
                {/* Path glow */}
                <path
                  d={drawFloorPath()}
                  fill="none"
                  stroke="rgba(99, 102, 241, 0.3)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#glow)"
                />
                {/* Main path */}
                <path
                  d={drawFloorPath()}
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="0.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  markerMid="url(#arrowhead)"
                  className="animate-draw-path"
                  style={{ strokeDasharray: 300, strokeDashoffset: 300 }}
                />
              </>
            )}

            {/* Inter-floor path visualizers (Draw portals pointing to next floor) */}
            {steps.map((step, idx) => {
              const fromNode = pathNodes.find(n => n.id === step.from.id);
              const toNode = pathNodes.find(n => n.id === step.to.id);

              if (fromNode && toNode && fromNode.map_id !== toNode.map_id) {
                if (fromNode.map_id === map.id) {
                  const isUp = ['stairs_up', 'elevator_up'].includes(step.direction);
                  return (
                    <g key={`portal-${idx}`}>
                      <line
                        x1={fromNode.x * 100}
                        y1={fromNode.y * 100}
                        x2={fromNode.x * 100}
                        y2={(fromNode.y - 0.04) * 100}
                        stroke="#ef4444"
                        strokeWidth="0.5"
                        strokeDasharray="0.6 0.6"
                      />
                      <polygon
                        points={isUp 
                          ? `${fromNode.x * 100},${(fromNode.y - 0.05) * 100} ${fromNode.x * 100 - 1.2},${(fromNode.y - 0.03) * 100} ${fromNode.x * 100 + 1.2},${(fromNode.y - 0.03) * 100}` 
                          : `${fromNode.x * 100},${(fromNode.y - 0.03) * 100} ${fromNode.x * 100 - 1.2},${(fromNode.y - 0.05) * 100} ${fromNode.x * 100 + 1.2},${(fromNode.y - 0.05) * 100}`
                        }
                        fill="#ef4444"
                      />
                      <text
                        x={fromNode.x * 100}
                        y={(fromNode.y - 0.06) * 100}
                        textAnchor="middle"
                        fill="#ef4444"
                        fontSize="1.2"
                        fontWeight="bold"
                      >
                        {isUp ? `${toNode.floor || 2}F로 이동 ▲` : `${toNode.floor || 1}F로 이동 ▼`}
                      </text>
                    </g>
                  );
                }
              }
              return null;
            })}

            {/* Waypoint dots (only on active floor) */}
            {pathNodes.slice(1, -1).map((node) => {
              if (node.map_id !== map.id) return null;
              return (
                <circle
                  key={`wp-${node.id}`}
                  cx={node.x * 100}
                  cy={node.y * 100}
                  r="0.6"
                  fill="#a5b4fc"
                  stroke="#0f172a"
                  strokeWidth="0.2"
                />
              );
            })}

            {/* Start marker */}
            {pathNodes.length > 0 && pathNodes[0].map_id === map.id && (
              <g>
                <circle
                  cx={pathNodes[0].x * 100}
                  cy={pathNodes[0].y * 100}
                  r="1.6"
                  fill="rgba(99, 102, 241, 0.2)"
                  className="animate-pulse-marker"
                />
                <circle
                  cx={pathNodes[0].x * 100}
                  cy={pathNodes[0].y * 100}
                  r="1"
                  fill="#6366f1"
                  stroke="#0f172a"
                  strokeWidth="0.3"
                  filter="url(#glow)"
                />
                <text
                  x={pathNodes[0].x * 100}
                  y={pathNodes[0].y * 100 - 2.2}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="1.4"
                  fontWeight="700"
                  fontFamily="var(--font-sans)"
                >
                  출발
                </text>
              </g>
            )}

            {/* End marker */}
            {pathNodes.length > 1 && pathNodes[pathNodes.length - 1].map_id === map.id && (
              <g>
                <circle
                  cx={pathNodes[pathNodes.length - 1].x * 100}
                  cy={pathNodes[pathNodes.length - 1].y * 100}
                  r={isArrived ? '1.8' : '1.2'}
                  fill={isArrived ? 'rgba(16, 185, 129, 0.25)' : 'rgba(168, 85, 247, 0.2)'}
                  className={isArrived ? 'animate-pulse-marker' : ''}
                />
                <circle
                  cx={pathNodes[pathNodes.length - 1].x * 100}
                  cy={pathNodes[pathNodes.length - 1].y * 100}
                  r="1"
                  fill={isArrived ? '#10b981' : '#a855f7'}
                  stroke="#0f172a"
                  strokeWidth="0.3"
                  filter="url(#glow)"
                />
                <text
                  x={pathNodes[pathNodes.length - 1].x * 100}
                  y={pathNodes[pathNodes.length - 1].y * 100 - 2.2}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="1.4"
                  fontWeight="700"
                  fontFamily="var(--font-sans)"
                >
                  {isArrived ? '도착!' : '목적지'}
                </text>
              </g>
            )}

            {/* Current position indicator */}
            {currentFromNode && currentFromNode.map_id === map.id && !isArrived && (
              <g>
                <circle
                  cx={currentFromNode.x * 100}
                  cy={currentFromNode.y * 100}
                  r="2"
                  fill="rgba(16, 185, 129, 0.15)"
                  className="animate-pulse-marker"
                />
                <circle
                  cx={currentFromNode.x * 100}
                  cy={currentFromNode.y * 100}
                  r="0.9"
                  fill="#10b981"
                  stroke="white"
                  strokeWidth="0.3"
                  filter="url(#glow)"
                />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Floating Minipanel for Zoom Actions */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2 z-30">
        <button
          onClick={(e) => { e.stopPropagation(); handleZoomIn(); }}
          className="w-10 h-10 rounded-xl glass hover:bg-surface-800 text-surface-200 flex items-center justify-center transition-all shadow-lg active:scale-95"
          type="button"
          title="확대"
        >
          <ZoomIn size={18} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleZoomOut(); }}
          className="w-10 h-10 rounded-xl glass hover:bg-surface-800 text-surface-200 flex items-center justify-center transition-all shadow-lg active:scale-95"
          type="button"
          title="축소"
        >
          <ZoomOut size={18} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleResetZoom(); }}
          className="w-10 h-10 rounded-xl glass hover:bg-surface-800 text-surface-200 flex items-center justify-center transition-all shadow-lg active:scale-95"
          type="button"
          title="초기화"
        >
          <Maximize size={18} />
        </button>
      </div>
    </div>
  );
}
