/** BR-005 / BR-006: percentage groups (effort distribution, onsite/offshore) must sum to exactly 100. */
export function sumsTo100(percentages: number[], epsilon = 0.01): boolean {
  const total = percentages.reduce((sum, value) => sum + value, 0);
  return Math.abs(total - 100) <= epsilon;
}
