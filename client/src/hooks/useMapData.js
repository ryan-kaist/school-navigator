import { useState, useEffect, useCallback } from 'react';
import * as api from '../lib/api';

/**
 * Hook for managing map data — loading, caching, and CRUD operations.
 */
export function useMapData() {
  const [maps, setMaps] = useState([]);
  const [activeMap, setActiveMap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load all maps on mount
  const loadMaps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const mapList = await api.getMaps();
      setMaps(mapList);
      return mapList;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Load a specific map with its nodes and edges
  const loadMap = useCallback(async (mapId) => {
    try {
      const fullMap = await api.getMap(mapId);
      setActiveMap(fullMap);
      return fullMap;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, []);

  // Upload new map image
  const uploadMap = useCallback(async (file, name, floorLevel, width, height) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('name', name);
    formData.append('floor_level', floorLevel);
    formData.append('image_width', width);
    formData.append('image_height', height);

    const map = await api.createMap(formData);
    const fullMap = await api.getMap(map.id);
    setActiveMap(fullMap);
    setMaps((prev) => [...prev, map].sort((a, b) => (a.floor_level || 0) - (b.floor_level || 0)));
    return fullMap;
  }, []);

  // Add checkpoint node
  const addNode = useCallback(
    async (data) => {
      if (!activeMap) return null;
      const node = await api.createNode(activeMap.id, data);
      setActiveMap((prev) => ({ ...prev, nodes: [...prev.nodes, node] }));
      return node;
    },
    [activeMap]
  );

  // Update checkpoint node
  const editNode = useCallback(
    async (nodeId, data) => {
      if (!activeMap) return null;
      const updated = await api.updateNode(activeMap.id, nodeId, data);
      setActiveMap((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === nodeId ? updated : n)),
      }));
      return updated;
    },
    [activeMap]
  );

  // Delete checkpoint node (cascade deletes edges too)
  const removeNode = useCallback(
    async (nodeId) => {
      if (!activeMap) return;
      try {
        await api.deleteNode(activeMap.id, nodeId);
        setActiveMap((prev) => ({
          ...prev,
          nodes: prev.nodes.filter((n) => n.id !== nodeId),
          edges: prev.edges.filter((e) => e.from_node !== nodeId && e.to_node !== nodeId),
        }));
      } catch (err) {
        alert('장소 삭제에 실패했습니다: ' + err.message);
      }
    },
    [activeMap]
  );

  // Add edge between two nodes (supports type like 'walk', 'stairs', 'elevator')
  const addEdge = useCallback(
    async (fromId, toId, type = 'walk', directionHint = null) => {
      if (!activeMap) return null;
      const edge = await api.createEdge(activeMap.id, {
        from_node: fromId,
        to_node: toId,
        type,
        direction_hint: directionHint,
      });
      setActiveMap((prev) => ({ ...prev, edges: [...prev.edges, edge] }));
      return edge;
    },
    [activeMap]
  );

  // Update edge details
  const editEdge = useCallback(
    async (edgeId, data) => {
      if (!activeMap) return null;
      const updated = await api.updateEdge(activeMap.id, edgeId, data);
      setActiveMap((prev) => ({
        ...prev,
        edges: prev.edges.map((e) => (e.id === edgeId ? updated : e)),
      }));
      return updated;
    },
    [activeMap]
  );

  // Delete edge
  const removeEdge = useCallback(
    async (edgeId) => {
      if (!activeMap) return;
      await api.deleteEdge(activeMap.id, edgeId);
      setActiveMap((prev) => ({
        ...prev,
        edges: prev.edges.filter((e) => e.id !== edgeId),
      }));
    },
    [activeMap]
  );

  // Delete entire map
  const removeMap = useCallback(
    async (mapId) => {
      await api.deleteMap(mapId);
      setMaps((prev) => prev.filter((m) => m.id !== mapId));
      if (activeMap?.id === mapId) setActiveMap(null);
    },
    [activeMap]
  );

  // Initialize on mount
  useEffect(() => {
    loadMaps().then((mapList) => {
      if (mapList.length > 0) {
        loadMap(mapList[0].id);
      }
    });
  }, [loadMaps, loadMap]);

  return {
    maps,
    activeMap,
    loading,
    error,
    loadMaps,
    loadMap,
    uploadMap,
    addNode,
    editNode,
    removeNode,
    addEdge,
    editEdge,
    removeEdge,
    removeMap,
  };
}
