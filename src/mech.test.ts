import { describe, expect, it } from 'vitest';
import { concepts, neighbors } from './content';
import { STROKE, addAir, capacity, flow } from './air';
import { setLang } from './i18n';
import { kitLessons, lessons } from './lessons';
import { geometry, type Part } from './parts';
import { labs } from './labs';
import { TAU, fitsHoles, gearDistance, joint, leverEffort, meshAngle, sliderPosition, speedRatio } from './mech';

/** Every number is real and every shape can be built. */
function check(parts: Part[]) {
  for (const p of parts) {
    const numbers = [...p.at, ...p.scale, p.spin, p.roll, ...(p.path ?? []).flat()];
    if (!numbers.every(Number.isFinite)) throw new Error(`Bad numbers in ${p.shape}`);
    if (p.shape !== 'label' && !p.path) geometry(p);
  }
}

describe('mechanics', () => {
  it('gets gear ratios and distances', () => {
    expect(speedRatio(40, 8)).toBe(5);
    expect(speedRatio(8, 24)).toBeCloseTo(1 / 3);
    expect(gearDistance(8, 24)).toBe(2);
    expect(gearDistance(8, 40)).toBe(3);
    expect(gearDistance(24, 40)).toBe(4);
    expect(fitsHoles(gearDistance(16, 24))).toBe(false);
  });

  it('puts a gap in front of each tooth', () => {
    // A's tooth points at B (angle 0), so B needs a gap there: half a pitch from its tooth.
    for (const [a, b] of [[8, 24], [24, 40], [40, 8], [16, 16]]) {
      const pitch = TAU / b;
      const toothOffset = (((Math.PI - meshAngle(0, a, b)) % pitch) + pitch) % pitch;
      expect(toothOffset).toBeCloseTo(pitch / 2);
    }
  });

  it('moves the slider twice the crank length', () => {
    expect(sliderPosition(0, 2, 6) - sliderPosition(Math.PI, 2, 6)).toBeCloseTo(4);
  });

  it('balances the lever', () => expect(leverEffort(4, 2, 8)).toBe(1));

  it('keeps the lengths of a joint', () => {
    const p = joint({ x: 0, y: 0 }, 3, { x: 5, y: 0 }, 4, 1);
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(3);
    expect(Math.hypot(p.x - 5, p.y)).toBeCloseTo(4);
  });
});

describe('pneumatics', () => {
  const start = (tank: number) => ({ air: 0, pos: 0, valve: 0, press: 0, tank });
  const run = (s: Record<string, number>) => { for (let i = 0; i < 200; i++) flow(s, 0.05); };

  it('needs air and an open switch to move', () => {
    const s = start(0);
    for (let i = 0; i < 9; i++) addAir(s);
    expect(s.air).toBe(capacity(s));
    run(s);
    expect(s.pos).toBe(0);
    s.valve = 1;
    run(s);
    expect(s.pos).toBeCloseTo(1);
    s.valve = -1;
    run(s);
    expect(s.pos).toBeCloseTo(1); // out of air
    for (let i = 0; i < STROKE; i++) addAir(s);
    run(s);
    expect(s.pos).toBeCloseTo(0);
  });

  it('stores several moves in the tank', () => {
    const s = start(1);
    for (let i = 0; i < 20; i++) addAir(s);
    for (const valve of [1, -1, 1, -1]) {
      s.valve = valve;
      run(s);
      expect(s.pos).toBeCloseTo(valve > 0 ? 1 : 0);
    }
  });
});

describe('content', () => {
  it('has unique ids, no broken links and nothing left alone', () => {
    const ids = concepts.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of concepts) {
      for (const link of c.links) expect(ids, `${c.id} → ${link}`).toContain(link);
      expect(neighbors(c.id).length, c.id).toBeGreaterThan(0);
      expect(labs[c.lab], c.lab).toBeDefined();
    }
  });

  it('draws every concept with every option, in both languages', () => {
    for (const language of ['en', 'es'] as const) for (const c of concepts) {
      setLang(language);
      const lab = labs[c.lab];
      const base = { ...lab.state, ...c.preset };
      const variants = [base];
      for (const control of lab.controls()) {
        if (control.type === 'button') {
          const pressed = { ...base };
          control.act(pressed);
          variants.push(pressed);
        }
        if (control.type === 'seg') for (const [value] of control.options) variants.push({ ...base, [control.key]: value });
        if (control.type === 'range') variants.push({ ...base, [control.key]: control.min }, { ...base, [control.key]: control.max });
      }
      for (const state of variants) {
        for (let i = 0; i < 90; i++) {
          lab.step?.(state, 0.1);
          check(lab.parts(state));
        }
        expect(JSON.stringify([lab.facts(state), lab.say(state)])).not.toMatch(/NaN|undefined|∞|null/);
      }
    }
  });

  it('draws every step of the first lessons', () => {
    for (const lesson of [...lessons, ...kitLessons]) for (const step of lesson.steps) for (let i = 0; i < 60; i++) check(step.parts(i * 0.15));
  });
});
