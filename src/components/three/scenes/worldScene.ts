import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  QuadraticBezierCurve3,
  SphereGeometry,
  Vector3,
} from 'three';
import { disposeObject3D } from '../dispose';
import type { ProceduralSceneHandle } from '../types';

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): Vector3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return new Vector3(
    radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.sin(lon),
  );
}

interface ArcPulse {
  curve: QuadraticBezierCurve3;
  bead: Mesh;
  progress: number;
  speed: number;
}

export function createWorldScene(): ProceduralSceneHandle {
  const group = new Group();
  const globeRig = new Group();
  globeRig.rotation.z = 0.2;
  group.add(globeRig);

  const radius = 1.24;

  // Inner dark sphere for subtle depth separation
  const coreGeo = new SphereGeometry(radius * 0.97, 24, 18);
  const coreMat = new MeshBasicMaterial({
    color: 0x1c1917,
    transparent: true,
    opacity: 0.52,
  });
  globeRig.add(new Mesh(coreGeo, coreMat));

  // Mathematical latitude/longitude meridians
  const lineVerts: number[] = [];
  const segs = 36;
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let s = 0; s < segs; s++) {
      const a = latLonToVec3(lat, (s / segs) * 360, radius);
      const b = latLonToVec3(lat, ((s + 1) / segs) * 360, radius);
      lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  for (let lon = 0; lon < 180; lon += 30) {
    for (let s = 0; s < segs; s++) {
      const a = latLonToVec3(-90 + (s / segs) * 360, lon, radius);
      const b = latLonToVec3(-90 + ((s + 1) / segs) * 360, lon, radius);
      lineVerts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }

  const meridianGeo = new BufferGeometry();
  meridianGeo.setAttribute('position', new BufferAttribute(new Float32Array(lineVerts), 3));
  const meridianMat = new LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.26,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  globeRig.add(new LineSegments(meridianGeo, meridianMat));

  // Dotted Fibonacci globe shell
  const dotCount = 120;
  const dotPositions = new Float32Array(dotCount * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < dotCount; i++) {
    const y = 1 - (i / (dotCount - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    dotPositions[i * 3] = Math.cos(theta) * r * (radius * 1.005);
    dotPositions[i * 3 + 1] = y * (radius * 1.005);
    dotPositions[i * 3 + 2] = Math.sin(theta) * r * (radius * 1.005);
  }
  const dotsGeo = new BufferGeometry();
  dotsGeo.setAttribute('position', new BufferAttribute(dotPositions, 3));
  const dotsMat = new PointsMaterial({
    color: 0xfde68a,
    size: 0.042,
    transparent: true,
    opacity: 0.62,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  globeRig.add(new Points(dotsGeo, dotsMat));

  // Great-circle communication arcs connecting global hubs
  const routes: Array<[number, number, number, number, number]> = [
    [40.7, -74, 51.5, 0, 0.34], // New York -> London
    [51.5, 0, 28.6, 77.2, 0.38], // London -> Delhi
    [28.6, 77.2, 35.6, 139.7, 0.3], // Delhi -> Tokyo
    [35.6, 139.7, 37.7, -122.4, 0.42], // Tokyo -> SF
    [-23.5, -46.6, 48.8, 2.3, 0.45], // Sao Paulo -> Paris
  ];

  const arcMat = new LineBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const hubGeo = new SphereGeometry(0.055, 8, 8);
  const hubMat = new MeshBasicMaterial({
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.9,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const pulseGeo = new SphereGeometry(0.068, 10, 10);
  const pulseMat = new MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.95,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const arcPulses: ArcPulse[] = [];
  routes.forEach(([lat1, lon1, lat2, lon2, speed], idx) => {
    const start = latLonToVec3(lat1, lon1, radius);
    const end = latLonToVec3(lat2, lon2, radius);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const lift = radius + 0.35 + start.distanceTo(end) * 0.22;
    mid.normalize().multiplyScalar(lift);

    const curve = new QuadraticBezierCurve3(start, mid, end);
    const arcGeo = new BufferGeometry().setFromPoints(curve.getPoints(32));
    globeRig.add(new Line(arcGeo, arcMat));

    const hubA = new Mesh(hubGeo, hubMat);
    hubA.position.copy(start);
    globeRig.add(hubA);

    const hubB = new Mesh(hubGeo, hubMat);
    hubB.position.copy(end);
    globeRig.add(hubB);

    const bead = new Mesh(pulseGeo, pulseMat);
    globeRig.add(bead);
    arcPulses.push({
      curve,
      bead,
      progress: (idx * 0.21) % 1,
      speed,
    });
  });

  let tiltPhase = 0;

  return {
    group,
    update({ delta, audioBoost, readProgress }) {
      const cadence = 1 + audioBoost * 1.15;
      const glow = 1 + readProgress * 0.32 + audioBoost * 0.25;
      tiltPhase += delta * 0.3;

      globeRig.rotation.y += delta * 0.2 * cadence;
      globeRig.rotation.x = 0.2 + Math.sin(tiltPhase) * 0.08;

      meridianMat.opacity = Math.min(0.55, 0.24 * glow);
      dotsMat.opacity = Math.min(0.92, 0.58 * glow);
      arcMat.opacity = Math.min(0.95, 0.65 * glow);

      for (const ap of arcPulses) {
        ap.progress = (ap.progress + delta * ap.speed * cadence) % 1;
        ap.curve.getPoint(ap.progress, ap.bead.position);
        const s = 0.75 + Math.sin(ap.progress * Math.PI) * 0.65;
        ap.bead.scale.setScalar(s);
      }
    },
    dispose() {
      disposeObject3D(group);
    },
  };
}
