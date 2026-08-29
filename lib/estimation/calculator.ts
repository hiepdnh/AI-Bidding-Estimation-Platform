import { EFFORT_PROCESSES, type EffortLineItemKey } from './constants';

export interface ComplexityLevelInput {
  name: string;
  wbsPoint: number;
}

export interface EffortDistributionInput {
  process: string;
  percentage: number; // 0-100, must sum to 100 across the set (BR-005)
}

export interface OnsiteOffshoreInput {
  site: string; // "BrSE/SE" | "Offshore"
  value: number; // 0-100, must sum to 100 across the set (BR-006)
}

export interface EstimationParameterSet {
  adjustmentRate: number;
  codingProductivity: number;
  complexityLevels: ComplexityLevelInput[];
  effortDistribution: EffortDistributionInput[];
}

export interface LineItemEffortInput {
  complexityLevel: string;
  specificAdjustedRate: number;
}

export interface LineItemEffortColumns {
  wbsPoint: number;
  adjustedWbsPoint: number;
  effortRequirement: number;
  effortDesign: number;
  effortCoding: number;
  effortTesting: number;
  effortDeployment: number;
  effortUatSupport: number;
  effortManagement: number;
  totalEffortMd: number;
}

/** Floors to `decimals` places, matching the Excel template's rounding (docs/.../data-model.md §4). */
function roundDown(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.floor(value * factor) / factor;
}

function percentageOf(effortDistribution: EffortDistributionInput[], process: string): number {
  const match = effortDistribution.find((item) => item.process === process);
  return (match?.percentage ?? 0) / 100;
}

/**
 * BR-002/BR-003/BR-004/BR-011: derived effort columns are always computed, never hand-entered.
 * docs/tasks/ai-bidding-estimation-platform/data-model.md §4.
 */
export function calculateLineItemEffort(
  item: LineItemEffortInput,
  params: EstimationParameterSet
): LineItemEffortColumns {
  const complexity = params.complexityLevels.find((level) => level.name === item.complexityLevel);
  const wbsPoint = complexity?.wbsPoint ?? 1;

  const totalAdjustmentRate = params.adjustmentRate * item.specificAdjustedRate;
  const adjustedWbsPoint = roundDown(wbsPoint * totalAdjustmentRate, 2);
  const totalMd = adjustedWbsPoint * params.codingProductivity;

  const columns = Object.fromEntries(
    EFFORT_PROCESSES.map(({ key, process }) => [key, roundDown(totalMd * percentageOf(params.effortDistribution, process), 2)])
  ) as Record<(typeof EFFORT_PROCESSES)[number]['key'], number>;

  return {
    wbsPoint,
    adjustedWbsPoint,
    ...columns,
    totalEffortMd: roundDown(totalMd, 2),
  };
}

export interface SummaryLineItem {
  work: string;
  effortOffshoreMM: number;
  effortBrseSEMM: number;
}

/** Aggregates line items by process and splits Onsite/Offshore per BR-006 (data-model.md §4). */
export function buildSummary(
  items: Array<Pick<LineItemEffortColumns, EffortLineItemKey>>,
  onsiteOffshore: OnsiteOffshoreInput[]
): SummaryLineItem[] {
  const offshoreRatio = (onsiteOffshore.find((o) => o.site === 'Offshore')?.value ?? 85) / 100;
  const brseRatio = (onsiteOffshore.find((o) => o.site === 'BrSE/SE')?.value ?? 15) / 100;

  return EFFORT_PROCESSES.map(({ key, process }) => {
    const totalMd = items.reduce((sum, item) => sum + (item[key] ?? 0), 0);
    return {
      work: process,
      effortOffshoreMM: roundDown(totalMd * offshoreRatio, 2),
      effortBrseSEMM: roundDown(totalMd * brseRatio, 2),
    };
  });
}

export function sumTotalMd(items: Array<Pick<LineItemEffortColumns, 'totalEffortMd'>>): number {
  return roundDown(
    items.reduce((sum, item) => sum + item.totalEffortMd, 0),
    2
  );
}
