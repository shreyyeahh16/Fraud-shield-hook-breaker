export const TAP_CARD_OPTIONS = [
  {
    id: 'arrest',
    label: 'Says I will be arrested or in legal trouble',
  },
  {
    id: 'authority',
    label: 'Says they are police, CBI, customs, a bank or a government office',
  },
  {
    id: 'stay_on_call',
    label: 'Wants me to stay on the call or video',
  },
  {
    id: 'secrecy',
    label: "Says don't tell anyone",
  },
  {
    id: 'money_otp',
    label: 'Wants money, OTP, PIN or card details',
  },
  {
    id: 'screen_share',
    label: 'Wants me to install an app or share my screen',
  },
  {
    id: 'family_urgent',
    label: 'Sounds like a family member asking for urgent money',
  },
];

export const SAMPLE_SCENARIOS = [
  {
    id: 'cbi_digital_arrest',
    buttonLabel: 'Fake CBI digital arrest call',
    selectedCardIds: ['arrest', 'authority', 'stay_on_call', 'secrecy', 'money_otp'],
    text: 'They called on video saying they are CBI officers. They said my Aadhaar is linked to a crime and I am under digital arrest. They told me not to hang up or tell my family, and asked me to transfer money to verify my account.',
    expectedRiskLevel: 'HIGH_RISK',
  },
  {
    id: 'parcel_customs_threat',
    buttonLabel: 'Urgent parcel or customs threat',
    selectedCardIds: ['arrest', 'authority', 'money_otp'],
    text: 'A recorded call said a parcel in my name has illegal items and customs blocked it. They transferred me to a police officer who says it is urgent and I must pay a fee right now.',
    expectedRiskLevel: 'HIGH_RISK',
  },
  {
    id: 'cloned_family_emergency',
    buttonLabel: 'Cloned family emergency request',
    selectedCardIds: ['secrecy', 'money_otp', 'family_urgent'],
    text: "Someone sounding like my son called from an unknown number crying. He said he had an accident and needs urgent money transfer right now, and told me don't tell anyone.",
    expectedRiskLevel: 'HIGH_RISK',
  },
];

export const EMERGENCY_STEPS = [
  "Call your bank's helpline and ask them to block the account or card.",
  'Call 1930 now.',
  'Report on cybercrime.gov.in and keep the acknowledgement number.',
  'Change your UPI PIN and banking passwords.',
  'Save screenshots, numbers and payment details.',
];

export const LEARN_TRICKS_CARDS = [
  {
    id: 'digital_arrest',
    title: 'Digital arrest myth',
    whatTheySay:
      '"You are under digital arrest. Stay on video and do not tell anyone, or police will come for you."',
    whatToDo:
      'Hang up right away. No police, CBI, ED, RBI, customs or court arrests anyone or takes money over a phone or video call.',
  },
  {
    id: 'fake_bank_kyc',
    title: 'Fake bank or KYC urgency',
    whatTheySay:
      '"Your bank account or SIM is blocked today. Share your OTP, PIN or install AnyDesk to fix your KYC now."',
    whatToDo:
      'Never share an OTP, PIN or CVV, and never install AnyDesk or TeamViewer. Call your bank using the official number on your card.',
  },
  {
    id: 'parcel_customs',
    title: 'Parcel or customs threat',
    whatTheySay:
      '"A parcel in your name has illegal goods. Pay a clearance fee right now to stop legal action."',
    whatToDo:
      'End the call. Real customs offices and delivery companies never demand immediate payment on a call to avoid arrest.',
  },
  {
    id: 'cloned_relative',
    title: 'Cloned relative voice',
    whatTheySay:
      '"I am in trouble and calling from a new number. Send money right away and do not tell anyone at home."',
    whatToDo:
      'Hang up without paying. Call your family member back on their saved number and check with your family safe word.',
  },
  {
    id: 'fake_job_investment',
    title: 'Fake job or investment offer',
    whatTheySay:
      '"Pay a small registration fee or deposit now to unlock a guaranteed job or fast daily returns."',
    whatToDo:
      'Never pay a fee to get a job or unlock returns. Real employers and genuine investments never ask for upfront transfers.',
  },
];

export const TRUSTED_CONTACTS = {
  helplineNumber: '1930',
  cybercrimeUrl: 'https://cybercrime.gov.in',
  chakshuUrl: 'https://sancharsaathi.gov.in/sfc',
  emergencyPolice: '112',
};
