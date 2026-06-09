export class XPRewardService {
  calculateWritingXP(totalGrade: number): number {
    return clampInt(Math.round(10 + (totalGrade / 100) * 40), 10, 50);
  }

  calculateReadingXP(scorePercent: number): number {
    return clampInt(Math.round(8 + (scorePercent / 100) * 32), 8, 40);
  }

  calculateCadenceXP(scorePercent: number): number {
    return clampInt(Math.round(8 + (scorePercent / 100) * 32), 8, 40);
  }

  calculateSocialXP(scorePercent: number): number {
    return clampInt(Math.round(8 + (scorePercent / 100) * 32), 8, 40);
  }

  calculateEloquenceXP(scorePercent: number): number {
    return clampInt(Math.round(10 + (scorePercent / 100) * 40), 10, 50);
  }
}

function clampInt(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.floor(n)));
}

