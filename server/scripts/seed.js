// Test script to seed the database with sample data
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API = 'http://localhost:3001/api';

async function seed() {
  console.log('🌱 Seeding multi-floor test data...\n');

  const imagePath = path.join(__dirname, '..', 'test_floorplan.png');
  const fileBlob = new Blob([fs.readFileSync(imagePath)], { type: 'image/png' });

  // 1. Upload 1st Floor Map
  const form1 = new FormData();
  form1.append('image', fileBlob, 'test_floorplan.png');
  form1.append('name', '본관 1층');
  form1.append('floor_level', '1');
  form1.append('image_width', '1024');
  form1.append('image_height', '1024');

  const map1Res = await fetch(`${API}/maps`, { method: 'POST', body: form1 });
  const map1 = await map1Res.json();
  console.log('✅ Map 1F created:', map1.id, map1.name);

  // 2. Upload 2nd Floor Map
  const form2 = new FormData();
  form2.append('image', fileBlob, 'test_floorplan.png');
  form2.append('name', '본관 2층');
  form2.append('floor_level', '2');
  form2.append('image_width', '1024');
  form2.append('image_height', '1024');

  const map2Res = await fetch(`${API}/maps`, { method: 'POST', body: form2 });
  const map2 = await map2Res.json();
  console.log('✅ Map 2F created:', map2.id, map2.name);

  // 3. Add Nodes on 1F
  const nodeData1F = [
    { name: '1층 현관', x: 0.50, y: 0.90, floor: '1', type: 'normal' },
    { name: '1층 행정실', x: 0.20, y: 0.75, floor: '1', type: 'normal' },
    { name: '1층 보건실', x: 0.80, y: 0.75, floor: '1', type: 'normal' },
    { name: '1층 중앙 계단', x: 0.50, y: 0.40, floor: '1', type: 'stairs' },
    { name: '1층 엘리베이터', x: 0.45, y: 0.40, floor: '1', type: 'elevator' },
  ];

  const nodes1F = [];
  for (const nd of nodeData1F) {
    const res = await fetch(`${API}/maps/${map1.id}/nodes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nd),
    });
    const node = await res.json();
    nodes1F.push(node);
    console.log(`  📍 1F Node: ${node.name} (${node.id.slice(0, 8)}...)`);
  }

  // 4. Add Nodes on 2F
  const nodeData2F = [
    { name: '2층 중앙 계단', x: 0.50, y: 0.40, floor: '2', type: 'stairs' },
    { name: '2층 엘리베이터', x: 0.45, y: 0.40, floor: '2', type: 'elevator' },
    { name: '2층 도서관', x: 0.80, y: 0.25, floor: '2', type: 'normal' },
    { name: '2층 교실 2-1', x: 0.20, y: 0.25, floor: '2', type: 'normal' },
  ];

  const nodes2F = [];
  for (const nd of nodeData2F) {
    const res = await fetch(`${API}/maps/${map2.id}/nodes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nd),
    });
    const node = await res.json();
    nodes2F.push(node);
    console.log(`  📍 2F Node: ${node.name} (${node.id.slice(0, 8)}...)`);
  }

  // 5. Connect 1F Internal Edges
  const edges1F = [
    { from: nodes1F[0], to: nodes1F[1], type: 'walk' }, // 현관 - 행정실
    { from: nodes1F[0], to: nodes1F[2], type: 'walk' }, // 현관 - 보건실
    { from: nodes1F[0], to: nodes1F[3], type: 'walk' }, // 현관 - 중앙계단
    { from: nodes1F[0], to: nodes1F[4], type: 'walk' }, // 현관 - 엘리베이터
  ];

  for (const ed of edges1F) {
    await fetch(`${API}/maps/${map1.id}/edges`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from_node: ed.from.id,
        to_node: ed.to.id,
        type: ed.type,
      }),
    });
    console.log(`  🔗 1F Edge: ${ed.from.name} → ${ed.to.name}`);
  }

  // 6. Connect 2F Internal Edges
  const edges2F = [
    { from: nodes2F[0], to: nodes2F[2], type: 'walk' }, // 계단 - 도서관
    { from: nodes2F[0], to: nodes2F[3], type: 'walk' }, // 계단 - 교실 2-1
    { from: nodes2F[1], to: nodes2F[2], type: 'walk' }, // 엘리베이터 - 도서관
  ];

  for (const ed of edges2F) {
    await fetch(`${API}/maps/${map2.id}/edges`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from_node: ed.from.id,
        to_node: ed.to.id,
        type: ed.type,
      }),
    });
    console.log(`  🔗 2F Edge: ${ed.from.name} → ${ed.to.name}`);
  }

  // 7. Connect Inter-floor Edges (Vertical connects)
  const interFloorEdges = [
    { from: nodes1F[3], to: nodes2F[0], type: 'stairs' },    // 1층 계단 → 2층 계단
    { from: nodes1F[4], to: nodes2F[1], type: 'elevator' },  // 1층 엘리베이터 → 2층 엘리베이터
  ];

  for (const ed of interFloorEdges) {
    await fetch(`${API}/maps/${map1.id}/edges`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from_node: ed.from.id,
        to_node: ed.to.id,
        type: ed.type,
      }),
    });
    console.log(`  🌉 Inter-floor Edge: ${ed.from.name} → ${ed.to.name} (${ed.type})`);
  }

  // 8. Test route calculation (1F Entrance to 2F Library)
  console.log('\n🧭 Testing multi-floor route calculation (1F 현관 → 2F 도서관)...');
  const routeRes = await fetch(`${API}/maps/${map1.id}/route?from=${nodes1F[0].id}&to=${nodes2F[2].id}`);
  const route = await routeRes.json();

  console.log(`  📏 Total distance weight: ${route.totalDistance.toFixed(4)}`);
  console.log(`  📋 Steps (${route.steps.length}):`);
  route.steps.forEach((step, i) => {
    console.log(`     ${i + 1}. [${step.direction}] ${step.instruction}`);
  });

  console.log(`\n🔗 Test multi-floor navigation URL:`);
  console.log(`   http://localhost:5173/navi?start=${nodes1F[0].id}`);
  console.log(`\n✨ Seeding complete!`);
}

seed().catch(console.error);
