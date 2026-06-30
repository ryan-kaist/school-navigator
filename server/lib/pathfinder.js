/**
 * Dijkstra's shortest path algorithm for school navigation.
 * Operates on a bidirectional weighted graph of checkpoint nodes.
 */

export function findShortestPath(nodes, edges, startId, endId) {
  // Build adjacency list (bidirectional)
  const graph = new Map();

  for (const node of nodes) {
    graph.set(node.id, []);
  }

  for (const edge of edges) {
    graph.get(edge.from_node)?.push({ to: edge.to_node, weight: edge.weight || 1, edge });
    graph.get(edge.to_node)?.push({ to: edge.from_node, weight: edge.weight || 1, edge });
  }

  // Dijkstra with simple priority queue
  const distances = new Map();
  const previous = new Map();
  const visited = new Set();

  for (const node of nodes) {
    distances.set(node.id, Infinity);
  }
  distances.set(startId, 0);

  const pq = [{ id: startId, dist: 0 }];

  while (pq.length > 0) {
    // Extract minimum distance node
    pq.sort((a, b) => a.dist - b.dist);
    const current = pq.shift();

    if (visited.has(current.id)) continue;
    visited.add(current.id);

    if (current.id === endId) break;

    const neighbors = graph.get(current.id) || [];
    for (const neighbor of neighbors) {
      if (visited.has(neighbor.to)) continue;

      const newDist = distances.get(current.id) + neighbor.weight;
      if (newDist < distances.get(neighbor.to)) {
        distances.set(neighbor.to, newDist);
        previous.set(neighbor.to, { nodeId: current.id, edge: neighbor.edge });
        pq.push({ id: neighbor.to, dist: newDist });
      }
    }
  }

  // Reconstruct path
  if (!previous.has(endId) && startId !== endId) {
    return null;
  }

  const path = [];
  let currentId = endId;

  while (currentId) {
    const node = nodes.find((n) => n.id === currentId);
    if (node) path.unshift(node);
    const prev = previous.get(currentId);
    currentId = prev ? prev.nodeId : null;
  }

  return {
    path,
    totalDistance: distances.get(endId),
    steps: generateSteps(path, edges),
  };
}

/**
 * Generate human-readable navigation steps from a path.
 */
function generateSteps(pathNodes, edges) {
  const steps = [];

  for (let i = 0; i < pathNodes.length - 1; i++) {
    const current = pathNodes[i];
    const next = pathNodes[i + 1];

    // Find edge between current and next
    const edge = edges.find(
      (e) =>
        (e.from_node === current.id && e.to_node === next.id) ||
        (e.to_node === current.id && e.from_node === next.id)
    );

    // Determine direction
    let direction = 'straight';

    if (edge?.direction_hint) {
      direction = edge.direction_hint;
    } else if (i > 0) {
      const prev = pathNodes[i - 1];
      direction = calculateDirection(prev, current, next);
    }

    // Check floor change
    if (current.floor && next.floor && current.floor !== next.floor) {
      const currentFloor = parseInt(current.floor) || 0;
      const nextFloor = parseInt(next.floor) || 0;
      const isElevator = edge?.type === 'elevator' || current.type === 'elevator' || next.type === 'elevator';
      
      if (isElevator) {
        direction = nextFloor > currentFloor ? 'elevator_up' : 'elevator_down';
      } else {
        direction = nextFloor > currentFloor ? 'stairs_up' : 'stairs_down';
      }
    }

    steps.push({
      index: i,
      from: { id: current.id, name: current.name, x: current.x, y: current.y, floor: current.floor, map_id: current.map_id },
      to: { id: next.id, name: next.name, x: next.x, y: next.y, floor: next.floor, map_id: next.map_id },
      direction,
      instruction: generateInstruction(direction, current, next),
      needsAlert: direction !== 'straight',
    });
  }

  return steps;
}

/**
 * Calculate turn direction based on three consecutive points.
 * Uses cross product to determine left/right turn.
 */
function calculateDirection(prev, current, next) {
  // If floor changes on the current step, or prev and current were on different floors, do not calculate angle
  if (prev.map_id !== current.map_id || current.map_id !== next.map_id) {
    return 'straight';
  }

  const angle1 = Math.atan2(current.y - prev.y, current.x - prev.x);
  const angle2 = Math.atan2(next.y - current.y, next.x - current.x);

  let diff = angle2 - angle1;

  // Normalize to [-PI, PI]
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;

  const degrees = diff * (180 / Math.PI);

  if (Math.abs(degrees) < 30) return 'straight';
  if (degrees > 30 && degrees < 150) return 'right';
  if (degrees < -30 && degrees > -150) return 'left';
  return 'uturn';
}

/**
 * Generate Korean instruction text for a navigation step.
 */
function generateInstruction(direction, from, to) {
  const toFloorText = to.floor ? `${to.floor}층` : '';
  
  const instructions = {
    straight: `${to.name} 방향으로 직진하세요`,
    left: `${from.name}에서 좌회전하여 ${to.name}(으)로 이동하세요`,
    right: `${from.name}에서 우회전하여 ${to.name}(으)로 이동하세요`,
    uturn: `뒤돌아서 ${to.name} 방향으로 이동하세요`,
    stairs_up: `${from.name}에서 계단을 이용하여 ${toFloorText} ${to.name}(으)로 올라가세요`,
    stairs_down: `${from.name}에서 계단을 이용하여 ${toFloorText} ${to.name}(으)로 내려가세요`,
    elevator_up: `${from.name}에서 엘리베이터를 타고 ${toFloorText} ${to.name}(으)로 올라가세요`,
    elevator_down: `${from.name}에서 엘리베이터를 타고 ${toFloorText} ${to.name}(으)로 내려가세요`,
  };

  return instructions[direction] || `${to.name}(으)로 이동하세요`;
}
