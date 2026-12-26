import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { disposeObject3D, seededRandom } from '../dispose';
import type { ProceduralSceneHandle } from '../types';

export function createSpaceScene(): ProceduralSceneHandle {
  const rand = seededRandom(8842);
  const group = new Group();

  // Wide drifting micro-starfield
  const starCount = 140;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const palette = [
    [0.88, 0.95, 1.0], // pale sky
    [0.49, 0.83, 0.99], // cyan
    [0.65, 0.55, 0.98], // indigo
  ];

  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (rand() - 0.5) * 10;
    starPos[i * 3 + 1] = (rand() - 0.5) * 3.6;
    starPos[i * 3 + 2] = -2.8 + rand() * 3.6;
    const c = palette[Math.floor(rand() * palette.length)];
    starColors[i * 3] = c[0];
    starColors[i * 3 + 1] = c[1];
    starColors[i * 3 + 2] = c[2];
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new BufferAttribute(starColors, 3));
  const starMat = new PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.82,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const starfield = new Points(starGeo, starMat);
  group.add(starfield);

  // Planet assembly
  const planetRig = new Group();
  group.add(planetRig);

  const planetGeo = new SphereGeometry(0.92, 32, 24);
  const planetMat = new MeshBasicMaterial({
    color: 0x0369a1,
    transparent: true,
    opacity: 0.86,
  });
  const planet = new Mesh(planetGeo, planetMat);
  planetRig.add(planet);

  // Subtle wireframe shell for stylized architectural depth
  const shellGeo = new SphereGeometry(0.935, 16, 12);
  const shellMat = new MeshBasicMaterial({
    color: 0x7dd3fc,
    wireframe: true,
    transparent: true,
    opacity: 0.24,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const shell = new Mesh(shellGeo, shellMat);
  planetRig.add(shell);

  // Atmospheric rim glow
  const atmoGeo = new SphereGeometry(1.12, 28, 20);
  const atmoMat = new MeshBasicMaterial({
    color: 0x38bdf8,
    side: BackSide,
    transparent: true,
    opacity: 0.28,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const atmosphere = new Mesh(atmoGeo, atmoMat);
  planetRig.add(atmosphere);

  // Tilted orbital ring & hairline rims
  const orbitRig = new Group();
  orbitRig.rotation.x = 1.24;
  orbitRig.rotation.y = -0.24;
  planetRig.add(orbitRig);

  const diskGeo = new RingGeometry(1.26, 1.82, 64);
  const diskMat = new MeshBasicMaterial({
    color: 0x38bdf8,
    side: DoubleSide,
    transparent: true,
    opacity: 0.22,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const ringDisk = new Mesh(diskGeo, diskMat);
  orbitRig.add(ringDisk);

  const outerRimGeo = new TorusGeometry(1.82, 0.015, 8, 72);
  const outerRimMat = new MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.72,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  orbitRig.add(new Mesh(outerRimGeo, outerRimMat));

  const innerRimGeo = new TorusGeometry(1.26, 0.012, 8, 64);
  const innerRimMat = new MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.48,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  orbitRig.add(new Mesh(innerRimGeo, innerRimMat));

  // Orbiting satellite node
  const satGeo = new IcosahedronGeometry(0.11, 0);
  const satMat = new MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.96,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const satellite = new Mesh(satGeo, satMat);
  orbitRig.add(satellite);

  const satGlowGeo = new SphereGeometry(0.24, 12, 12);
  const satGlowMat = new MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.3,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  satellite.add(new Mesh(satGlowGeo, satGlowMat));

  let orbitPhase = 0;

  return {
    group,
    update({ delta, audioBoost, readProgress }) {
      const cadence = 1 + audioBoost * 1.1;
      const glow = 1 + readProgress * 0.32 + audioBoost * 0.25;
      orbitPhase += delta * 0.52 * cadence;

      planetRig.rotation.y += delta * 0.1 * cadence;
      shell.rotation.y -= delta * 0.06 * cadence;
      starfield.rotation.z += delta * 0.015 * cadence;

      const angle = orbitPhase;
      satellite.position.set(Math.cos(angle) * 1.82, Math.sin(angle) * 1.82, 0);
      satellite.rotation.x += delta * 0.9 * cadence;

      atmoMat.opacity = Math.min(0.55, 0.26 * glow);
      outerRimMat.opacity = Math.min(0.95, 0.65 * glow);
      starMat.opacity = Math.min(1, 0.72 * glow);
    },
    dispose() {
      disposeObject3D(group);
    },
  };
}
