import { ModuleId } from "../types/DataTypes";

/** XP for finishing a rep, and the most a perfect one earns. */
const RANGE: Record<ModuleId, [number, number]> = {
  writing: [10, 50],
  eloquence: [10, 50],
  mentor: [10, 50],
  reading: [8, 40],
  cadence: [8, 40],
  social: [8, 40],
};

export class XPRewardService {
  /** Showing up always earns something; quality earns the rest. */
  forRep(module: ModuleId, scorePercent: number): number {
    const [min, max] = RANGE[module];
    return Math.round(min + (Math.max(0, Math.min(100, scorePercent)) / 100) * (max - min));
  }

  maxFor(module: ModuleId): number {
    return RANGE[module][1];
  }
}
