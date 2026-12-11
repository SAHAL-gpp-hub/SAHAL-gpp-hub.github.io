import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PROVENANCE_STATES,
  SIMULATED_FORBIDDEN_PHRASES,
  SIMULATED_SESSION,
  evaluateThresholds,
  resolveProvenanceState,
} from '../src/three/living-plant/provenance.ts';

describe('Living Plant provenance & thresholds (Phase 5)', () => {
  it('defines all 4 provenance states with distinct glyphs', () => {
    const states = Object.values(PROVENANCE_STATES);
    assert.equal(states.length, 4);
    const glyphs = new Set(states.map((s) => s.glyph));
    assert.equal(glyphs.size, 4);
  });

  it('refuses RECORDED and LIVE unless session kind is hardware', () => {
    assert.equal(resolveProvenanceState('RECORDED', 'synthetic'), 'SIMULATED');
    assert.equal(resolveProvenanceState('LIVE', 'synthetic'), 'SIMULATED');
    assert.equal(resolveProvenanceState('RECORDED', 'hardware'), 'RECORDED');
    assert.equal(resolveProvenanceState('LIVE', 'hardware'), 'LIVE');
  });

  it('evaluates soil warning (<45%) and tank critical (<=15%) thresholds accurately', () => {
    const ok = evaluateThresholds({
      stepLabel: 'T+0',
      soilMoisturePct: 45,
      tankLevelPct: 16,
      tempC: 28,
      humidityPct: 50,
      dryInHours: 3,
    });
    assert.equal(ok.soilWarningLed, false);
    assert.equal(ok.tankCriticalLed, false);
    assert.equal(ok.leafDesaturated, false);

    const warn = evaluateThresholds({
      stepLabel: 'T+1',
      soilMoisturePct: 44,
      tankLevelPct: 15,
      tempC: 29,
      humidityPct: 45,
      dryInHours: 1,
    });
    assert.equal(warn.soilWarningLed, true);
    assert.equal(warn.tankCriticalLed, true);
    assert.equal(warn.leafDesaturated, true);
    assert.ok(SIMULATED_SESSION.length >= 4);
  });

  it('forbids hardware-implying phrases in simulated banner and LivingPlantTwin.astro', () => {
    assert.equal(SIMULATED_FORBIDDEN_PHRASES.test(PROVENANCE_STATES.SIMULATED.banner), false);
    const twinSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/LivingPlantTwin.astro'),
      'utf8',
    );
    assert.equal(SIMULATED_FORBIDDEN_PHRASES.test(twinSource), false);
    assert.equal(/\bauto-watering\b/i.test(twinSource), false);
  });
});
