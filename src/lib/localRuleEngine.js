import { TAP_CARD_OPTIONS } from './scamData.js';

const VALID_CARD_IDS = new Set(TAP_CARD_OPTIONS.map((item) => item.id));

export function normalizeSelectedCardIds(input) {
  if (!Array.isArray(input)) return [];
  const unique = [];
  for (const item of input) {
    if (typeof item === 'string' && VALID_CARD_IDS.has(item)) {
      if (!unique.includes(item)) {
        unique.push(item);
      }
    }
  }
  return unique;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsAny(text, terms) {
  return terms.some((term) => new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i').test(text));
}

function trimToMaxWords(value, maxWords) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ').replace(/[.,;:!?]+$/, '')}.`;
}

function stripForbiddenClaims(text) {
  return text
    .replace(/\b100\s*%/gi, 'completely')
    .replace(/\b\d{1,3}\s*%/g, '')
    .replace(/\bsafe\b/gi, 'verified')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function sanitizeCheckResult(raw) {
  const riskLevel =
    raw &&
    (raw.riskLevel === 'HIGH_RISK' ||
      raw.riskLevel === 'SUSPICIOUS' ||
      raw.riskLevel === 'UNCLEAR')
      ? raw.riskLevel
      : 'UNCLEAR';

  const defaultVerdict =
    riskLevel === 'HIGH_RISK'
      ? 'High risk scam call. Hang up now.'
      : riskLevel === 'SUSPICIOUS'
        ? 'Suspicious signs found. Slow down and check.'
        : 'Not clear. Check using a trusted number.';

  const plainVerdict = trimToMaxWords(
    stripForbiddenClaims(
      raw && typeof raw.plainVerdict === 'string' && raw.plainVerdict.trim()
        ? raw.plainVerdict
        : defaultVerdict
    ),
    8
  );

  const hookTacticsDetected =
    raw && Array.isArray(raw.hookTacticsDetected)
      ? raw.hookTacticsDetected
          .filter((item) => typeof item === 'string' && item.trim().length > 0)
          .map((item) => stripForbiddenClaims(item))
          .slice(0, 6)
      : [];

  const defaultWhy =
    riskLevel === 'HIGH_RISK'
      ? 'Scammers use fear, secrecy and urgency to stop you from thinking clearly. Real police, courts and banks never demand money or secrecy on a call.'
      : riskLevel === 'SUSPICIOUS'
        ? 'This message uses pressure tactics that scammers often use. Never share details or pay until you verify through a saved official number.'
        : 'There is not enough detail to tell what is happening. Always verify by hanging up and calling a trusted saved number.';

  const whyItIsDangerous = trimToMaxWords(
    stripForbiddenClaims(
      raw && typeof raw.whyItIsDangerous === 'string' && raw.whyItIsDangerous.trim()
        ? raw.whyItIsDangerous
        : defaultWhy
    ),
    40
  );

  const defaultSteps = [
    'Hang up the call or stop replying right now.',
    'Keep your money, OTP, PIN and passwords private.',
    'Call a trusted family member or official saved number.',
    'Report the scam number on sancharsaathi.gov.in/sfc.',
  ];

  const cleanedSteps =
    raw && Array.isArray(raw.doRightNow)
      ? raw.doRightNow
          .filter((step) => typeof step === 'string' && step.trim().length > 0)
          .map((step) =>
            trimToMaxWords(stripForbiddenClaims(step.replace(/^\d+[.)]\s*/, '')), 15)
          )
          .slice(0, 5)
      : [];

  const doRightNow = cleanedSteps.length > 0 ? cleanedSteps : defaultSteps;

  const calmScriptToSay =
    raw && typeof raw.calmScriptToSay === 'string' && raw.calmScriptToSay.trim().length > 0
      ? stripForbiddenClaims(raw.calmScriptToSay.trim())
      : 'I am hanging up now and will verify this directly through official channels.';

  return {
    riskLevel,
    plainVerdict,
    hookTacticsDetected:
      hookTacticsDetected.length > 0 ? hookTacticsDetected : ['Unverified pressure contact'],
    whyItIsDangerous,
    doRightNow,
    calmScriptToSay,
  };
}

export function evaluateLocally(selectedCardIds, callerText) {
  const cards = new Set(normalizeSelectedCardIds(selectedCardIds));
  const text = (typeof callerText === 'string' ? callerText : '').toLowerCase();

  const hasArrest =
    cards.has('arrest') ||
    containsAny(text, ['arrest', 'digital arrest', 'warrant', 'jail', 'crime', 'legal trouble', 'court']);
  const hasAuthority =
    cards.has('authority') ||
    containsAny(text, ['cbi', 'police', 'customs', 'parcel', 'fedex', 'dhl', 'ed', 'rbi', 'income tax', 'kyc', 'bank', 'blocked']);
  const hasStayOnCall =
    cards.has('stay_on_call') ||
    containsAny(text, ['stay on the call', 'do not hang up', "don't hang up", 'video call', 'skype', 'whatsapp video']);
  const hasSecrecy =
    cards.has('secrecy') ||
    containsAny(text, ["don't tell anyone", 'do not tell', 'keep secret', 'tell no one', 'not to tell']);
  const hasMoneyOrOtp =
    cards.has('money_otp') ||
    containsAny(text, ['otp', 'pin', 'cvv', 'transfer', 'fee', 'upi', 'pay', 'money', 'card', 'account']);
  const hasScreenShare =
    cards.has('screen_share') ||
    containsAny(text, ['anydesk', 'teamviewer', 'screen', 'install', 'download app', 'remote', 'quicksupport', 'apk']);
  const hasFamilyEmergency =
    cards.has('family_urgent') ||
    (containsAny(text, ['son', 'daughter', 'relative', 'family', 'accident', 'hospital', 'emergency', 'urgent']) &&
      containsAny(text, ['number', 'money', 'transfer', 'upi', 'send', 'urgent']));
  const hasUrgency =
    hasStayOnCall ||
    hasFamilyEmergency ||
    containsAny(text, ['urgent', 'urgently', 'right now', 'immediately', 'blocked', 'within minutes', 'within hours']);

  const tactics = [];
  if (hasAuthority || hasArrest) tactics.push('Fake authority');
  if (hasArrest) tactics.push('Fake arrest threat');
  if (hasUrgency) tactics.push('Artificial urgency');
  if (hasSecrecy || hasStayOnCall) tactics.push('Secrecy and isolation');
  if (hasMoneyOrOtp) tactics.push('Money or OTP trap');
  if (hasScreenShare) tactics.push('Screen-sharing app trap');
  if (hasFamilyEmergency) tactics.push('Fake family emergency');

  const strongSignalCount =
    Number(hasArrest) +
    Number(hasAuthority) +
    Number(hasStayOnCall) +
    Number(hasSecrecy) +
    Number(hasMoneyOrOtp) +
    Number(hasScreenShare) +
    Number(hasFamilyEmergency);

  const isDigitalArrestCombo = hasArrest && (hasAuthority || hasStayOnCall || hasSecrecy);
  const isScreenShareTrap = hasScreenShare;
  const isOtpOrTransferTrap =
    hasMoneyOrOtp && (hasAuthority || hasUrgency || hasSecrecy || hasFamilyEmergency);
  const isCustomsOrKycScam =
    containsAny(text, ['customs', 'parcel', 'kyc', 'blocked']) &&
    (hasMoneyOrOtp || hasUrgency || hasArrest);

  if (
    isDigitalArrestCombo ||
    isScreenShareTrap ||
    isOtpOrTransferTrap ||
    isCustomsOrKycScam ||
    strongSignalCount >= 3
  ) {
    let whyItIsDangerous =
      'No police, CBI, customs, RBI or court ever arrests anyone or takes money on a call. Scammers use fear and urgency to rush you.';
    const steps = [
      'Hang up the phone or video call right now.',
      'Send no money, OTP, PIN or card details.',
    ];
    let calmScriptToSay =
      'I am hanging up now and will check this directly through an official number.';

    if (hasScreenShare) {
      whyItIsDangerous =
        'Apps like AnyDesk and TeamViewer let strangers control your phone and steal your money. Never install any app a caller asks for.';
      steps.push('Uninstall any screen-sharing app they asked you to download.');
    } else if (hasFamilyEmergency) {
      whyItIsDangerous =
        'Scammers can copy a loved one’s voice and use panic to make you pay fast. Telling you not to call them proves it is a trap.';
      steps[1] = 'Call your family member directly on their saved phone number.';
      calmScriptToSay =
        'I am ending this call now and calling my family member on their saved number.';
    } else {
      steps.push('Tell a trusted family member or friend what happened.');
    }

    steps.push('Report the scam number on sancharsaathi.gov.in/sfc.');
    steps.push('Call 1930 or visit cybercrime.gov.in if you shared anything.');

    return sanitizeCheckResult({
      riskLevel: 'HIGH_RISK',
      plainVerdict: 'High risk scam pattern. Hang up now.',
      hookTacticsDetected: tactics,
      whyItIsDangerous,
      doRightNow: steps,
      calmScriptToSay,
    });
  }

  if (strongSignalCount >= 1 || hasUrgency || containsAny(text, ['job', 'fee', 'blocked', 'kyc', 'parcel'])) {
    return sanitizeCheckResult({
      riskLevel: 'SUSPICIOUS',
      plainVerdict: 'Suspicious pressure tactics. Slow down and check.',
      hookTacticsDetected: tactics.length > 0 ? tactics : ['Unverified urgent request'],
      whyItIsDangerous:
        'Scammers create sudden panic so you act before checking. Banks and government offices do not force instant action or secrecy over calls.',
      doRightNow: [
        'End the call or stop replying to the message.',
        'Keep your OTP, PIN, passwords and money completely private.',
        'Check directly by calling your saved official bank or family number.',
        'Report suspicious numbers on sancharsaathi.gov.in/sfc.',
      ],
      calmScriptToSay:
        'I need time to check this independently, so I am ending this call now.',
    });
  }

  return sanitizeCheckResult({
    riskLevel: 'UNCLEAR',
    plainVerdict: 'Not clear yet. Verify before you act.',
    hookTacticsDetected: ['Not enough details shared yet'],
    whyItIsDangerous:
      'There is not enough detail to tell what the caller wants. Do not trust unknown numbers until you verify through a saved contact.',
    doRightNow: [
      'Pause and do not share personal or bank details.',
      'Verify by calling a trusted saved contact or official helpline.',
      'Ask a family member to check the message with you.',
      'Report any suspicious number on sancharsaathi.gov.in/sfc.',
    ],
    calmScriptToSay:
      'I do not handle requests like this over unknown calls, goodbye.',
  });
}
