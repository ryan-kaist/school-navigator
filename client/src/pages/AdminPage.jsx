import { useState, useCallback } from 'react';
import { Upload, MapPin, Link2, QrCode, Trash2, ImagePlus, AlertTriangle } from 'lucide-react';
import Header from '../components/shared/Header';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import MapCanvas from '../components/admin/MapCanvas';
import CheckpointPanel from '../components/admin/CheckpointPanel';
import QRCodeCard from '../components/admin/QRCodeCard';
import EdgeEditor from '../components/admin/EdgeEditor';
import { useMapData } from '../hooks/useMapData';

const MODES = [
  { id: 'pin', label: '장소 관리', icon: MapPin, color: 'primary' },
  { id: 'edge', label: '경로 연결', icon: Link2, color: 'warning' },
  { id: 'qr', label: 'QR 코드', icon: QrCode, color: 'accent' },
];

export default function AdminPage() {
  const {
    maps,
    activeMap,
    loading,
    loadMap,
    uploadMap,
    addNode,
    editNode,
    removeNode,
    addEdge,
    editEdge,
    removeEdge,
    removeMap,
  } = useMapData();

  const [mode, setMode] = useState('pin');
  const [selectedNodeForEdge, setSelectedNodeForEdge] = useState(null);
  const [highlightedNodeId, setHighlightedNodeId] = useState(null);
  
  // Custom dialog state for adding checkpoints
  const [addNodeModal, setAddNodeModal] = useState(null); // { x, y } or null
  const [nodeForm, setNodeForm] = useState({ name: '', floor: '', type: 'normal' });

  // Custom dialog state for uploading maps
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({ name: '', floorLevel: '1', file: null });

  // Custom confirm dialog state (replaces native confirm())
  const [confirmModal, setConfirmModal] = useState(null); // { title, message, onConfirm } or null

  // ── Image upload handlings ───────────────────────
  const handleSelectFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Prefill form name
    const defaultName = file.name.replace(/\.[^/.]+$/, '');
    setUploadForm((prev) => ({ ...prev, file, name: defaultName }));
    setUploadModalOpen(true);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    const { file, name, floorLevel } = uploadForm;
    if (!file) return;

    const img = new Image();
    img.onload = async () => {
      try {
        await uploadMap(file, name.trim(), Number(floorLevel), img.width, img.height);
        setUploadModalOpen(false);
        setUploadForm({ name: '', floorLevel: '1', file: null });
      } catch (err) {
        alert('업로드 실패: ' + err.message);
      }
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };

  // ── Node operations ──────────────────────────────
  const triggerAddNodeModal = useCallback((x, y) => {
    // Guess floor based on active map name/floor
    let guessedFloor = '1';
    if (activeMap) {
      guessedFloor = String(activeMap.floor_level);
    }
    setNodeForm({ name: '', floor: guessedFloor, type: 'normal' });
    setAddNodeModal({ x, y });
  }, [activeMap]);

  const handleAddNodeSubmit = async (e) => {
    e.preventDefault();
    if (!addNodeModal || !nodeForm.name.trim()) return;

    try {
      await addNode({
        name: nodeForm.name.trim(),
        x: addNodeModal.x,
        y: addNodeModal.y,
        floor: nodeForm.floor.trim() || null,
        type: nodeForm.type,
      });
      setAddNodeModal(null);
    } catch (err) {
      alert('장소 추가 실패: ' + err.message);
    }
  };

  const handleNodeSelect = useCallback(
    (nodeId) => {
      if (mode === 'edge') {
        if (!selectedNodeForEdge) {
          setSelectedNodeForEdge(nodeId);
        } else if (selectedNodeForEdge !== nodeId) {
          // Create edge (determine default type: if either node is elevator, default to elevator, else walk)
          const allNodes = activeMap?.nodes || [];
          const fromNodeObj = allNodes.find(n => n.id === selectedNodeForEdge) || { type: 'normal' };
          const toNodeObj = allNodes.find(n => n.id === nodeId) || { type: 'normal' };
          
          let edgeType = 'walk';
          if (fromNodeObj.map_id !== toNodeObj.map_id) {
            edgeType = fromNodeObj.type === 'elevator' || toNodeObj.type === 'elevator' ? 'elevator' : 'stairs';
          }

          addEdge(selectedNodeForEdge, nodeId, edgeType)
            .then(() => setSelectedNodeForEdge(null))
            .catch((err) => {
              alert('경로 연결 실패: ' + err.message);
              setSelectedNodeForEdge(null);
            });
        } else {
          setSelectedNodeForEdge(null); // Deselect
        }
      } else {
        setHighlightedNodeId((prev) => (prev === nodeId ? null : nodeId));
      }
    },
    [mode, selectedNodeForEdge, addEdge, activeMap]
  );

  const handleNodeDrag = useCallback(
    async (nodeId, x, y) => {
      try {
        await editNode(nodeId, { x, y });
      } catch (err) {
        console.error('Failed to move node:', err);
      }
    },
    [editNode]
  );

  const handleEdgeClick = useCallback(
    (edgeId) => {
      setMode('edge');
    },
    []
  );

  const handleUpdateDirection = useCallback(
    async (edgeId, directionHint) => {
      try {
        await editEdge(edgeId, { direction_hint: directionHint });
      } catch (err) {
        alert('방향 업데이트 실패: ' + err.message);
      }
    },
    [editEdge]
  );

  const handleUpdateEdgeType = useCallback(
    async (edgeId, type) => {
      try {
        await editEdge(edgeId, { type });
      } catch (err) {
        alert('연결 타입 업데이트 실패: ' + err.message);
      }
    },
    [editEdge]
  );

  // ── Delete handlers (using custom confirm modal) ──
  const handleDeleteMap = useCallback(() => {
    if (!activeMap) return;
    setConfirmModal({
      title: '층 삭제',
      message: `'${activeMap.name}' 맵을 삭제하시겠습니까?\n모든 장소와 경로가 함께 삭제됩니다.`,
      onConfirm: async () => {
        try {
          console.log('[AdminPage] Deleting map:', activeMap.id);
          await removeMap(activeMap.id);
          console.log('[AdminPage] Map deleted successfully');
        } catch (err) {
          console.error('[AdminPage] Map delete failed:', err);
          alert('삭제 실패: ' + err.message);
        }
        setConfirmModal(null);
      },
    });
  }, [activeMap, removeMap]);

  const handleDeleteNode = useCallback((nodeId) => {
    // Find node name for display
    const nodeName = activeMap?.nodes?.find(n => n.id === nodeId)?.name || '이 장소';
    setConfirmModal({
      title: '장소 삭제',
      message: `'${nodeName}'을(를) 삭제하시겠습니까?`,
      onConfirm: async () => {
        try {
          console.log('[AdminPage] Deleting node:', nodeId);
          await removeNode(nodeId);
          console.log('[AdminPage] Node deleted successfully');
          setHighlightedNodeId((prev) => (prev === nodeId ? null : prev));
          setSelectedNodeForEdge((prev) => (prev === nodeId ? null : prev));
        } catch (err) {
          console.error('[AdminPage] Node delete failed:', err);
          alert('장소 삭제에 실패했습니다: ' + err.message);
        }
        setConfirmModal(null);
      },
    });
  }, [removeNode, activeMap]);

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setSelectedNodeForEdge(null);
    if (newMode !== 'pin') setHighlightedNodeId(null);
  };

  // ── Render ───────────────────────────────────────
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-950">
        <LoadingSpinner size="lg" text="데이터를 불러오는 중..." />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-surface-950">
      {/* Header */}
      <Header title="관리자 대시보드" subtitle={activeMap ? `${activeMap.name} (${activeMap.floor_level}층)` : '맵을 업로드하세요'}>
        {/* Map selector */}
        {maps.length > 0 && (
          <div className="flex items-center gap-1">
            <span className="text-xs text-surface-500 mr-1 max-md:hidden">층 선택:</span>
            <div className="flex rounded-lg bg-surface-900 p-0.5 border border-surface-800">
              {maps.map((m) => (
                <button
                  key={m.id}
                  onClick={() => loadMap(m.id)}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                    activeMap?.id === m.id
                      ? 'bg-primary-500 text-white shadow'
                      : 'text-surface-400 hover:text-surface-200'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </Header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas Area */}
        <main className="flex-1 overflow-auto p-4 flex flex-col min-w-0">
          {activeMap ? (
            <div className="flex-1 min-h-0 flex flex-col justify-center">
              <MapCanvas
                map={activeMap}
                mode={mode}
                selectedNodeForEdge={selectedNodeForEdge}
                onAddNode={triggerAddNodeModal}
                onNodeSelect={handleNodeSelect}
                onNodeDrag={handleNodeDrag}
                onEdgeClick={handleEdgeClick}
                highlightedNodeId={highlightedNodeId}
              />
            </div>
          ) : (
            /* Upload zone */
            <label className="flex flex-col items-center justify-center h-full border-2 border-dashed border-surface-700/60 rounded-2xl cursor-pointer hover:border-primary-500/50 hover:bg-primary-500/5 transition-all duration-300 group">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleSelectFile}
              />
              <div className="w-20 h-20 rounded-2xl bg-surface-800/60 flex items-center justify-center mb-5 group-hover:bg-primary-500/10 transition-colors">
                <ImagePlus size={36} className="text-surface-500 group-hover:text-primary-400 transition-colors" />
              </div>
              <p className="text-lg font-semibold text-surface-300 mb-2">
                학교 구조도를 업로드하세요
              </p>
              <p className="text-sm text-surface-500 mb-4">
                PNG, JPG, WebP 형식 (최대 20MB)
              </p>
              <div className="px-5 py-2.5 rounded-xl gradient-primary text-white text-sm font-medium shadow-lg shadow-primary-500/20">
                이미지 선택
              </div>
            </label>
          )}

          {/* Bottom toolbar */}
          {activeMap && (
            <div className="flex items-center justify-between mt-4 shrink-0">
              <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-800/60 border border-surface-700/40 text-sm text-surface-300 cursor-pointer hover:bg-surface-800 hover:border-surface-600 transition-all">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleSelectFile}
                />
                <Upload size={16} />
                새 층 구조도 업로드
              </label>

              <button
                onClick={handleDeleteMap}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-danger-500/10 border border-danger-500/20 text-sm text-danger-500 hover:bg-danger-500/20 transition-colors"
              >
                <Trash2 size={16} />
                현재 층 삭제
              </button>
            </div>
          )}
        </main>

        {/* ── Side Panel ──────────────────────────── */}
        {activeMap && (
          <aside className="w-80 border-l border-surface-700/40 glass flex flex-col shrink-0 max-md:absolute max-md:right-0 max-md:top-0 max-md:bottom-0 max-md:z-40 max-md:w-72">
            {/* Mode tabs */}
            <div className="flex border-b border-surface-700/40 shrink-0">
              {MODES.map((m) => {
                const Icon = m.icon;
                const isActive = mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => handleModeChange(m.id)}
                    className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-all relative ${
                      isActive ? 'text-primary-400' : 'text-surface-500 hover:text-surface-300'
                    }`}
                  >
                    <Icon size={16} />
                    <span>{m.label}</span>
                    {isActive && (
                      <div className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full gradient-primary" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Panel content */}
            <div className="flex-1 overflow-y-auto">
              {mode === 'pin' && (
                <CheckpointPanel
                  nodes={activeMap.nodes}
                  onEdit={(nodeId, data) => editNode(nodeId, data)}
                  onDelete={handleDeleteNode}
                  onSelect={(nodeId) => setHighlightedNodeId((prev) => (prev === nodeId ? null : nodeId))}
                  selectedNodeId={highlightedNodeId}
                />
              )}

              {mode === 'edge' && (
                <EdgeEditor
                  edges={activeMap.edges}
                  nodes={activeMap.nodes}
                  onDelete={removeEdge}
                  onUpdateDirection={handleUpdateDirection}
                  onUpdateType={handleUpdateEdgeType}
                />
              )}

              {mode === 'qr' && <QRCodeCard nodes={activeMap.nodes} />}
            </div>

            {/* Stats footer */}
            <div className="border-t border-surface-700/40 px-4 py-3 shrink-0">
              <div className="flex justify-around text-center">
                <div>
                  <p className="text-lg font-bold gradient-text">{activeMap.nodes.length}</p>
                  <p className="text-[10px] text-surface-500">장소</p>
                </div>
                <div>
                  <p className="text-lg font-bold gradient-text">{activeMap.edges.length}</p>
                  <p className="text-[10px] text-surface-500">경로</p>
                </div>
                <div>
                  <p className="text-lg font-bold gradient-text">
                    {maps.length}
                  </p>
                  <p className="text-[10px] text-surface-500">등록 층</p>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* ── HTML Modals ─────────────────────────────────── */}
      
      {/* 1. Add Checkpoint Modal */}
      {addNodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAddNodeModal(null)} />
          <form
            onSubmit={handleAddNodeSubmit}
            className="relative w-full max-w-sm rounded-2xl glass p-5 shadow-2xl flex flex-col gap-4 animate-slide-up"
          >
            <h3 className="text-base font-bold text-surface-100 flex items-center gap-2">
              <MapPin size={18} className="text-primary-400" />
              새 체크포인트 추가
            </h3>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-surface-400">장소 이름</label>
              <input
                type="text"
                required
                placeholder="예: 행정실 앞, 2학년 3반"
                value={nodeForm.name}
                onChange={(e) => setNodeForm((prev) => ({ ...prev, name: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-surface-800 border border-surface-700 text-sm text-surface-200 focus:outline-none focus:border-primary-500"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <div className="flex-1 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-surface-400">층</label>
                <input
                  type="text"
                  required
                  placeholder="예: 1, 2, B1"
                  value={nodeForm.floor}
                  onChange={(e) => setNodeForm((prev) => ({ ...prev, floor: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-800 border border-surface-700 text-sm text-surface-200 focus:outline-none"
                />
              </div>

              <div className="flex-1 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-surface-400">장소 타입</label>
                <select
                  value={nodeForm.type}
                  onChange={(e) => setNodeForm((prev) => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-800 border border-surface-700 text-sm text-surface-200 focus:outline-none"
                >
                  <option value="normal">일반 장소</option>
                  <option value="stairs">계단 위치</option>
                  <option value="elevator">엘리베이터 위치</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2.5 mt-2">
              <button
                type="button"
                onClick={() => setAddNodeModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-surface-800/80 text-surface-400 hover:text-surface-200 hover:bg-surface-800 text-xs font-semibold transition-all"
              >
                취소
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl gradient-primary text-white text-xs font-semibold shadow-lg shadow-primary-500/25 transition-all"
              >
                저장
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. Map Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setUploadModalOpen(false)} />
          <form
            onSubmit={handleUploadSubmit}
            className="relative w-full max-w-sm rounded-2xl glass p-5 shadow-2xl flex flex-col gap-4 animate-slide-up"
          >
            <h3 className="text-base font-bold text-surface-100 flex items-center gap-2">
              <Upload size={18} className="text-primary-400" />
              구조도 및 층 설정
            </h3>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-surface-400">구조도 이름</label>
              <input
                type="text"
                required
                value={uploadForm.name}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, name: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-surface-800 border border-surface-700 text-sm text-surface-200 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-surface-400">층수 (정렬용 숫자)</label>
              <input
                type="number"
                required
                value={uploadForm.floorLevel}
                onChange={(e) => setUploadForm((prev) => ({ ...prev, floorLevel: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-surface-800 border border-surface-700 text-sm text-surface-200 focus:outline-none"
                placeholder="예: 1 (1층), 2 (2층), -1 (지하 1층)"
              />
            </div>

            <div className="flex gap-2.5 mt-2">
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-surface-800/80 text-surface-400 hover:text-surface-200 hover:bg-surface-800 text-xs font-semibold transition-all"
              >
                취소
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl gradient-primary text-white text-xs font-semibold shadow-lg shadow-primary-500/25 transition-all"
              >
                업로드 및 등록
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Custom Confirm Modal (replaces native confirm()) */}
      {confirmModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center animate-fade-in p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmModal(null)} />
          <div className="relative w-full max-w-sm rounded-2xl glass p-5 shadow-2xl flex flex-col gap-4 animate-slide-up">
            <h3 className="text-base font-bold text-surface-100 flex items-center gap-2">
              <AlertTriangle size={18} className="text-danger-500" />
              {confirmModal.title}
            </h3>
            <p className="text-sm text-surface-300 whitespace-pre-line">{confirmModal.message}</p>
            <div className="flex gap-2.5 mt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-surface-800/80 text-surface-400 hover:text-surface-200 hover:bg-surface-800 text-xs font-semibold transition-all"
              >
                취소
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="flex-1 py-2.5 rounded-xl bg-danger-500 hover:bg-danger-600 text-white text-xs font-semibold shadow-lg shadow-danger-500/25 transition-all"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
