import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db, sqlClient } from '../db/client';
import { categories, questions } from '../db/schema';
import { keepOutsidePictures } from './outside-pictures';

const DIR = path.resolve('./.test-uploads/outside-test');
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const sha = (u: string) => createHash('sha1').update(u).digest('hex');

async function question(imageUrl: string | null, revealUrl: string | null = null) {
  const [cat] = await db.insert(categories).values({ slug: `zoom-${Math.random().toString(36).slice(2, 8)}`, name: 'اكتشف الزوم', icon: 'k:cat-zoom' }).returning();
  const [q] = await db
    .insert(questions)
    .values({ categoryId: cat!.id, type: 'zoom', text: 'ما هذا الشيء؟', options: ['أ', 'ب', 'ج', 'د'], correctIndex: 0, points: 500, imageUrl, revealUrl })
    .returning();
  return q!.id;
}
const row = async (id: number) => (await sqlClient<{ image_url: string | null; reveal_url: string | null }[]>`select image_url, reveal_url from questions where id = ${id}`)[0]!;

beforeEach(async () => {
  await sqlClient`truncate questions, categories restart identity cascade`;
  await rm(DIR, { recursive: true, force: true });
  await mkdir(DIR, { recursive: true });
});
afterAll(async () => {
  await sqlClient`truncate questions, categories restart identity cascade`;
  await rm(DIR, { recursive: true, force: true });
});

describe('keepOutsidePictures', () => {
  it('copies an outside picture into the uploads volume and points the question at the copy', async () => {
    const url = 'https://i.imgur.com/abc.jpg';
    const id = await question(url, url);
    const seen: string[] = [];
    const res = await keepOutsidePictures(DIR, '/uploads', async (u) => (seen.push(u), { ok: true, type: 'image/jpeg', body: JPEG }));
    expect(res).toEqual({ copied: 1, left: 0 });
    expect(seen).toEqual([url]);
    const local = `/uploads/outside/${sha(url)}.jpg`;
    expect(await row(id)).toEqual({ image_url: local, reveal_url: local });
    expect(await readFile(path.join(DIR, 'outside', `${sha(url)}.jpg`))).toEqual(JPEG);
  });

  it('uses the image proxy cache first, so a picture shown before needs no download', async () => {
    const url = 'https://i.imgur.com/cached.png';
    const id = await question(url);
    await mkdir(path.join(DIR, 'cache'), { recursive: true });
    await writeFile(path.join(DIR, 'cache', sha(url)), JPEG);
    await writeFile(path.join(DIR, 'cache', `${sha(url)}.type`), 'image/png');
    const res = await keepOutsidePictures(DIR, '/uploads', async () => {
      throw new Error('should not download');
    });
    expect(res).toEqual({ copied: 1, left: 0 });
    expect((await row(id)).image_url).toBe(`/uploads/outside/${sha(url)}.png`);
  });

  it('leaves the link as it is when the other site refuses (tried again later), and skips our own uploads', async () => {
    const outside = await question('https://i.imgur.com/gone.jpg');
    const ours = await question('/uploads/2026-11/mine.jpg');
    const res = await keepOutsidePictures(DIR, '/uploads', async () => ({ ok: false, type: 'text/html', body: Buffer.from('no') }));
    expect(res).toEqual({ copied: 0, left: 1 });
    expect((await row(outside)).image_url).toBe('https://i.imgur.com/gone.jpg');
    expect((await row(ours)).image_url).toBe('/uploads/2026-11/mine.jpg');
  });
});
