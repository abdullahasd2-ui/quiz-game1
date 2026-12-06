import { describe, expect, it } from 'vitest';
import { listBank } from './bank';
import { EVERYDAY as E1 } from './data/everyday';
import { EVERYDAY2 } from './data/everyday2';
import { EVERYDAY3 } from './data/everyday3';

const EVERYDAY = { ...E1, ...EVERYDAY2, ...EVERYDAY3 };

describe('«عدّها» bank', () => {
  it('has the everyday questions at their set level, mostly easy', () => {
    const bank = listBank();
    const ev = bank.filter((q) => q.id.startsWith('ev-'));
    expect(ev).toHaveLength(Object.keys(EVERYDAY).length);
    for (const [k, v] of Object.entries(EVERYDAY)) expect(bank.find((q) => q.id === `ev-${k}`)).toMatchObject({ cat: v.cat, level: v.level, text: v.text });
    expect(ev.filter((q) => q.level === 'easy').length).toBeGreaterThan(ev.length * 0.7);
    // No two hand-written lists share an id between the files.
    expect(Object.keys(E1).filter((k) => k in EVERYDAY2 || k in EVERYDAY3)).toEqual([]);
    expect(Object.keys(EVERYDAY2).filter((k) => k in EVERYDAY3)).toEqual([]);
  });

  it('leaves out lists few players in the region know, and drops lists harder than «متوسط»', () => {
    const ids = listBank().map((q) => q.id);
    for (const gone of ['ex-pwriters-eg', 'ex-pmosques-iq', 'ex-pfilms-dz', 'ex-pactors-tn', 'ex-aruni']) expect(ids).not.toContain(gone);
    expect(ids).toContain('ex-pmosques-sa');
    expect(listBank().some((q) => /^fb-region-/.test(q.id) && q.level === 'easy')).toBe(false);
    // Harder than «متوسط» in practice: out.
    for (const gone of ['geo-cap-oc', 'ex-ff', 'is-caliphs', 'pv-egypt']) expect(ids).not.toContain(gone);
    expect(ids.some((id) => /^fb-(pair|lpair)-|^geo-cities-de-/.test(id))).toBe(false);
    expect(listBank().every((q) => q.level === 'easy' || q.level === 'medium')).toBe(true);
  });
});
