import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { disposeObject3D } from '../dispose';
import type { ProceduralSceneHandle } from '../types';

export function createIndiaScene(): ProceduralSceneHandle {
  const group = new Group();
  const rig = new Group();
  rig.rotation.x = 0.16;
  group.add(rig);

  // Faceted 24-spoke architectural Chakra core
  const spokeCount = 24;
  const wheelRadius = 1.05;
  const spokeVerts: number[] = [];
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const innerR = 0.24;
    const x1 = Math.cos(angle) * innerR;
    const y1 = Math.sin(angle) * innerR;
    const x2 = Math.cos(angle) * wheelRadius;
    const y2 = Math.sin(angle) * wheelRadius;
    spokeVerts.push(x1, y1, 0, x2, y2, 0);
  }
  const spokeGeo = new BufferGeometry();
  spokeGeo.setAttribute('position', new BufferAttribute(new Float32Array(spokeVerts), 3));
  const spokeMat = new LineBasicMaterial({
    color: 0xffedd5,
    transparent: true,
    opacity: 0.65,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const spokes = new LineSegments(spokeGeo, spokeMat);
  rig.add(spokes);

  // Main ivory-saffron Chakra rim
  const rimGeo = new TorusGeometry(wheelRadius, 0.032, 10, 72);
  const rimMat = new MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.82,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const rim = new Mesh(rimGeo, rimMat);
  rig.add(rim);

  // Inner faceted hub prism
  const hubGeo = new OctahedronGeometry(0.26, 0);
  const hubMat = new MeshBasicMaterial({
    color: 0xfff7ed,
    transparent: true,
    opacity: 0.88,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const hub = new Mesh(hubGeo, hubMat);
  rig.add(hub);

  const hubHaloGeo = new SphereGeometry(0.42, 14, 14);
  const hubHaloMat = new MeshBasicMaterial({
    color: 0xea580c,
    transparent: true,
    opacity: 0.3,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  hub.add(new Mesh(hubHaloGeo, hubHaloMat));

  // Concentric saffron/gold & emerald orbital rings
  const saffronOrbitGeo = new TorusGeometry(1.52, 0.02, 8, 72);
  const saffronOrbitMat = new MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.56,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const saffronOrbit = new Mesh(saffronOrbitGeo, saffronOrbitMat);
  saffronOrbit.rotation.x = 1.05;
  saffronOrbit.rotation.y = -0.32;
  rig.add(saffronOrbit);

  const emeraldOrbitGeo = new TorusGeometry(1.78, 0.018, 8, 72);
  const emeraldOrbitMat = new MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.5,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const emeraldOrbit = new Mesh(emeraldOrbitGeo, emeraldOrbitMat);
  emeraldOrbit.rotation.x = -0.92;
  emeraldOrbit.rotation.y = 0.48;
  rig.add(emeraldOrbit);

  // Subtle pulsing signal nodes orbiting the emblem
  const nodeGeo = new OctahedronGeometry(0.068, 0);
  const saffronNodeMat = new MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.92,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const emeraldNodeMat = new MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.92,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const saffronNodes = [0, 1, 2].map(() => {
    const mesh = new Mesh(nodeGeo, saffronNodeMat);
    saffronOrbit.add(mesh);
    return mesh;
  });

  const emeraldNodes = [0, 1, 2].map(() => {
    const mesh = new Mesh(nodeGeo, emeraldNodeMat);
    emeraldOrbit.add(mesh);
    return mesh;
  });

  let swayPhase = 0;
  let pulsePhase = 0;
  let saffronOrbitPhase = 0;
  let emeraldOrbitPhase = 0;
  let saffronPulsePhase = 0;
  let emeraldPulsePhase = 0;

  return {
    group,
    update({ delta, audioBoost, readProgress }) {
      const cadence = 1 + audioBoost * 1.15;
      const glow = 1 + readProgress * 0.32 + audioBoost * 0.28;
      swayPhase += delta * 0.36;
      pulsePhase += delta * 2.2 * cadence;
      saffronOrbitPhase += delta * 0.42 * cadence;
      emeraldOrbitPhase += delta * 0.38 * cadence;
      saffronPulsePhase += delta * 3.1;
      emeraldPulsePhase += delta * 2.8;

      spokes.rotation.z -= delta * 0.22 * cadence;
      rim.rotation.z += delta * 0.1 * cadence;
      hub.rotation.y += delta * 0.65 * cadence;
      hub.rotation.x += delta * 0.32 * cadence;
      saffronOrbit.rotation.z += delta * 0.26 * cadence;
      emeraldOrbit.rotation.z -= delta * 0.22 * cadence;
      rig.rotation.y = Math.sin(swayPhase) * 0.18;

      const pulse = 1 + Math.sin(pulsePhase) * (0.04 + audioBoost * 0.06);
      hub.scale.setScalar(pulse);
      rimMat.opacity = Math.min(1, 0.72 * glow);
      spokeMat.opacity = Math.min(0.95, 0.56 * glow);
      saffronOrbitMat.opacity = Math.min(0.88, 0.48 * glow);
      emeraldOrbitMat.opacity = Math.min(0.85, 0.44 * glow);
      hubHaloMat.opacity = Math.min(0.55, 0.26 * glow);

      saffronNodes.forEach((node, idx) => {
        const angle = (idx / saffronNodes.length) * Math.PI * 2 + saffronOrbitPhase;
        node.position.set(Math.cos(angle) * 1.52, Math.sin(angle) * 1.52, 0);
        const s = 0.8 + Math.sin(saffronPulsePhase + idx * 1.4) * 0.28;
        node.scale.setScalar(s);
      });

      emeraldNodes.forEach((node, idx) => {
        const angle = (idx / emeraldNodes.length) * Math.PI * 2 - emeraldOrbitPhase;
        node.position.set(Math.cos(angle) * 1.78, Math.sin(angle) * 1.78, 0);
        const s = 0.8 + Math.sin(emeraldPulsePhase + idx * 1.7) * 0.28;
        node.scale.setScalar(s);
      });
    },
    dispose() {
      disposeObject3D(group);
    },
  };
}
