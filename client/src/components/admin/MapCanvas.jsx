import { useRef, useState, useCallback, useEffect } from 'react';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

/**
 * Interactive map canvas with SVG overlay for editing checkpoints and edges.
 * Ensures the image and SVG boundaries are 100% identical under any ratio.
 */
export default function MapCanvas({
  map,
  mode,
  selectedNodeForEdge,
  onAddNode,
  onNodeSelect,
  onNodeDrag,
  onEdgeClick,
  highlightedNodeId,
}) {
  const containerRef = useRef(null);
  const ratioContainerRef = useRef(null);
  
  // Pan and Zoom States
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  // Node dragging states
  const [dragging, setDragging] = useState(null); // { nodeId }
  const [dragPos, setDragPos] = useState(null);
  const [hoverNode, setHoverNode] = useState(null);

  // Multi-touch tracking for pinch zoom
  const [touchStartDist, setTouchStartDist] = useState(null);
  const [touchStartZoom, setTouchStartZoom] = useState(1);

  const nodes = map?.nodes || [];
  const edges = map?.edges || [];
  const imageUrl = map?.image_filename ? `/uploads/${map.image_filename}` : null;
  const imageWidth = map?.image_width || 1000;
  const imageHeight = map?.image_height || 1000;
  
  // Image aspect ratio
  const aspectRatio = imageWidth / imageHeight;

  // Convert screen coordinates to relative (0-1) coordinates using the boundary of the image container
  const screenToRelative = useCallback((clientX, clientY) => {
    const rect = ratioContainerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    
    // getBoundingClientRect is natively scaled and translated, so offset is simple and extremely precise
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  }, []);

  // Handle map click (add node in pin mode)
  const handleMapClick = useCallback(
    (e) => {
      if (isPanning || dragging) return;
      if (mode !== 'pin') return;

      const { x, y } = screenToRelative(e.clientX, e.clientY);
      onAddNode?.(x, y);
    },
    [mode, dragging, isPanning, screenToRelative, onAddNode]
  );

  // Handle node click
  const handleNodeClick = useCallback(
    (e, nodeId) => {
      e.stopPropagation();
      onNodeSelect?.(nodeId);
    },
    [onNodeSelect]
  );

  // ── Drag & Pan handlers ──────────────────────────
  
  const handleMouseDown = (e) => {
    if (e.target.tagName === 'circle' || e.target.tagName === 'text') return;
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

  // Mobile gestures (Touch Pan & Pinch Zoom)
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      if (e.target.tagName === 'circle') return;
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

  // Node drag (in pin mode)
  const handleNodeDragStart = useCallback(
    (e, nodeId) => {
      if (mode !== 'pin') return;
      e.stopPropagation();
      e.preventDefault();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      setDragging({ nodeId });
      setDragPos(screenToRelative(clientX, clientY));
    },
    [mode, screenToRelative]
  );

  const handleNodeDragMove = useCallback(
    (e) => {
      if (!dragging) return;
      e.preventDefault();

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      setDragPos(screenToRelative(clientX, clientY));
    },
    [dragging, screenToRelative]
  );

  const handleNodeDragEnd = useCallback(() => {
    if (dragging && dragPos) {
      onNodeDrag?.(dragging.nodeId, dragPos.x, dragPos.y);
    }
    setDragging(null);
    setDragPos(null);
  }, [dragging, dragPos, onNodeDrag]);

  // Attach global mouse/touch listeners for node dragging
  useEffect(() => {
    if (!dragging) return;

    const onMove = (e) => handleNodeDragMove(e);
    const onEnd = () => handleNodeDragEnd();

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [dragging, handleNodeDragMove, handleNodeDragEnd]);

  // Reset zoom & pan to default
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

  // Get display position (use drag position if currently dragging this node)
  const getNodePos = (node) => {
    if (dragging?.nodeId === node.id && dragPos) {
      return { x: dragPos.x, y: dragPos.y };
    }
    return { x: node.x, y: node.y };
  };

  const findNode = (id) => nodes.find((n) => n.id === id);

  if (!imageUrl) return null;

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
      onClick={handleMapClick}
      className="relative select-none overflow-hidden rounded-xl border border-surface-700/40 bg-surface-900/50 cursor-grab active:cursor-grabbing w-full h-[65vh] md:h-[75vh]"
    >
      {/* 
        Zoomable / Pannable content wrapper.
        Contains a flex layout to center the ratio-fixed image container.
      */}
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
          Constrains SVG boundary to match the image boundary exactly at any viewport.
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
          {/* Background floor plan image */}
          <img
            src={imageUrl}
            alt="학교 구조도"
            className="w-full h-full block pointer-events-none"
            draggable={false}
          />

          {/* SVG overlay */}
          <svg
            className="absolute inset-0 w-full h-full"
            style={{ pointerEvents: 'none' }}
          >
            {/* Edges */}
            {edges.map((edge) => {
              const from = findNode(edge.from_node);
              const to = findNode(edge.to_node);
              
              if (from && to) {
                const fromPos = getNodePos(from);
                const toPos = getNodePos(to);

                return (
                  <g key={edge.id}>
                    <line
                      x1={`${fromPos.x * 100}%`}
                      y1={`${fromPos.y * 100}%`}
                      x2={`${toPos.x * 100}%`}
                      y2={`${toPos.y * 100}%`}
                      stroke={edge.type === 'walk' ? 'rgba(99, 102, 241, 0.6)' : 'rgba(239, 68, 68, 0.6)'}
                      strokeWidth="3"
                      strokeDasharray={edge.type === 'walk' ? 'none' : '4 4'}
                      strokeLinecap="round"
                      style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdgeClick?.(edge.id);
                      }}
                    />
                    <line
                      x1={`${fromPos.x * 100}%`}
                      y1={`${fromPos.y * 100}%`}
                      x2={`${toPos.x * 100}%`}
                      y2={`${toPos.y * 100}%`}
                      stroke="transparent"
                      strokeWidth="14"
                      style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdgeClick?.(edge.id);
                      }}
                    />
                  </g>
                );
              }

              const visibleNode = from || to;
              if (visibleNode) {
                const pos = getNodePos(visibleNode);
                return (
                  <g key={edge.id}>
                    <line
                      x1={`${pos.x * 100}%`}
                      y1={`${pos.y * 100}%`}
                      x2={`${pos.x * 100}%`}
                      y2={`${(pos.y - 0.05) * 100}%`}
                      stroke="rgba(239, 68, 68, 0.7)"
                      strokeWidth="2.5"
                      strokeDasharray="3 3"
                      style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdgeClick?.(edge.id);
                      }}
                    />
                    <circle
                      cx={`${pos.x * 100}%`}
                      cy={`${(pos.y - 0.05) * 100}%`}
                      r="3.5"
                      fill="#ef4444"
                      style={{ pointerEvents: 'none' }}
                    />
                    <text
                      x={`${pos.x * 100}%`}
                      y={`${(pos.y - 0.06) * 100}%`}
                      textAnchor="middle"
                      fill="#ef4444"
                      fontSize="8"
                      fontWeight="bold"
                      style={{ textShadow: '0 1px 2px rgba(0,0,0,0.9)' }}
                    >
                      {edge.type === 'elevator' ? '⇅ 엘리베이터' : '⇅ 계단 연결'}
                    </text>
                  </g>
                );
              }

              return null;
            })}

            {mode === 'edge' && selectedNodeForEdge && (
              <circle
                cx={`${(findNode(selectedNodeForEdge)?.x || 0) * 100}%`}
                cy={`${(findNode(selectedNodeForEdge)?.y || 0) * 100}%`}
                r="16"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
                strokeDasharray="4 4"
                className="animate-pulse-marker"
                style={{ pointerEvents: 'none' }}
              />
            )}

            {nodes.map((node) => {
              const pos = getNodePos(node);
              const isSelected = node.id === selectedNodeForEdge;
              const isHighlighted = node.id === highlightedNodeId;
              const isHovered = node.id === hoverNode;

              let nodeColor = '#6366f1';
              let glowColor = 'rgba(99, 102, 241, 0.3)';
              let innerSymbol = '';

              if (node.type === 'stairs') {
                nodeColor = '#f59e0b';
                glowColor = 'rgba(245, 158, 11, 0.3)';
                innerSymbol = '계';
              } else if (node.type === 'elevator') {
                nodeColor = '#10b981';
                glowColor = 'rgba(16, 185, 129, 0.3)';
                innerSymbol = '엘';
              }

              if (isSelected) {
                nodeColor = '#ef4444';
                glowColor = 'rgba(239, 68, 68, 0.3)';
              }

              return (
                <g key={node.id}>
                  {(isSelected || isHighlighted) && (
                    <circle
                      cx={`${pos.x * 100}%`}
                      cy={`${pos.y * 100}%`}
                      r="15"
                      fill="none"
                      stroke={isSelected ? '#ef4444' : '#6366f1'}
                      strokeWidth="2"
                      className="animate-pulse-marker"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  <circle
                    cx={`${pos.x * 100}%`}
                    cy={`${pos.y * 100}%`}
                    r={isHovered ? '14' : '11'}
                    fill={glowColor}
                    style={{ pointerEvents: 'none', transition: 'r 0.2s' }}
                  />

                  <circle
                    cx={`${pos.x * 100}%`}
                    cy={`${pos.y * 100}%`}
                    r="8.5"
                    fill={nodeColor}
                    stroke="#0f172a"
                    strokeWidth="2.5"
                    style={{
                      pointerEvents: 'auto',
                      cursor: mode === 'pin' ? 'grab' : 'pointer',
                      filter: `drop-shadow(0 0 6px ${nodeColor})`,
                    }}
                    onClick={(e) => handleNodeClick(e, node.id)}
                    onMouseDown={(e) => handleNodeDragStart(e, node.id)}
                    onTouchStart={(e) => handleNodeDragStart(e, node.id)}
                    onMouseEnter={() => setHoverNode(node.id)}
                    onMouseLeave={() => setHoverNode(null)}
                  />

                  {innerSymbol && (
                    <text
                      x={`${pos.x * 100}%`}
                      y={`${pos.y * 100}%`}
                      dy="3"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8"
                      fontWeight="bold"
                      fontFamily="var(--font-sans)"
                      style={{ pointerEvents: 'none' }}
                    >
                      {innerSymbol}
                    </text>
                  )}

                  <text
                    x={`${pos.x * 100}%`}
                    y={`${pos.y * 100}%`}
                    dy="-16"
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="var(--font-sans)"
                    style={{
                      pointerEvents: 'none',
                      textShadow: '0 1px 3px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.6)',
                    }}
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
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

      {/* Mode indicator badge */}
      <div className="absolute top-3 left-3 glass rounded-lg px-3 py-1.5 text-xs font-medium z-10 pointer-events-none">
        {mode === 'pin' && (
          <span className="text-primary-400">📍 클릭하여 장소를 추가하세요 (드래그하여 지도 이동)</span>
        )}
        {mode === 'edge' && !selectedNodeForEdge && (
          <span className="text-warning-500">🔗 첫 번째 장소를 선택하세요</span>
        )}
        {mode === 'edge' && selectedNodeForEdge && (
          <span className="text-warning-500">🔗 두 번째 장소를 선택하세요</span>
        )}
        {mode === 'qr' && (
          <span className="text-accent-400">📱 QR 코드 관리 모드</span>
        )}
      </div>
    </div>
  );
}
