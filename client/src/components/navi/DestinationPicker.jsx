import { useState, useMemo } from 'react';
import { Search, X, MapPin, Layers, Clock } from 'lucide-react';

/**
 * Destination picker — searchable list of checkpoints grouped by floor.
 * Renders as a bottom sheet modal on mobile.
 */
export default function DestinationPicker({
  nodes,
  isOpen,
  onSelect,
  onClose,
  excludeNodeId,
}) {
  const [query, setQuery] = useState('');

  // Filter nodes by search query
  const filteredNodes = useMemo(() => {
    const available = nodes.filter((n) => n.id !== excludeNodeId);
    if (!query.trim()) return available;

    const q = query.trim().toLowerCase();
    return available.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        (n.floor && n.floor.toLowerCase().includes(q)) ||
        (n.description && n.description.toLowerCase().includes(q))
    );
  }, [nodes, query, excludeNodeId]);

  // Group by floor
  const groupedByFloor = useMemo(() => {
    const groups = {};
    filteredNodes.forEach((node) => {
      const floor = node.floor || '기타';
      if (!groups[floor]) groups[floor] = [];
      groups[floor].push(node);
    });
    return groups;
  }, [filteredNodes]);

  const sortedFloors = Object.keys(groupedByFloor).sort((a, b) => {
    if (a === '기타') return 1;
    if (b === '기타') return -1;
    return (parseInt(a) || 0) - (parseInt(b) || 0);
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="relative w-full max-w-lg bg-surface-900 rounded-t-3xl border-t border-surface-700/50 max-h-[75vh] flex flex-col animate-slide-up shadow-2xl">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-surface-700" />
        </div>

        {/* Header */}
        <div className="px-5 pb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-surface-100">목적지 선택</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 pb-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="장소 검색..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-surface-800 border border-surface-700 text-sm text-surface-200 placeholder:text-surface-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30"
              autoFocus
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-500 hover:text-surface-300"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-3 pb-5">
          {filteredNodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Search size={32} className="text-surface-600 mb-3" />
              <p className="text-sm text-surface-400">검색 결과가 없습니다</p>
            </div>
          ) : (
            sortedFloors.map((floor) => (
              <div key={floor} className="mb-2">
                {/* Floor header */}
                <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-surface-400">
                  <Layers size={12} />
                  {floor === '기타' ? '기타' : `${floor}층`}
                </div>

                {/* Nodes */}
                {groupedByFloor[floor].map((node) => (
                  <button
                    key={node.id}
                    onClick={() => {
                      onSelect(node);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-surface-800/60 transition-colors text-left group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-primary-500/10 flex items-center justify-center shrink-0 group-hover:bg-primary-500/20 transition-colors">
                      <MapPin size={16} className="text-primary-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-surface-200 truncate">
                        {node.name}
                      </p>
                      {node.description && (
                        <p className="text-xs text-surface-500 truncate">{node.description}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
