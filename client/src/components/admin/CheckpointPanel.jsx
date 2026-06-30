import { useState } from 'react';
import { MapPin, Pencil, Trash2, Check, X, Layers } from 'lucide-react';

/**
 * Side panel listing all checkpoints with inline editing.
 */
export default function CheckpointPanel({
  nodes,
  onEdit,
  onDelete,
  onSelect,
  selectedNodeId,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editFloor, setEditFloor] = useState('');
  const [editType, setEditType] = useState('normal');

  const startEdit = (node) => {
    setEditingId(node.id);
    setEditName(node.name);
    setEditFloor(node.floor || '');
    setEditType(node.type || 'normal');
  };

  const saveEdit = () => {
    if (editingId && editName.trim()) {
      onEdit(editingId, { 
        name: editName.trim(), 
        floor: editFloor.trim() || null,
        type: editType
      });
    }
    setEditingId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') cancelEdit();
  };

  // Group nodes by floor
  const floors = {};
  nodes.forEach((node) => {
    const floor = node.floor || '미지정';
    if (!floors[floor]) floors[floor] = [];
    floors[floor].push(node);
  });

  const sortedFloors = Object.keys(floors).sort((a, b) => {
    if (a === '미지정') return 1;
    if (b === '미지정') return -1;
    return (parseInt(a) || 0) - (parseInt(b) || 0);
  });

  if (nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-surface-800/80 flex items-center justify-center mb-4">
          <MapPin size={24} className="text-surface-500" />
        </div>
        <p className="text-sm font-medium text-surface-300 mb-1">장소가 없습니다</p>
        <p className="text-xs text-surface-500">
          지도를 클릭하여 체크포인트를 추가하세요
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 py-2">
      {sortedFloors.map((floor) => (
        <div key={floor}>
          {/* Floor header */}
          <div className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-surface-400 uppercase tracking-wider">
            <Layers size={12} />
            <span>{floor === '미지정' ? '층 미지정' : `${floor}층`}</span>
            <span className="text-surface-600">({floors[floor].length})</span>
          </div>

          {/* Nodes in this floor */}
          {floors[floor].map((node) => (
            <div
              key={node.id}
              className={`group mx-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200 ${
                selectedNodeId === node.id
                  ? 'bg-primary-500/15 border border-primary-500/30'
                  : 'hover:bg-surface-800/60 border border-transparent'
              }`}
              onClick={() => onSelect?.(node.id)}
            >
              {editingId === node.id ? (
                /* Edit mode */
                <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-full px-2.5 py-1.5 rounded-md bg-surface-800 border border-surface-600 text-sm text-surface-100 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30"
                    placeholder="장소 이름"
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editFloor}
                      onChange={(e) => setEditFloor(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className="flex-1 px-2.5 py-1.5 rounded-md bg-surface-800 border border-surface-600 text-xs text-surface-300 focus:outline-none focus:border-primary-500"
                      placeholder="층 (예: 1, 2, B1)"
                    />
                    <select
                      value={editType}
                      onChange={(e) => setEditType(e.target.value)}
                      className="flex-1 px-2 py-1.5 rounded-md bg-surface-800 border border-surface-600 text-xs text-surface-300 focus:outline-none focus:border-primary-500"
                    >
                      <option value="normal">일반 장소</option>
                      <option value="stairs">계단</option>
                      <option value="elevator">엘리베이터</option>
                    </select>
                    <button
                      onClick={saveEdit}
                      className="p-1.5 rounded-md bg-success-500/20 text-success-500 hover:bg-success-500/30 transition-colors shrink-0"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="p-1.5 rounded-md bg-surface-700/50 text-surface-400 hover:bg-surface-700 transition-colors shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                /* Display mode */
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        node.type === 'stairs'
                          ? 'bg-warning-500'
                          : node.type === 'elevator'
                          ? 'bg-success-500'
                          : selectedNodeId === node.id
                          ? 'bg-primary-400'
                          : 'bg-primary-500/60'
                      }`}
                      style={{
                        boxShadow:
                          selectedNodeId === node.id
                            ? '0 0 8px rgba(99,102,241,0.5)'
                            : 'none',
                      }}
                    />
                    <span className="text-sm text-surface-200 truncate">{node.name}</span>
                    {node.type === 'stairs' && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-warning-500/10 text-warning-400 shrink-0">
                        계단
                      </span>
                    )}
                    {node.type === 'elevator' && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-success-500/10 text-success-400 shrink-0">
                        엘리베이터
                      </span>
                    )}
                  </div>

                  {/* Action buttons (visible on hover) */}
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEdit(node);
                      }}
                      className="p-1.5 rounded-md text-surface-400 hover:text-primary-400 hover:bg-primary-500/10 transition-colors"
                      title="편집"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(node.id);
                      }}
                      className="p-1.5 rounded-md text-surface-400 hover:text-danger-500 hover:bg-danger-500/10 transition-colors"
                      title="삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
