import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  RingGeometry,
  TorusGeometry,
} from 'three';
import { disposeObject3D } from '../dispose';
import type { ProceduralSceneHandle } from '../types';

export function createCyberScene(): ProceduralSceneHandle {
  const group = new Group();
  const rig = new Group();
  rig.rotation.x = 0.28;
  group.add(rig);

  // Faceted hexagonal security shield core
  const hexGeo = new CylinderGeometry(0.92, 0.92, 0.24, 6);
  hexGeo.rotateX(Math.PI / 2);
  const hexMat = new MeshBasicMaterial({
    color: 0xe11d48,
    transparent: true,
    opacity: 0.26,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const hexCore = new Mesh(hexGeo, hexMat);
  rig.add(hexCore);

  const hexEdgesGeo = new EdgesGeometry(hexGeo);
  const hexEdgesMat = new LineBasicMaterial({
    color: 0xfda4af,
    transparent: true,
    opacity: 0.82,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const hexEdges = new LineSegments(hexEdgesGeo, hexEdgesMat);
  rig.add(hexEdges);

  // Inner crystalline beacon
  const beaconGeo = new OctahedronGeometry(0.32, 0);
  const beaconMat = new MeshBasicMaterial({
    color: 0xfff1f2,
    transparent: true,
    opacity: 0.72,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const beacon = new Mesh(beaconGeo, beaconMat);
  rig.add(beacon);

  // Counter-rotating crimson/rose containment rings
  const innerRingGeo = new TorusGeometry(1.32, 0.022, 8, 6);
  const innerRingMat = new MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.72,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const innerRing = new Mesh(innerRingGeo, innerRingMat);
  rig.add(innerRing);

  const outerRingGeo = new TorusGeometry(1.72, 0.018, 8, 72);
  const outerRingMat = new MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.42,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const outerRing = new Mesh(outerRingGeo, outerRingMat);
  rig.add(outerRing);

  const tiltedRingGeo = new TorusGeometry(1.52, 0.015, 8, 48, Math.PI * 1.35);
  const tiltedRingMat = new MeshBasicMaterial({
    color: 0xfecdd3,
    transparent: true,
    opacity: 0.56,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const tiltedRing = new Mesh(tiltedRingGeo, tiltedRingMat);
  tiltedRing.rotation.x = 0.6;
  rig.add(tiltedRing);

  // Sweeping radar arc
  const radarGeo = new RingGeometry(0.95, 1.72, 24, 1, 0, Math.PI / 3.4);
  const radarMat = new MeshBasicMaterial({
    color: 0xfb7185,
    side: DoubleSide,
    transparent: true,
    opacity: 0.22,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const radarSweep = new Mesh(radarGeo, radarMat);
  radarSweep.position.z = -0.05;
  rig.add(radarSweep);

  // Perimeter sentinel dots
  const dotGeo = new OctahedronGeometry(0.055, 0);
  const dotMat = new MeshBasicMaterial({
    color: 0xffe4e6,
    transparent: true,
    opacity: 0.9,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const sentinelGroup = new Group();
  const sentinelCount = 6;
  for (let i = 0; i < sentinelCount; i++) {
    const angle = (i / sentinelCount) * Math.PI * 2;
    const dot = new Mesh(dotGeo, dotMat);
    dot.position.set(Math.cos(angle) * 1.72, Math.sin(angle) * 1.72, 0);
    sentinelGroup.add(dot);
  }
  rig.add(sentinelGroup);

  let pulsePhase = 0;
  let swayPhase = 0;

  return {
    group,
    update({ delta, audioBoost, readProgress }) {
      const cadence = 1 + audioBoost * 1.25;
      const glow = 1 + readProgress * 0.32 + audioBoost * 0.28;
      pulsePhase += delta * 2.4 * cadence;
      swayPhase += delta * 0.4;

      rig.rotation.y = Math.sin(swayPhase) * 0.22;
      hexCore.rotation.z += delta * 0.14 * cadence;
      hexEdges.rotation.z = hexCore.rotation.z;
      beacon.rotation.y += delta * 0.85 * cadence;
      beacon.rotation.x += delta * 0.45 * cadence;
      innerRing.rotation.z -= delta * 0.32 * cadence;
      outerRing.rotation.z += delta * 0.22 * cadence;
      tiltedRing.rotation.z -= delta * 0.48 * cadence;
      tiltedRing.rotation.y += delta * 0.18 * cadence;
      radarSweep.rotation.z -= delta * 1.15 * cadence;
      sentinelGroup.rotation.z += delta * 0.22 * cadence;

      const pulse = 1 + Math.sin(pulsePhase) * (0.04 + audioBoost * 0.06);
      beacon.scale.setScalar(pulse);
      hexMat.opacity = Math.min(0.6, 0.24 * glow);
      hexEdgesMat.opacity = Math.min(1, 0.72 * glow);
      radarMat.opacity = Math.min(0.45, 0.18 * glow);
    },
    dispose() {
      disposeObject3D(group);
    },
  };
}
