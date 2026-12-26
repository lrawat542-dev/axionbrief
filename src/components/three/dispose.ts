import type { Material, Object3D } from 'three';

interface DisposableGeometry {
  dispose: () => void;
}

interface RenderableObject extends Object3D {
  geometry?: DisposableGeometry;
  material?: Material | Material[];
}

export function disposeObject3D(root: Object3D): void {
  const geometries = new Set<DisposableGeometry>();
  const materials = new Set<Material>();

  root.traverse((node) => {
    const obj = node as RenderableObject;
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      geometries.add(obj.geometry);
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        for (const mat of obj.material) {
          materials.add(mat);
        }
      } else {
        materials.add(obj.material);
      }
    }
  });

  for (const geometry of geometries) {
    geometry.dispose();
  }
  for (const material of materials) {
    material.dispose();
  }
}

/** Deterministic PRNG (Mulberry32) so procedural scenes look identical every load. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
