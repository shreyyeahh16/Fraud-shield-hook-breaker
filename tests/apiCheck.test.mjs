import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/check.js';

const ORIGINAL_API_KEY = process.env.GEMINI_API_KEY;
const ORIGINAL_FETCH = globalThis.fetch;

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

afterEach(() => {
  if (ORIGINAL_API_KEY === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = ORIGINAL_API_KEY;
  }
  globalThis.fetch = ORIGINAL_FETCH;
});

test('rejects non-POST requests with 405 and Allow header', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const res = createMockRes();
    await handler({ method, body: {} }, res);

    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'POST');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(typeof res.body.error, 'string');
    assert.equal('stack' in res.body, false);
  }
});

test('returns clear 500 error when GEMINI_API_KEY is missing', async () => {
  process.env.GEMINI_API_KEY = '';
  const res = createMockRes();

  await handler(
    {
      method: 'POST',
      body: {
        selectedCardIds: ['arrest'],
        callerText: 'CBI officer told me I am under digital arrest.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 500);
  assert.match(res.body.error, /GEMINI_API_KEY/i);
  assert.equal('stack' in res.body, false);
});

test('validates input types and maximum callerText length', async () => {
  process.env.GEMINI_API_KEY = 'test-key-for-validation';

  const badTypeRes = createMockRes();
  await handler(
    { method: 'POST', body: { selectedCardIds: 'arrest', callerText: 'test' } },
    badTypeRes
  );
  assert.equal(badTypeRes.statusCode, 400);

  const badTextTypeRes = createMockRes();
  await handler(
    { method: 'POST', body: { selectedCardIds: [], callerText: { nested: true } } },
    badTextTypeRes
  );
  assert.equal(badTextTypeRes.statusCode, 400);

  const tooLongRes = createMockRes();
  await handler(
    { method: 'POST', body: { selectedCardIds: [], callerText: 'a'.repeat(2001) } },
    tooLongRes
  );
  assert.equal(tooLongRes.statusCode, 400);

  const invalidJsonRes = createMockRes();
  await handler({ method: 'POST', body: '{not-valid-json' }, invalidJsonRes);
  assert.equal(invalidJsonRes.statusCode, 400);
});

test('returns structured AI result when Gemini responds with valid JSON', async () => {
  process.env.GEMINI_API_KEY = 'test-key-for-mocked-gemini';

  const mockAiPayload = {
    riskLevel: 'HIGH_RISK',
    plainVerdict: 'Fake CBI arrest scam. Hang up now.',
    hookTacticsDetected: ['Fake authority', 'Artificial urgency', 'Secrecy and isolation'],
    whyItIsDangerous:
      'Real police and CBI never arrest anyone over video calls. They use fear to stop you from asking family for help.',
    doRightNow: [
      'Hang up the video call immediately.',
      'Tell a trusted family member right now.',
      'Report the caller number on sancharsaathi.gov.in/sfc.',
    ],
    calmScriptToSay: 'I am hanging up now and will verify this with my family.',
  };

  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(mockAiPayload) }],
              role: 'model',
            },
            finishReason: 'STOP',
          },
        ],
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );

  const res = createMockRes();
  await handler(
    {
      method: 'POST',
      body: {
        selectedCardIds: ['arrest', 'authority', 'stay_on_call'],
        callerText: 'CBI officer told me not to hang up the video call.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.usedFallback, false);
  assert.equal(res.body.result.riskLevel, 'HIGH_RISK');
  assert.equal(res.body.result.plainVerdict, mockAiPayload.plainVerdict);
  assert.deepEqual(res.body.result.hookTacticsDetected, mockAiPayload.hookTacticsDetected);
  assert.equal(res.body.result.doRightNow.length, 3);
});

test('falls back cleanly without exposing stack traces when Gemini request fails', async () => {
  process.env.GEMINI_API_KEY = 'test-key-for-fallback';

  globalThis.fetch = async () => {
    throw new Error('Simulated upstream outage');
  };

  const res = createMockRes();
  await handler(
    {
      method: 'POST',
      body: {
        selectedCardIds: ['arrest', 'authority', 'money_otp'],
        callerText: 'Pay customs fee now or face arrest.',
      },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.usedFallback, true);
  assert.equal(res.body.result.riskLevel, 'HIGH_RISK');
  assert.equal('stack' in res.body, false);
});
