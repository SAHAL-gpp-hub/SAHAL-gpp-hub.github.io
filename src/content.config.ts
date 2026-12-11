import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const isoDateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date');
const isoDateTimeString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?Z?)?$/, 'Expected ISO date or timestamp');

const claimSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  evidence: z.enum(['V', 'U', 'X']),
  status: z.enum(['published', 'planned', 'documented']),
  sourceRef: z.string().min(1).optional(),
  verifiedOn: isoDateString.optional(),
  timeSensitive: z.boolean().default(false),
  asOfDate: isoDateString.optional(),
});

const imageSchema = z.object({
  src: z.string().min(1),
  alt: z.string(),
  category: z.enum(['diagram', 'screenshot', 'sms-screenshot', 'poster']).default('diagram'),
  theme: z.enum(['light', 'dark', 'both']).optional(),
  anonymised: z.boolean().optional(),
});

const model3dSchema = z.object({
  src: z.string().min(1),
  licenseRef: z.string().optional(),
});

const linkSchema = z.object({
  label: z.string().min(1),
  url: z.string().min(1),
  kind: z.enum(['repo', 'demo', 'external', 'internal']),
  verifiedAt: isoDateTimeString.optional(),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/data/projects' }),
  schema: z.object({
    slug: z.string().min(1),
    order: z.number().int().min(1),
    title: z.string().min(1),
    metaTitle: z.string().min(1).optional(),
    tagline: z.string().min(1),
    overview: z.string().min(1),
    challenges: z.array(z.string().min(1)).default([]),
    tier: z.enum(['flagship', 'standard', 'compact']),
    stages: z.array(z.enum(['sensor', 'firmware', 'server', 'screen'])).min(1),
    inkVar: z.string().min(1),
    glyph: z.string().min(1),
    pattern: z.string().min(1),
    published: z.boolean().default(false),
    verifiedCommit: z.string().min(7).optional(),
    repoWithheldNote: z.string().optional(),
    statusChip: z.object({
      label: z.enum(['COMPLETE', 'LIVE DEMO', 'PROTOTYPE', 'SPEC-FIRST', 'IN DEVELOPMENT', 'EXAMPLE']),
      confirmedBy: z.string().optional(),
      confirmedOn: isoDateString.optional(),
    }),
    demo: z.object({
      kind: z.enum(['simulated', 'recorded', 'none']).default('simulated'),
      note: z.string().optional(),
    }),
    sessionProvenance: z
      .object({
        kind: z.enum(['hardware', 'synthetic']),
        verifier: z.string().optional(),
        date: isoDateString.optional(),
        sha256: z.string().optional(),
      })
      .optional(),
    lastReviewed: isoDateString,
    linksVerifiedAt: isoDateTimeString.optional(),
    contactVerifiedAt: isoDateTimeString.optional(),
    claims: z.array(claimSchema).min(1),
    limitations: z.array(z.string().min(1)).min(1),
    stack: z.array(z.string().min(1)).default([]),
    images: z.array(imageSchema).default([]),
    models3d: z.array(model3dSchema).default([]),
    timeSensitiveMetrics: z
      .array(
        z.object({
          label: z.string().min(1),
          value: z.string().min(1),
          asOfDate: isoDateString.optional(),
        }),
      )
      .default([]),
    links: z.array(linkSchema).default([]),
  }),
});

export const collections = { projects };
