export interface TapCardOption {
  id:
    | 'arrest'
    | 'authority'
    | 'stay_on_call'
    | 'secrecy'
    | 'money_otp'
    | 'screen_share'
    | 'family_urgent';
  label: string;
}

export interface SampleScenario {
  id: string;
  buttonLabel: string;
  selectedCardIds: TapCardOption['id'][];
  text: string;
  expectedRiskLevel: 'HIGH_RISK' | 'SUSPICIOUS' | 'UNCLEAR';
}

export interface TrickCard {
  id: string;
  title: string;
  whatTheySay: string;
  whatToDo: string;
}

export declare const TAP_CARD_OPTIONS: TapCardOption[];
export declare const SAMPLE_SCENARIOS: SampleScenario[];
export declare const EMERGENCY_STEPS: string[];
export declare const LEARN_TRICKS_CARDS: TrickCard[];
export declare const TRUSTED_CONTACTS: {
  readonly helplineNumber: '1930';
  readonly cybercrimeUrl: 'https://cybercrime.gov.in';
  readonly chakshuUrl: 'https://sancharsaathi.gov.in/sfc';
  readonly emergencyPolice: '112';
};
