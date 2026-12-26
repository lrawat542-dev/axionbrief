import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  Vector3,
} from 'three';
import { disposeObject3D, seededRandom } from '../dispose';
import type { ProceduralSceneHandle } from '../types';

interface PulseState {
  mesh: Mesh;
  from: Vector3;
  to: Vector3;
  progress: number;
  speed: number;
}

export function createAiScene(): ProceduralSceneHandle {
  const rand = seededRandom(4201);
  const group = new Group();
  const constellation = new Group();
  group.add(constellation);

  // Central neural prism core
  const outerCoreGeo = new IcosahedronGeometry(0.88, 0);
  const outerCoreMat = new MeshBasicMaterial({
    color: 0xa78bfa,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const outerCore = new Mesh(outerCoreGeo, outerCoreMat);
  constellation.add(outerCore);

  const innerCoreGeo = new OctahedronGeometry(0.46, 0);
  const innerCoreMat = new MeshBasicMaterial({
    color: 0x6366f1,
    transparent: true,
    opacity: 0.55,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const innerCore = new Mesh(innerCoreGeo, innerCoreMat);
  constellation.add(innerCore);

  // Floating neural constellation nodes
  const nodeCount = 26;
  const nodePositions: Vector3[] = [];
  const nodeGeo = new OctahedronGeometry(0.055, 0);
  const nodeMat = new MeshBasicMaterial({
    color: 0xede9fe,
    transparent: true,
    opacity: 0.9,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const haloGeo = new IcosahedronGeometry(0.11, 0);
  const haloMat = new MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.25,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < nodeCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 1.05 + rand() * 0.95;
    const x = radius * Math.sin(phi) * Math.cos(theta) * 1.45;
    const y = radius * Math.cos(phi) * 0.85;
    const z = radius * Math.sin(phi) * Math.sin(theta) * 0.9;
    const pos = new Vector3(x, y, z);
    nodePositions.push(pos);

    const node = new Mesh(nodeGeo, nodeMat);
    node.position.copy(pos);
    constellation.add(node);

    if (i % 2 === 0) {
      const halo = new Mesh(haloGeo, haloMat);
      halo.position.copy(pos);
      constellation.add(halo);
    }
  }

  // Connecting synaptic lines
  const edges: Array<[Vector3, Vector3]> = [];
  const lineVerts: number[] = [];
  for (let i = 0; i < nodePositions.length; i++) {
    for (let j = i + 1; j < nodePositions.length; j++) {
      const dist = nodePositions[i].distanceTo(nodePositions[j]);
      if (dist < 1.38 && edges.length < 56) {
        edges.push([nodePositions[i], nodePositions[j]]);
        lineVerts.push(
          nodePositions[i].x,
          nodePositions[i].y,
          nodePositions[i].z,
          nodePositions[j].x,
          nodePositions[j].y,
          nodePositions[j].z,
        );
      }
    }
  }

  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute('position', new BufferAttribute(new Float32Array(lineVerts), 3));
  const lineMat = new LineBasicMaterial({
    color: 0x818cf8,
    transparent: true,
    opacity: 0.38,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const synapticLines = new LineSegments(lineGeo, lineMat);
  constellation.add(synapticLines);

  // Travelling electric signal pulses
  const pulseGeo = new OctahedronGeometry(0.052, 0);
  const pulseMat = new MeshBasicMaterial({
    color: 0xf5f3ff,
    transparent: true,
    opacity: 0.95,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const pulses: PulseState[] = [];
  const pulseCount = Math.min(8, edges.length);
  for (let i = 0; i < pulseCount; i++) {
    const edgeIdx = Math.floor((i * edges.length) / pulseCount);
    const [from, to] = edges[edgeIdx];
    const mesh = new Mesh(pulseGeo, pulseMat);
    constellation.add(mesh);
    pulses.push({
      mesh,
      from,
      to,
      progress: rand(),
      speed: 0.32 + rand() * 0.38,
    });
  }

  let breathPhase = 0;
  let tiltPhase = 0;

  return {
    group,
    update({ delta, audioBoost, readProgress }) {
      const cadence = 1 + audioBoost * 1.15;
      const glow = 1 + readProgress * 0.35 + audioBoost * 0.25;
      breathPhase += delta * 1.8 * cadence;
      tiltPhase += delta * 0.35;

      constellation.rotation.y += delta * 0.18 * cadence;
      constellation.rotation.x = Math.sin(tiltPhase) * 0.12;
      outerCore.rotation.y -= delta * 0.28 * cadence;
      outerCore.rotation.z += delta * 0.14 * cadence;
      innerCore.rotation.x += delta * 0.36 * cadence;
      const breathe = 1 + Math.sin(breathPhase) * (0.04 + audioBoost * 0.05);
      innerCore.scale.setScalar(breathe);

      outerCoreMat.opacity = Math.min(0.85, 0.36 * glow);
      innerCoreMat.opacity = Math.min(0.9, 0.48 * glow);
      lineMat.opacity = Math.min(0.75, 0.34 * glow);
      haloMat.opacity = Math.min(0.55, 0.22 * glow);

      for (const pulse of pulses) {
        pulse.progress = (pulse.progress + delta * pulse.speed * cadence) % 1;
        pulse.mesh.position.lerpVectors(pulse.from, pulse.to, pulse.progress);
        const s = 0.75 + Math.sin(pulse.progress * Math.PI) * 0.7;
        pulse.mesh.scale.setScalar(s);
      }
    },
    dispose() {
      disposeObject3D(group);
    },
  };
}
