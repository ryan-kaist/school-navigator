import React, { useState } from 'react';
import { Link2, Trash2, ChevronDown, GitBranch } from 'lucide-react';

const CONNECTION_TYPE_OPTIONS = [
  { value: 'walk', label: '🚶 일반 보행로' },
  { value: 'stairs', label: '⇅ 계단 연결' },
  { value: 'elevator', label: '⇅ 엘리베이터 연결' },
];

const DIRECTION_OPTIONS = [
  { value: '', label: '자동 (알고리즘 계산)' },
  { value: 'straight', label: '↑ 직진' },
  { value: 'left', label: '← 좌회전' },
  { value: 'right', label: '→ 우회전' },
  { value: 'stairs_up', label: '▲ 계단 위로' },
  { value: 'stairs_down', label: '▼ 계단 아래로' },
  { value: 'elevator_up', label: '▲ 엘리베이터 위로' },
  { value: 'elevator_down', label: '▼ 엘리베이터 아래로' },
];

/**
 * Edge (path connection) management panel.
 * Lists all edges with direction hint editing and deletion.
 */
export default function EdgeEditor({ edges, nodes, onDelete, onUpdateDirection, onUpdateType }) {
  const [expandedEdge, setExpandedEdge] = useState(null);

  const findNodeLabel = (id) => {
    const node = nodes.find((n) => n.id === id);
    if (!node) return '알 수 없음';
    return `${node.name}${node.floor ? ` (${node.floor}층)` : ''}`;
  };

  if (edges.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-surface-800/80 flex items-center justify-center mb-4">
          <GitBranch size={24} className="text-surface-500" />
        </div>
        <p className="text-sm font-medium text-surface-300 mb-1">경로가 없습니다</p>
        <p className="text-xs text-surface-500">
          '경로 연결' 모드에서 두 장소를 선택하여 연결하세요
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 py-2">
      <div className="px-4 py-2 text-xs text-surface-400">
        총 <span className="text-primary-400 font-semibold">{edges.length}</span>개의 경로
      </div>

      {edges.map((edge) => {
        const isExpanded = expandedEdge === edge.id;
        const fromName = findNodeLabel(edge.from_node);
        const toName = findNodeLabel(edge.to_node);

        return (
          <div
            key={edge.id}
            className="mx-2 rounded-lg border border-transparent hover:border-surface-700/50 transition-all"
          >
            {/* Edge header */}
            <div
              className="flex items-center justify-between px-3 py-2.5 cursor-pointer hover:bg-surface-800/40 rounded-lg"
              onClick={() => setExpandedEdge(isExpanded ? null : edge.id)}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Link2 size={13} className="text-primary-500/60 shrink-0" />
                <span className="text-sm text-surface-300 truncate">
                  {fromName}
                </span>
                <span className="text-surface-600 text-xs">→</span>
                <span className="text-sm text-surface-300 truncate">
                  {toName}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {edge.type !== 'walk' && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-danger-500/15 text-danger-400 shrink-0">
                    {edge.type === 'elevator' ? 'E/V' : '계단'}
                  </span>
                )}
                {edge.direction_hint && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-warning-500/15 text-warning-500">
                    {DIRECTION_OPTIONS.find((d) => d.value === edge.direction_hint)?.label || edge.direction_hint}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={`text-surface-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                />
              </div>
            </div>

            {/* Expanded detail */}
            {isExpanded && (
              <div className="px-3 pb-3 animate-slide-up">
                <div className="flex flex-col gap-2 pt-1 border-t border-surface-800/60">
                  {/* Connection Type selector */}
                  <div className="flex items-center gap-2 mt-2">
                    <label className="text-xs text-surface-400 shrink-0">연결 타입:</label>
                    <select
                      value={edge.type || 'walk'}
                      onChange={(e) => onUpdateType(edge.id, e.target.value)}
                      className="flex-1 px-2 py-1.5 rounded-md bg-surface-800 border border-surface-700 text-xs text-surface-200 focus:outline-none focus:border-primary-500"
                    >
                      {CONNECTION_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Direction hint selector */}
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-surface-400 shrink-0">방향 힌트:</label>
                    <select
                      value={edge.direction_hint || ''}
                      onChange={(e) => onUpdateDirection(edge.id, e.target.value || null)}
                      className="flex-1 px-2 py-1.5 rounded-md bg-surface-800 border border-surface-700 text-xs text-surface-200 focus:outline-none focus:border-primary-500"
                    >
                      {DIRECTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Distance */}
                  <p className="text-[10px] text-surface-500">
                    가중치(거리): {edge.weight.toFixed(3)}
                  </p>

                  {/* Delete button */}
                  <button
                    onClick={() => {
                      if (confirm(`'${fromName} → ${toName}' 경로를 삭제하시겠습니까?`)) {
                        onDelete(edge.id);
                        setExpandedEdge(null);
                      }
                    }}
                    className="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-danger-500/10 text-danger-500 text-xs font-medium hover:bg-danger-500/20 transition-colors mt-1"
                  >
                    <Trash2 size={13} />
                    경로 삭제
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
