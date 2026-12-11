export interface DecisionEntry {
  readonly id: string;
  readonly ledgerId: string;
  readonly projectName: string;
  readonly projectSlug: string;
  readonly inkVar: string;
  readonly title: string;
  readonly problem: string;
  readonly choice: string;
  readonly alternativeRejected: string;
  readonly limit: string;
  readonly codeLabel: string;
  readonly codeUrl: string | null;
  readonly withheldReason?: string;
}

export const VERIFIED_DECISIONS: readonly DecisionEntry[] = [
  {
    id: 'LP-DEC-01',
    ledgerId: 'LP-001',
    projectName: 'Living Plant',
    projectSlug: 'living-plant',
    inkVar: '--ink-plant',
    title: '1. ADC1 + 60 ms GPIO 25 Pulsed Probe',
    problem:
      'Continuous DC excitation on a resistive soil probe accelerates electrolysis and ADC2 pins conflict with Wi-Fi.',
    choice:
      'Power the probe via GPIO 25 for 60 ms bursts every 2 s and sample on Wi-Fi-safe ADC1 (GPIO 34).',
    alternativeRejected:
      'Continuous 3.3 V rail supply or sampling on ADC2 channels alongside active Wi-Fi.',
    limit:
      'Monitor-only loop without moisture calibration curves for specific soil types or automatic watering.',
    codeLabel: 'living_plant_esp32.ino@5838175',
    codeUrl:
      'https://github.com/SAHAL-gpp-hub/living-plant/blob/5838175/firmware/living_plant_esp32/living_plant_esp32.ino#L35-L47',
  },
  {
    id: 'LP-DEC-02',
    ledgerId: 'LP-002',
    projectName: 'Living Plant',
    projectSlug: 'living-plant',
    inkVar: '--ink-plant',
    title: '2. Bounded OLS Dry-Time Window',
    problem:
      'Sensor noise spikes over short intervals produce unstable or misleading hours-to-dry estimates.',
    choice:
      'Compute ordinary least squares only when >= 10 readings span >= 10 min within the trailing 1 h window.',
    alternativeRejected:
      'Unbounded linear extrapolation from the last two readings or opaque black-box forecasting.',
    limit:
      'Unit-tested statically across 7 unrun node:test cases (0 CI); assumes linear short-term drying.',
    codeLabel: 'server/src/predict.js@5838175',
    codeUrl:
      'https://github.com/SAHAL-gpp-hub/living-plant/blob/5838175/server/src/predict.js#L22-L72',
  },
  {
    id: 'BP-DEC-01',
    ledgerId: 'BP-001',
    projectName: 'BindPoint',
    projectSlug: 'bindpoint',
    inkVar: '--ink-bind',
    title: '3. Backend-Only PDF Pricing & Unique UTR Gate',
    problem:
      'Client-calculated page totals can be tampered with, and manual UPI workflows lack automated gateway callbacks.',
    choice:
      'Inspect A4 geometry via PyMuPDF and compute pricing on FastAPI (pricing.py), then enforce a unique 12-digit UTR (payments.py).',
    alternativeRejected:
      'Trusting client-submitted page counts/totals or integrating paid payment gateways with transaction fees.',
    limit:
      'Requires manual UTR verification and free-tier Render backend sleeps when idle (>15 min spin-down unverified).',
    codeLabel: 'backend/app/core/pricing.py@fba97a9',
    codeUrl:
      'https://github.com/SAHAL-gpp-hub/BindPoint/blob/fba97a9/backend/app/core/pricing.py',
  },
  {
    id: 'IQ-DEC-01',
    ledgerId: 'IQ-001',
    projectName: 'Iqra SMS',
    projectSlug: 'iqra-sms',
    inkVar: '--ink-iqra',
    title: '4. Role-Scoped RBAC & Year-End Promotion Audit',
    problem:
      'Multi-role school workflows (attendance, marks, fees, year-end promotion) risk privilege escalation and partial state.',
    choice:
      'Isolate PostgreSQL 15 + SQLAlchemy queries per role with 368 static pytest functions covering RBAC, imports, and promotion.',
    alternativeRejected:
      'Frontend-only route hiding or client-side role checks.',
    limit:
      'Public demo is SSO-gated, HEAD 2ae116f CI fails 2 backend tests + lint, and auth.js uses sessionStorage.',
    codeLabel: 'Source withheld pending security remediation',
    codeUrl: null,
    withheldReason: 'Withheld pending security remediation and CI repair.',
  },
  {
    id: 'HC-DEC-01',
    ledgerId: 'HC-001',
    projectName: 'HalfBlockCrawl',
    projectSlug: 'halfblockcrawl',
    inkVar: '--ink-crawl',
    title: '5. Server-Enforced Overhead Clearance on Stand',
    problem:
      'Client-side crawl toggles can clip players into 1-block ceilings if standing bounds are applied locally without validation.',
    choice:
      'Use 100 ms debounced networking with 0.6 x 0.5 Mixin hitbox and require server canChangeIntoPose(STANDING) before uncrawling.',
    alternativeRejected:
      'Unvalidated client-authoritative bounding-box restoration on key release.',
    limit:
      'Compiled and CI-verified on JDK 25 (e32e1ab); in-game video footage and CC0 scratch review remain pending.',
    codeLabel: 'HalfBlockCrawl.java@e32e1ab',
    codeUrl:
      'https://github.com/SAHAL-gpp-hub/halfcrawlblock-mc-mod/blob/e32e1ab/src/main/java/net/hbcrawl/HalfBlockCrawl.java#L46-L86',
  },
] as const;
