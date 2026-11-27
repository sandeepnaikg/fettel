#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODELS = ['gemini-3.1-flash-image-preview'];

const IMAGE_SPECS = [
  {
    slug: 'sage-mode-logo-mark',
    aspectRatio: '1:1',
    prompt:
      'Create a premium mobile app logo mark for "Sage Mode", a calm productivity app. Minimal modern symbol, soft aqua and mint palette, subtle glossy depth, centered on a transparent or seamless pale background, no text, no device frame, high-end iOS startup feel.',
  },
  {
    slug: 'sage-mode-logo-wordmark',
    aspectRatio: '4:3',
    prompt:
      'Create a premium wordmark lockup for "Sage Mode", a calm productivity and reflection app. Elegant contemporary typography with a refined icon accent, aqua and mint palette, clean white or transparent backdrop, no mockup, no extra objects.',
  },
  {
    slug: 'onboarding-calm-space',
    aspectRatio: '4:3',
    prompt:
      'Generate a dreamy mobile onboarding illustration for a calm productivity app called Sage Mode. Inspired by soft premium wellness app design: floating translucent cards, pale aqua sky, mint glow, clean white surfaces, gentle depth, subtle shadows, minimal editorial composition, no phone frame, no text, no branding, centered vertical artwork for a mobile screen.',
  },
  {
    slug: 'onboarding-focus-cards',
    aspectRatio: '4:3',
    prompt:
      'Generate a vertical mobile onboarding illustration for Sage Mode showing stacked calm productivity cards, habit checklists, focus chips, and rounded glassy shapes in a soft aqua, mint, and white palette. Premium app-store quality, airy composition, no phone frame, no text, no branding.',
  },
  {
    slug: 'onboarding-reflection-cloud',
    aspectRatio: '4:3',
    prompt:
      'Generate a vertical onboarding illustration for Sage Mode featuring a cute abstract cloud-like companion and emotion feedback UI elements, blended in a soft mint and sky blue aesthetic. Minimal friendly product illustration, premium mobile app feel, no text, no logo, no phone frame.',
  },
  {
    slug: 'abstract-hero-orbs',
    aspectRatio: '4:3',
    prompt:
      'Generate an abstract vertical background for a calm productivity mobile app using layered aqua and mint gradients, soft floating orbs, frosted-glass cards, and white ambient space. Subtle, elegant, and suitable behind onboarding UI, no text, no branding.',
  },
];

const cwd = process.cwd();
const outDir = path.join(cwd, 'assets', 'generated');
const manifestPath = path.join(outDir, 'manifest.json');

function loadEnvFile() {
  const envPath = path.join(cwd, '.env');
  if (!fs.existsSync(envPath)) {
    return;
  }

  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');
    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

function parseArgs(argv) {
  const options = {
    apiKey: process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || '',
    models: process.env.GEMINI_IMAGE_MODELS
      ? process.env.GEMINI_IMAGE_MODELS
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : DEFAULT_MODELS,
    force: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--api-key') {
      options.apiKey = argv[i + 1] || '';
      i += 1;
    } else if (arg === '--model') {
      options.models = [argv[i + 1]].filter(Boolean);
      i += 1;
    } else if (arg === '--models') {
      options.models = (argv[i + 1] || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      i += 1;
    } else if (arg === '--force') {
      options.force = true;
    }
  }

  return options;
}

function getExistingFile(slug) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const filePath = path.join(outDir, `${slug}.${ext}`);
    if (fs.existsSync(filePath)) {
      return filePath;
    }
  }

  return null;
}

async function generateWithModel(ai, spec, model) {
  const response = await ai.models.generateContent({
    model,
    contents: spec.prompt,
    config: {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio: spec.aspectRatio,
        imageSize: '1K',
      },
    },
  });

  const parts =
    response.candidates?.flatMap((candidate) => candidate.content?.parts || []) || [];
  const imagePart = parts.find((part) => part.inlineData?.data);

  if (!imagePart) {
    throw new Error('No inline image data returned');
  }

  const mimeType = imagePart.inlineData.mimeType || 'image/png';
  const ext = mimeType.includes('png')
    ? 'png'
    : mimeType.includes('webp')
      ? 'webp'
      : 'jpg';
  const filePath = path.join(outDir, `${spec.slug}.${ext}`);
  fs.writeFileSync(filePath, Buffer.from(imagePart.inlineData.data, 'base64'));

  const textPart = parts.find((part) => typeof part.text === 'string');
  return {
    filePath,
    mimeType,
    text: textPart?.text || '',
  };
}

async function generateImage(ai, spec, options) {
  const existingFile = getExistingFile(spec.slug);
  if (existingFile && !options.force) {
    return {
      status: 'skipped',
      slug: spec.slug,
      filePath: existingFile,
      model: 'existing',
    };
  }

  let lastError = null;
  for (const model of options.models) {
    try {
      const result = await generateWithModel(ai, spec, model);
      return {
        status: 'generated',
        slug: spec.slug,
        filePath: result.filePath,
        model,
        note: result.text,
      };
    } catch (error) {
      lastError = error;
      console.warn(`[warn] ${spec.slug} failed with ${model}: ${error.message}`);
    }
  }

  throw new Error(
    `Unable to generate ${spec.slug}. Last error: ${lastError?.message || 'unknown'}`
  );
}

async function main() {
  loadEnvFile();
  const options = parseArgs(process.argv.slice(2));

  if (!options.apiKey) {
    console.error('Missing Google AI API key. Use --api-key or set GOOGLE_AI_API_KEY.');
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const ai = new GoogleGenAI({ apiKey: options.apiKey });

  const manifest = {
    brand: 'Sage Mode',
    generatedAt: new Date().toISOString(),
    modelsTried: options.models,
    items: [],
  };

  for (const spec of IMAGE_SPECS) {
    console.log(`\n[image] ${spec.slug}`);
    const result = await generateImage(ai, spec, options);
    manifest.items.push({
      ...result,
      aspectRatio: spec.aspectRatio,
    });
    console.log(
      `[ok] ${result.status} -> ${path.relative(cwd, result.filePath)} (${result.model})`
    );
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`\nManifest written to ${path.relative(cwd, manifestPath)}`);
}

main().catch((error) => {
  console.error(`\n[error] ${error.message}`);
  process.exit(1);
});


