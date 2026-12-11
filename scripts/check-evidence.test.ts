import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateProjectRecord, type ProjectEvidenceRecord } from './check-evidence.ts';

function makeValidFixture(): ProjectEvidenceRecord {
  return {
    slug: 'example-project',
    title: 'Example Sensor Bridge',
    published: true,
    statusChip: {
      label: 'PROTOTYPE',
      confirmedBy: 'Sahal Mansiya',
      confirmedOn: '2026-12-10',
    },
    demo: { kind: 'simulated' },
    lastReviewed: '2026-12-10',
    linksVerifiedAt: '2026-12-11T06:00:00Z',
    contactVerifiedAt: '2026-12-11T06:00:00Z',
    claims: [
      {
        id: 'EX-1',
        text: '60 ms pulsed ADC1 sample cadence verified in firmware.',
        evidence: 'V',
        status: 'published',
        verifiedOn: '2026-12-10',
      },
    ],
    images: [
      {
        src: '/images/example.svg',
        alt: 'Annotated schematic diagram',
        category: 'diagram',
      },
    ],
    models3d: [{ src: '/models/rig.glb', licenseRef: 'CC0-1.0' }],
    timeSensitiveMetrics: [{ label: 'Stars', value: '0', asOfDate: '2026-12-10' }],
    links: [{ label: 'Work', url: '/work/', kind: 'internal' }],
  };
}

const FIXED_NOW = new Date('2026-12-11T12:00:00Z');

describe('Evidence gate rules (1-9)', () => {
  it('passes on a complete valid fixture', () => {
    const res = validateProjectRecord(makeValidFixture(), {
      now: FIXED_NOW,
      releaseDate: FIXED_NOW,
      enforceReleaseWindow: true,
    });
    assert.equal(res.errors.length, 0);
    assert.equal(res.warnings.length, 0);
  });

  it('Rule 1: fails when published claim has non-V evidence', () => {
    const f = makeValidFixture();
    f.claims![0]!.evidence = 'U';
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.ok(res.errors.some((e) => e.includes('[Rule 1]')));
  });

  it('Rule 1 (passing exception): allows U evidence if status is planned or documented', () => {
    const f = makeValidFixture();
    f.claims![0]!.evidence = 'U';
    f.claims![0]!.status = 'planned';
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.equal(res.errors.length, 0);
  });

  it('Rule 2: fails on missing image alt and un-anonymised SMS screenshot, passes anonymised SMS', () => {
    const f = makeValidFixture();
    f.images = [
      { src: '/images/no-alt.png', alt: '   ', category: 'diagram' },
      { src: '/images/sms.png', alt: 'SMS view', category: 'sms-screenshot', anonymised: false },
    ];
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.equal(res.errors.filter((e) => e.includes('[Rule 2]')).length, 2);

    const ok = makeValidFixture();
    ok.images = [{ src: '/images/sms-ok.png', alt: 'Anonymised SMS', category: 'sms-screenshot', anonymised: true }];
    assert.equal(validateProjectRecord(ok, { now: FIXED_NOW }).errors.length, 0);
  });

  it('Rule 3: fails when 3D model omits licenseRef', () => {
    const f = makeValidFixture();
    f.models3d = [{ src: '/models/no-licence.glb' }];
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.ok(res.errors.some((e) => e.includes('[Rule 3]')));
  });

  it('Rule 4: fails recorded demo without hardware provenance + SHA-256, passes with valid hardware provenance', () => {
    const bad = makeValidFixture();
    bad.demo.kind = 'recorded';
    const badRes = validateProjectRecord(bad, { now: FIXED_NOW });
    assert.ok(badRes.errors.some((e) => e.includes('[Rule 4]')));

    const good = makeValidFixture();
    good.demo.kind = 'recorded';
    good.sessionProvenance = {
      kind: 'hardware',
      verifier: 'Sahal Mansiya',
      date: '2026-12-10',
      sha256: 'a'.repeat(64),
    };
    const goodRes = validateProjectRecord(good, { now: FIXED_NOW });
    assert.equal(goodRes.errors.length, 0);
  });

  it('Rule 5: fails when statusChip omits confirmedBy or confirmedOn', () => {
    const f = makeValidFixture();
    f.statusChip = { label: 'PROTOTYPE' };
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.ok(res.errors.some((e) => e.includes('[Rule 5]')));
  });

  it('Rule 6: fails when time-sensitive metric or claim omits asOfDate', () => {
    const f = makeValidFixture();
    f.timeSensitiveMetrics = [{ label: 'Latest downloads', value: '12' }];
    f.claims![0]!.timeSensitive = true;
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.equal(res.errors.filter((e) => e.includes('[Rule 6]')).length, 2);
  });

  it('Rule 7: fails on placeholder # link or non-HTTPS external link, passes https:// external link', () => {
    const f = makeValidFixture();
    f.links = [
      { label: 'Broken', url: '#', kind: 'internal' },
      { label: 'Insecure', url: 'http://example.com', kind: 'external' },
    ];
    const res = validateProjectRecord(f, { now: FIXED_NOW });
    assert.equal(res.errors.filter((e) => e.includes('[Rule 7]')).length, 2);

    const ok = makeValidFixture();
    ok.links = [{ label: 'Repo', url: 'https://example.com/repo', kind: 'external' }];
    assert.equal(validateProjectRecord(ok, { now: FIXED_NOW }).errors.length, 0);
  });

  it('Rule 8: blocks stale verification (>7d / >24h) on release, warns only (>180d) on periodic review', () => {
    const staleRelease = makeValidFixture();
    staleRelease.claims![0]!.verifiedOn = '2026-11-01';
    staleRelease.linksVerifiedAt = '2026-12-09T00:00:00Z';
    const releaseRes = validateProjectRecord(staleRelease, {
      now: FIXED_NOW,
      releaseDate: FIXED_NOW,
      enforceReleaseWindow: true,
    });
    assert.ok(releaseRes.errors.filter((e) => e.includes('[Rule 8]')).length >= 2);

    const periodic = makeValidFixture();
    periodic.lastReviewed = '2026-01-01';
    const periodicRes = validateProjectRecord(periodic, { now: FIXED_NOW });
    assert.equal(periodicRes.errors.length, 0);
    assert.equal(periodicRes.warnings.length, 1);
  });

  it('Rule 9: fails on forbidden terms (AI disclosure, clichés, retired claims) without false-positiving FastAPI', () => {
    const ok = makeValidFixture();
    ok.claims![0]!.text = 'FastAPI backend verifies UTR idempotency.';
    assert.equal(validateProjectRecord(ok, { now: FIXED_NOW }).errors.length, 0);

    const bad = makeValidFixture();
    bad.claims![0]!.text = 'Built with Claude as a passionate cutting-edge auto-watering app.';
    const res = validateProjectRecord(bad, { now: FIXED_NOW });
    assert.ok(res.errors.filter((e) => e.includes('[Rule 9]')).length >= 3);
  });
});
