import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { eq, or, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { questions } from '../db/schema';

const MAX_BYTES = 6 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };

type Fetcher = (url: string) => Promise<{ ok: boolean; type: string; body: Buffer } | null>;

const fetchPicture: Fetcher = async (url) => {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; JawabBadel/1.0)' }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!res) return null;
  return { ok: res.ok, type: res.headers.get('content-type')?.split(';')[0] ?? '', body: Buffer.from(await res.arrayBuffer()) };
};

/**
 * Question pictures that still point at another site (the old bank's «اكتشف الزوم» lives on imgur) vanish whenever
 * that site refuses our server, is slow, or deletes the file. This keeps our own copy in the uploads volume and points
 * the question at it, so the picture no longer depends on the other site. The image proxy's cache (`/api/img`, the
 * same uploads volume) is used first: a picture shown once before needs no new download.
 * Returns how many links were copied and how many still point outside (tried again later).
 */
export async function keepOutsidePictures(dir: string, publicUrl: string, fetcher: Fetcher = fetchPicture) {
  const rows = await db
    .select({ imageUrl: questions.imageUrl, revealUrl: questions.revealUrl })
    .from(questions)
    .where(or(sql`${questions.imageUrl} ~ '^https?://'`, sql`${questions.revealUrl} ~ '^https?://'`));
  const links = new Set(rows.flatMap((r) => [r.imageUrl, r.revealUrl]).filter((u): u is string => Boolean(u && /^https?:\/\//.test(u))));
  const out = path.join(dir, 'outside');
  await mkdir(out, { recursive: true });
  let copied = 0;
  let left = 0;
  for (const link of links) {
    let href: string;
    try {
      href = new URL(link).href;
    } catch {
      left++;
      continue;
    }
    const key = createHash('sha1').update(href).digest('hex');
    const cached = path.join(dir, 'cache', key);
    let picture: { type: string; body: Buffer } | null = await Promise.all([readFile(cached), readFile(`${cached}.type`, 'utf8')])
      .then(([body, type]) => ({ body, type: type.trim() }))
      .catch(() => null);
    if (!picture || !EXT[picture.type]) {
      const got = href.startsWith('https://') ? await fetcher(href).catch(() => null) : null;
      picture = got?.ok && EXT[got.type] && got.body.length > 0 && got.body.length <= MAX_BYTES ? got : null;
    }
    if (!picture) {
      left++;
      continue;
    }
    const name = `${key}.${EXT[picture.type]}`;
    await writeFile(path.join(out, name), picture.body);
    const local = `${publicUrl}/outside/${name}`;
    await db.update(questions).set({ imageUrl: local }).where(eq(questions.imageUrl, link));
    await db.update(questions).set({ revealUrl: local }).where(eq(questions.revealUrl, link));
    copied++;
  }
  return { copied, left };
}
