import type { Group } from 'three';

export interface SceneUpdateParams {
  elapsed: number;
  delta: number;
  /** 0 = normal idle cadence, 1 = actively narrating via Audio Brief */
  audioBoost: number;
  /** 0..1 reading progress across today's briefs */
  readProgress: number;
  /** Normalized desktop cursor position (-1..1) */
  pointerX: number;
  pointerY: number;
}

export interface ProceduralSceneHandle {
  group: Group;
  update: (params: SceneUpdateParams) => void;
  dispose: () => void;
}
