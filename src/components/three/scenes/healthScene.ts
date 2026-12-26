import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { disposeObject3D } from '../dispose';
import type { ProceduralSceneHandle } from '../types';

/** Smooth stylized ECG waveform returning normalized amplitude (-0.45..1.1). */
function ecgAmplitude(phase: number): number {
  const t = ((phase % 1) + 1) % 1;
  // P-wave
  const p = 0.14 * Math.exp(-Math.pow((t - 0.22) / 0.038, 2));
  // Q-dip
  const q = -0.18 * Math.exp(-Math.pow((t - 0.38) / 0.015, 2));
  // R-spike
  const r = 1.05 * Math.exp(-Math.pow((t - 0.41) / 0.014, 2));
  // S-dip
  const s = -0.38 * Math.exp(-Math.pow((t - 0.44) / 0.017, 2));
  // T-wave
  const tw = 0.26 * Math.exp(-Math.pow((t - 0.61) / 0.052, 2));
  return p + q + r + s + tw;
}

export function createHealthScene(): ProceduralSceneHandle {
  const group = new Group();

  // Concentric tilted emerald/teal vitality rings
  const ringRig = new Group();
  ringRig.rotation.x = 1.12;
  group.add(ringRig);

  const ringSpecs = [
    { radius: 0.72, tube: 0.02, color: 0xa7f3d0, opacity: 0.62 },
    { radius: 1.15, tube: 0.018, color: 0x34d399, opacity: 0.46 },
    { radius: 1.62, tube: 0.016, color: 0x14b8a6, opacity: 0.32 },
  ];

  const rings: Array<{ mesh: Mesh; mat: MeshBasicMaterial; baseOpacity: number }> = [];
  for (const spec of ringSpecs) {
    const geo = new TorusGeometry(spec.radius, spec.tube, 10, 72);
    const mat = new MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: spec.opacity,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new Mesh(geo, mat);
    ringRig.add(mesh);
    rings.push({ mesh, mat, baseOpacity: spec.opacity });
  }

  // Smooth 3D animated ECG heartbeat ribbon (3 parallel depth waves)
  const samples = 110;
  const width = 5.4;
  const strandConfigs = [
    { z: 0.14, yOffset: 0, color: 0xecfdf5, opacity: 0.95 },
    { z: 0.0, yOffset: -0.05, color: 0x34d399, opacity: 0.68 },
    { z: -0.18, yOffset: -0.1, color: 0x0d9488, opacity: 0.42 },
  ];

  const strands: Array<{
    positions: Float32Array;
    attr: BufferAttribute;
    mat: LineBasicMaterial;
    baseOpacity: number;
    z: number;
    yOffset: number;
  }> = [];

  for (const cfg of strandConfigs) {
    const positions = new Float32Array(samples * 3);
    for (let i = 0; i < samples; i++) {
      const u = i / (samples - 1);
      positions[i * 3] = (u - 0.5) * width;
      positions[i * 3 + 1] = cfg.yOffset;
      positions[i * 3 + 2] = cfg.z;
    }
    const geo = new BufferGeometry();
    const attr = new BufferAttribute(positions, 3);
    geo.setAttribute('position', attr);
    const mat = new LineBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: cfg.opacity,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const line = new Line(geo, mat);
    group.add(line);
    strands.push({
      positions,
      attr,
      mat,
      baseOpacity: cfg.opacity,
      z: cfg.z,
      yOffset: cfg.yOffset,
    });
  }

  // Travelling luminous pulse bead gliding along the primary ECG ribbon
  const beadGeo = new SphereGeometry(0.085, 12, 12);
  const beadMat = new MeshBasicMaterial({
    color: 0xecfdf5,
    transparent: true,
    opacity: 0.95,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const bead = new Mesh(beadGeo, beadMat);
  group.add(bead);

  const beadHaloGeo = new SphereGeometry(0.2, 12, 12);
  const beadHaloMat = new MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.34,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const beadHalo = new Mesh(beadHaloGeo, beadHaloMat);
  bead.add(beadHalo);

  let scrollPhase = 0;
  let ringWavePhase = 0;
  let ringSpinPhase = 0;
  let beadPhase = 0;

  return {
    group,
    update({ delta, audioBoost, readProgress }) {
      const cadence = 1 + audioBoost * 0.95;
      const glow = 1 + readProgress * 0.3 + audioBoost * 0.28;
      scrollPhase += delta * 0.42 * cadence;
      ringWavePhase += delta * 2.1 * cadence;
      ringSpinPhase += delta * 0.15 * cadence;
      beadPhase = (beadPhase + delta * 0.36 * cadence) % 1;

      // Update vitality rings
      rings.forEach(({ mesh, mat, baseOpacity }, idx) => {
        const wave = Math.sin(ringWavePhase - idx * 0.85);
        const scale = 1 + wave * (0.06 + audioBoost * 0.05);
        mesh.scale.setScalar(scale);
        mat.opacity = Math.min(0.95, baseOpacity * glow * (0.85 + 0.15 * wave));
      });
      ringRig.rotation.z = ringSpinPhase;

      // Update ECG ribbon strands in place (zero per-frame allocations)
      for (const strand of strands) {
        const arr = strand.positions;
        for (let i = 0; i < samples; i++) {
          const u = i / (samples - 1);
          const env = Math.sin(u * Math.PI);
          const amp = ecgAmplitude(u * 1.15 - scrollPhase) * (0.95 * env + 0.05);
          arr[i * 3 + 1] = amp * 0.92 + strand.yOffset;
        }
        strand.attr.needsUpdate = true;
        strand.mat.opacity = Math.min(1, strand.baseOpacity * glow);
      }

      // Position pulse bead along the primary strand
      const beadU = beadPhase;
      const beadEnv = Math.sin(beadU * Math.PI);
      const beadX = (beadU - 0.5) * width;
      const beadY = ecgAmplitude(beadU * 1.15 - scrollPhase) * (0.95 * beadEnv + 0.05) * 0.92;
      bead.position.set(beadX, beadY, 0.14);
      beadHaloMat.opacity = Math.min(0.6, 0.28 * glow);
    },
    dispose() {
      disposeObject3D(group);
    },
  };
}
