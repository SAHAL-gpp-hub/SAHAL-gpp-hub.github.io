export type ProvenanceState = 'LIVE' | 'RECORDED' | 'SIMULATED' | 'UNAVAILABLE';

export interface ProvenanceBadge {
  readonly state: ProvenanceState;
  readonly label: string;
  readonly banner: string;
  readonly borderStyle: 'solid' | 'dashed' | 'dotted';
  readonly glyph: string;
}

export const PROVENANCE_STATES: Record<ProvenanceState, ProvenanceBadge> = {
  LIVE: {
    state: 'LIVE',
    label: 'LIVE',
    banner: 'LIVE: device connected and telemetry packet fresh (<= 10 s).',
    borderStyle: 'solid',
    glyph: '●',
  },
  RECORDED: {
    state: 'RECORDED',
    label: 'RECORDED',
    banner: 'RECORDED: verified hardware session playback with SHA-256 provenance.',
    borderStyle: 'solid',
    glyph: '■',
  },
  SIMULATED: {
    state: 'SIMULATED',
    label: 'SIMULATED',
    banner: 'SIMULATED: not real hardware data — synthetic schedule modeling firmware thresholds.',
    borderStyle: 'dashed',
    glyph: '◆',
  },
  UNAVAILABLE: {
    state: 'UNAVAILABLE',
    label: 'UNAVAILABLE',
    banner: 'UNAVAILABLE: no telemetry packet received for > 10 s.',
    borderStyle: 'dotted',
    glyph: '⊘',
  },
};

export interface SimulatedReading {
  readonly stepLabel: string;
  readonly soilMoisturePct: number;
  readonly tankLevelPct: number;
  readonly tempC: number;
  readonly humidityPct: number;
  readonly dryInHours: number | null;
}

export interface ThresholdEvaluation {
  readonly soilWarningLed: boolean;
  readonly tankCriticalLed: boolean;
  readonly leafDesaturated: boolean;
}

export const SIMULATED_SESSION: readonly SimulatedReading[] = [
  { stepLabel: 'T+00:00', soilMoisturePct: 62, tankLevelPct: 58, tempC: 27, humidityPct: 54, dryInHours: 5.4 },
  { stepLabel: 'T+01:00', soilMoisturePct: 56, tankLevelPct: 50, tempC: 28, humidityPct: 52, dryInHours: 4.3 },
  { stepLabel: 'T+02:00', soilMoisturePct: 49, tankLevelPct: 40, tempC: 29, humidityPct: 49, dryInHours: 3.1 },
  { stepLabel: 'T+03:00', soilMoisturePct: 43, tankLevelPct: 28, tempC: 30, humidityPct: 46, dryInHours: 1.9 },
  { stepLabel: 'T+04:00', soilMoisturePct: 38, tankLevelPct: 15, tempC: 31, humidityPct: 43, dryInHours: 0.8 },
  { stepLabel: 'T+05:00', soilMoisturePct: 32, tankLevelPct: 11, tempC: 31, humidityPct: 41, dryInHours: 0.2 },
];

export function evaluateThresholds(reading: SimulatedReading): ThresholdEvaluation {
  const soilWarningLed = reading.soilMoisturePct < 45;
  const tankCriticalLed = reading.tankLevelPct <= 15;
  return {
    soilWarningLed,
    tankCriticalLed,
    leafDesaturated: soilWarningLed,
  };
}

export const SIMULATED_FORBIDDEN_PHRASES = /\b(real reading|your plant|from the rig)\b/i;

export function resolveProvenanceState(
  requested: ProvenanceState,
  sessionKind: 'hardware' | 'synthetic',
): ProvenanceState {
  if ((requested === 'RECORDED' || requested === 'LIVE') && sessionKind !== 'hardware') {
    return 'SIMULATED';
  }
  return requested;
}
