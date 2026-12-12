// Exact maths for the game rules. Online co-op runs the same game on two phones that must agree to the last bit.
// Math.hypot, Math.pow, sin and friends may round differently on different engines (iOS versions, Android), so
// game logic uses only + − × ÷ and Math.sqrt, which IEEE 754 requires to be exact everywhere.

/** Distance from (0,0) to (dx,dy). */
export function dist(dx: number, dy: number): number {
  return Math.sqrt(dx * dx + dy * dy);
}

/** base^n for a whole number n ≥ 0, by repeated multiplication. */
export function powi(base: number, n: number): number {
  let r = 1;
  for (let i = 0; i < n; i++) r *= base;
  return r;
}
