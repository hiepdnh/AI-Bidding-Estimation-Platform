/**
 * Baseline defaults seeded on first run (docs/tasks/ai-bidding-estimation-platform/requirements.md
 * Phụ lục B/C, BR-002). Admin can edit all of these afterwards via /admin/parameters.
 */

export const DEFAULT_ADJUSTMENT_RATE = 1.0;
export const DEFAULT_CODING_PRODUCTIVITY = 2.0;

export const DEFAULT_COMPLEXITY_LEVELS = [
  { index: 1, name: 'Very Simple', wbsPoint: 1 },
  { index: 2, name: 'Simple', wbsPoint: 2 },
  { index: 3, name: 'Normal', wbsPoint: 3 },
  { index: 4, name: 'Complex', wbsPoint: 5 },
  { index: 5, name: 'Very Complex', wbsPoint: 8 },
] as const;

/**
 * Canonical process list. `key` matches the estimation_line_items effort column for that process;
 * order matches the Estimation Summary rows (BR-004).
 */
export const EFFORT_PROCESSES = [
  { index: 1, key: 'effortRequirement', process: 'Requirement', defaultPercentage: 10 },
  { index: 2, key: 'effortDesign', process: 'Design', defaultPercentage: 20 },
  { index: 3, key: 'effortCoding', process: 'Coding', defaultPercentage: 30 },
  { index: 4, key: 'effortTesting', process: 'Testing', defaultPercentage: 20 },
  { index: 5, key: 'effortDeployment', process: 'Deployment', defaultPercentage: 5 },
  { index: 6, key: 'effortUatSupport', process: 'UAT Support & Golive Support', defaultPercentage: 5 },
  { index: 7, key: 'effortManagement', process: 'Management & Communication', defaultPercentage: 10 },
] as const;

export type EffortLineItemKey = (typeof EFFORT_PROCESSES)[number]['key'];

export const DEFAULT_ONSITE_OFFSHORE = [
  { index: 1, site: 'BrSE/SE', value: 15, remarks: 'Support Offshore when development' },
  { index: 2, site: 'Offshore', value: 85, remarks: 'Development, test, deployment, UAT, management' },
] as const;

export const COMPLEXITY_LEVEL_NAMES = DEFAULT_COMPLEXITY_LEVELS.map((c) => c.name);
