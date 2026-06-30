const API_BASE = '/api';

/**
 * Generic fetch wrapper with JSON handling and error propagation.
 */
async function request(url, options = {}) {
  const config = { ...options };

  // Only set Content-Type for non-FormData requests
  if (!(config.body instanceof FormData)) {
    config.headers = {
      'Content-Type': 'application/json',
      ...config.headers,
    };
  }

  const res = await fetch(`${API_BASE}${url}`, config);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Maps ────────────────────────────────────────────
export const getMaps = () => request('/maps');

export const getMap = (id) => request(`/maps/${id}`);

export const createMap = (formData) =>
  request('/maps', { method: 'POST', body: formData });

export const updateMap = (id, data) =>
  request(`/maps/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteMap = (id) =>
  request(`/maps/${id}`, { method: 'DELETE' });

// ── Nodes ───────────────────────────────────────────
export const createNode = (mapId, data) =>
  request(`/maps/${mapId}/nodes`, { method: 'POST', body: JSON.stringify(data) });

export const updateNode = (mapId, nodeId, data) =>
  request(`/maps/${mapId}/nodes/${nodeId}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteNode = (mapId, nodeId) =>
  request(`/maps/${mapId}/nodes/${nodeId}`, { method: 'DELETE' });

// ── Edges ───────────────────────────────────────────
export const createEdge = (mapId, data) =>
  request(`/maps/${mapId}/edges`, { method: 'POST', body: JSON.stringify(data) });

export const updateEdge = (mapId, edgeId, data) =>
  request(`/maps/${mapId}/edges/${edgeId}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteEdge = (mapId, edgeId) =>
  request(`/maps/${mapId}/edges/${edgeId}`, { method: 'DELETE' });

// ── Route ───────────────────────────────────────────
export const getRoute = (mapId, fromId, toId) =>
  request(`/maps/${mapId}/route?from=${fromId}&to=${toId}`);
