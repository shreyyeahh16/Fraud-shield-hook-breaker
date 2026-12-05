import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateLocally,
  normalizeSelectedCardIds,
  sanitizeCheckResult,
} from '../src/lib/localRuleEngine.js';
import { SAMPLE_SCENARIOS } from '../src/lib/scamData.js';

function assertNoForbiddenTerms(result) {
  const combined = [
    result.plainVerdict,
    result.whyItIsDangerous,
    ...result.hookTacticsDetected,
    ...result.doRightNow,
    result.calmScriptToSay,
  ].join(' ');

  assert.equal(/\bsafe\b/i.test(combined), false, 'Output must never use the word "safe"');
  assert.equal(/\b\d+\s*%/.test(combined), false, 'Output must never include percentages');
}

test('detects digital arrest scam as HIGH_RISK', () => {
  const sample = SAMPLE_SCENARIOS.find((s) => s.id === 'cbi_digital_arrest');
  assert.ok(sample, 'Digital arrest sample must exist');

  const result = evaluateLocally(sample.selectedCardIds, sample.text);

  assert.equal(result.riskLevel, 'HIGH_RISK');
  assert.ok(result.hookTacticsDetected.includes('Fake authority'));
  assert.ok(result.hookTacticsDetected.includes('Fake arrest threat'));
  assert.ok(result.doRightNow.length >= 1 && result.doRightNow.length <= 5);
  assert.ok(result.calmScriptToSay.length > 0);
  assertNoForbiddenTerms(result);
});

test('detects OTP and UPI banking urgency scam as HIGH_RISK', () => {
  const result = evaluateLocally(
    ['authority', 'money_otp'],
    'Bank officer says my account is blocked today. Share OTP and UPI PIN urgently.'
  );

  assert.equal(result.riskLevel, 'HIGH_RISK');
  assert.ok(result.hookTacticsDetected.includes('Money or OTP trap'));
  assert.ok(result.doRightNow.some((step) => step.toLowerCase().includes('hang up')));
  assertNoForbiddenTerms(result);
});

test('handles benign everyday message without false alarm or forbidden safe claims', () => {
  const result = evaluateLocally([], 'Hello, let us meet for tea at 5 pm today.');

  assert.equal(result.riskLevel, 'UNCLEAR');
  assert.ok(result.plainVerdict.length > 0);
  assert.ok(result.doRightNow.length >= 1 && result.doRightNow.length <= 5);
  assertNoForbiddenTerms(result);
});

test('normalizes card IDs and ignores unknown values', () => {
  const normalized = normalizeSelectedCardIds(['arrest', 'unknown_card', 'arrest', 123, 'secrecy']);
  assert.deepEqual(normalized, ['arrest', 'secrecy']);
});

test('sanitizeCheckResult strips percentages and safe claims and enforces step limit', () => {
  const sanitized = sanitizeCheckResult({
    riskLevel: 'SUSPICIOUS',
    plainVerdict: 'This call is 100% safe and verified right now please check carefully',
    hookTacticsDetected: ['Urgency 95%'],
    whyItIsDangerous: 'It looks 100% safe at first.',
    doRightNow: ['1. One', '2. Two', '3. Three', '4. Four', '5. Five', '6. Six'],
    calmScriptToSay: 'Goodbye.',
  });

  assert.equal(sanitized.riskLevel, 'SUSPICIOUS');
  assert.equal(sanitized.doRightNow.length, 5);
  assertNoForbiddenTerms(sanitized);
});
