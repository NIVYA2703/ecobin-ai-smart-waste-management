// Pure bin logic — mirrors backend/bin_logic.py exactly (testable, hysteresis 80/75)
export const LOCK_THRESHOLD = 80;
export const UNLOCK_THRESHOLD = 75;
export const BIN_HEIGHT_CM = 100; // simulated ultrasonic sensor: distance from top to waste surface
export const PROXIMITY_TRIGGER_CM = 90;

export function fillFromDistance(distanceCm: number, heightCm = BIN_HEIGHT_CM) {
  const clamped = Math.max(0, Math.min(heightCm, distanceCm));
  return Math.round(((heightCm - clamped) / heightCm) * 1000) / 10;
}
export function distanceFromFill(fillPct: number, heightCm = BIN_HEIGHT_CM) {
  const clamped = Math.max(0, Math.min(100, fillPct));
  return Math.round((heightCm * (1 - clamped / 100)) * 10) / 10;
}
export function shouldLock(fillPct: number, currentlyLocked = false) {
  if (!currentlyLocked && fillPct >= LOCK_THRESHOLD) return true;
  if (currentlyLocked && fillPct > UNLOCK_THRESHOLD) return true; // stay locked (hysteresis)
  return currentlyLocked && fillPct > UNLOCK_THRESHOLD;
}
export function shouldUnlock(fillPct: number, currentlyLocked: boolean) {
  return currentlyLocked && fillPct <= UNLOCK_THRESHOLD;
}
export function applyHysteresis(fillPct: number, currentlyLocked: boolean) {
  if (!currentlyLocked && fillPct >= LOCK_THRESHOLD) return true;
  if (currentlyLocked && fillPct <= UNLOCK_THRESHOLD) return false;
  return currentlyLocked;
}
export function lidShouldOpen(proximityCm: number, locked: boolean) {
  return !locked && proximityCm <= PROXIMITY_TRIGGER_CM;
}
export function ledForFill(fillPct: number, sensorStatus: string, locked: boolean) {
  if (sensorStatus !== "online") return "red";
  if (locked || fillPct >= LOCK_THRESHOLD) return "red";
  if (fillPct >= 60) return "amber";
  return "green";
}
export function statusForBin(fillPct: number, locked: boolean, sensorStatus: string) {
  if (sensorStatus === "faulty") return "faulty";
  if (locked) return "locked";
  if (fillPct >= LOCK_THRESHOLD) return "full";
  return "active";
}
export function sensorIsFaulty(readingDistanceCm: number | null, consecutiveFailures = 1) {
  return readingDistanceCm === null || readingDistanceCm < 0 || consecutiveFailures >= 3;
}
export function wasteKgForCollection(fillPct: number, capacityLitres: number, densityKgPerLitre = 0.18) {
  return Math.round(((fillPct / 100) * capacityLitres * densityKgPerLitre) * 10) / 10;
}
