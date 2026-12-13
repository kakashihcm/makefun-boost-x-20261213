// Cedar Relay — Boost X round six, pre-approved Saturday night.
// Reads POSTS.json, sanity-checks the four quote-post addresses, and
// copies them into the output folder. Plain Node, no dependencies.
//
// Try it locally:
//   MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const maxPosts = 4;

function bail(message: string): never {
  console.error(`cedar relay: ${message}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(join(sourceDir, 'POSTS.json'), 'utf8'));
} catch {
  bail('POSTS.json could not be read as JSON');
}

const list =
  parsed !== null && typeof parsed === 'object' && 'posts' in parsed
    ? (parsed as { posts: unknown }).posts
    : bail('POSTS.json needs a "posts" list');

if (!Array.isArray(list) || list.length === 0 || list.length > maxPosts) {
  bail('expected between one and four post addresses');
}

const statusPattern = /^https:\/\/(?:x|twitter)\.com\/(\w+)\/status\/(\d+)$/;
const ids = new Set<string>();
const authors = new Set<string>();
const kept: string[] = [];

for (const item of list) {
  if (typeof item !== 'string') bail('every post entry must be text');
  const address = item.trim();
  const found = statusPattern.exec(address);
  if (!found) bail(`not a post address: ${address}`);
  if (ids.has(found[2])) bail(`post ${found[2]} appears twice`);
  ids.add(found[2]);
  authors.add(found[1].toLowerCase());
  kept.push(address);
}

if (authors.size !== 1) bail('all four posts must share one author');

mkdirSync(targetDir, { recursive: true });
writeFileSync(
  join(targetDir, 'POSTS.json'),
  `${JSON.stringify({ posts: kept }, null, 2)}\n`,
);
console.log(`cedar relay: ${kept.length} posts by @${[...authors][0]} ready`);
