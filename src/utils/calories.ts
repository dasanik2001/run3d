/** MET-based estimate for moderate running (default body weight 70 kg). */
const MET_RUNNING = 9.8;
const DEFAULT_WEIGHT_KG = 70;

export function estimateCalories(
  durationSec: number,
  weightKg = DEFAULT_WEIGHT_KG,
): number {
  if (durationSec < 1) return 0;
  const hours = durationSec / 3600;
  return Math.round(MET_RUNNING * weightKg * hours);
}

export function formatCalories(kcal: number): string {
  return `${kcal} kcal`;
}
