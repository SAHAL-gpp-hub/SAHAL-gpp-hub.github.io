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
  verifiedOn: isoDateString.optional(),
  timeSensitive: z.boolean().default(false),
  asOfDate: isoDateString.optional(),
});

const imageSchema = z.object({
  src: z.string().min(1),
  alt: z.string(),
  category: z.enum(['diagram', 'screenshot', 'sms-screenshot', 'poster']).default('diagram'),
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
    title: z.string().min(1),
    published: z.boolean().default(false),
    statusChip: z.object({
      label: z.enum(['LIVE DEMO', 'PROTOTYPE', 'SPEC-FIRST', 'IN DEVELOPMENT', 'EXAMPLE']),
      confirmedBy: z.string().optional(),
      confirmedOn: isoDateString.optional(),
    }),
    demo: z.object({
      kind: z.enum(['simulated', 'recorded', 'none']).default('simulated'),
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
    claims: z.array(claimSchema).default([]),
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
