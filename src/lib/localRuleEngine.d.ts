import type { TapCardOption } from './scamData';

export type RiskLevel = 'HIGH_RISK' | 'SUSPICIOUS' | 'UNCLEAR';

export interface CheckResult {
  riskLevel: RiskLevel;
  plainVerdict: string;
  hookTacticsDetected: string[];
  whyItIsDangerous: string;
  doRightNow: string[];
  calmScriptToSay: string;
}

export declare function normalizeSelectedCardIds(input: unknown): TapCardOption['id'][];
export declare function sanitizeCheckResult(raw: Partial<CheckResult>): CheckResult;
export declare function evaluateLocally(
  selectedCardIds: TapCardOption['id'][],
  callerText: string
): CheckResult;
