export interface PlannedWorkStub {
  readonly slug: string;
  readonly name: string;
  readonly inkVar: string;
  readonly summary: string;
}

export const PLANNED_WORK_STUBS: readonly PlannedWorkStub[] = [
  {
    slug: 'living-plant',
    name: 'Living Plant',
    inkVar: '--ink-plant',
    summary: 'ESP32 telemetry and interactive digital twin — scheduled for Phase 4.',
  },
  {
    slug: 'bindpoint',
    name: 'BindPoint',
    inkVar: '--ink-bind',
    summary: 'Print management case study — scheduled for Phase 5.',
  },
  {
    slug: 'iqra-sms',
    name: 'Iqra SMS',
    inkVar: '--ink-iqra',
    summary: 'Multi-role school platform case study — scheduled for Phase 5.',
  },
  {
    slug: 'simoffice',
    name: 'SimOffice',
    inkVar: '--ink-sim',
    summary: 'Specification-first architecture explorer — scheduled for Phase 6.',
  },
  {
    slug: 'halfblockcrawl',
    name: 'HalfBlockCrawl',
    inkVar: '--ink-crawl',
    summary: 'Minecraft Fabric pose mod case study — scheduled for Phase 6.',
  },
  {
    slug: 'threatwatch',
    name: 'ThreatWatch',
    inkVar: '--ink-threat',
    summary: 'Anomaly detection prototype case study — scheduled for Phase 6.',
  },
  {
    slug: 'gait-wearable',
    name: 'Gait Wearable',
    inkVar: '--ink-gait',
    summary: 'Hardware & firmware specification summary — scheduled for Phase 6.',
  },
  {
    slug: 'expense-tracker',
    name: 'Expense Tracker',
    inkVar: '--ink-expense',
    summary: 'Native Android Room ledger case study — scheduled for Phase 6.',
  },
] as const;
