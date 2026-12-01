// Martin's feedback of 2026-12-01: "Always give me a range of reps so that I know when to increase the
// weight" and "Organize the exercise so that I don't have to change the weights of the dumbbell often".
import { beforeEach, describe, expect, it, vi } from 'vitest';
import gym from '../../src/modules/gym/index.js';
import { defaultData } from '../../src/modules/gym/data.js';
import { HOME_PLAN, HOME_WORKOUTS, WORKOUTS } from '../../src/modules/gym/program.js';
import { dumbbellOrder, plannedWeight, readyForMoreWeight } from '../../src/modules/gym/logic.js';
import { resetScreenState } from '../../src/modules/gym/screens.js';

const sets = (weight, reps, n = 3) => Array.from({ length: n }, () => ({ weight, reps }));
const log = (date, day, exercises) => ({ id: Date.parse(date), date, day, mode: 'home', exercises });
const home = (workoutLogs = []) => ({ ...defaultData(), program: 'home', workoutLogs });
const dayA = HOME_PLAN['Day A'].exercises;
const named = (name) => dayA.find((e) => e.name === name);

describe('every exercise has a rep range', () => {
  const all = [
    ...Object.values(WORKOUTS).flatMap((w) => w.exercises),
    ...Object.values(HOME_WORKOUTS).flat(),
    ...Object.values(HOME_PLAN).flatMap((d) => d.exercises),
  ];
  it.each(all.map((e) => [e.name, e.reps]))('%s: %s', (_name, reps) => {
    const m = String(reps).match(/^(\d+)–(\d+)/);
    expect(m, reps).not.toBeNull();
    expect(Number(m[1])).toBeLessThan(Number(m[2]));
  });
});

describe('when to add weight', () => {
  const curl = named('Dumbbell curl'); // 8–12
  it('after the top of the range on every set, with weight', () => {
    expect(readyForMoreWeight(home([log('2026-11-28', 'Day A', [{ name: curl.name, sets: sets(7.5, 12) }])]), curl)).toBe(true);
  });
  it('not while one set is below the top, nor with fewer sets than planned', () => {
    expect(readyForMoreWeight(home([log('2026-11-28', 'Day A', [{ name: curl.name, sets: [...sets(7.5, 12, 2), { weight: 7.5, reps: 11 }] }])]), curl)).toBe(false);
    expect(readyForMoreWeight(home([log('2026-11-28', 'Day A', [{ name: curl.name, sets: sets(7.5, 12, 2) }])]), curl)).toBe(false);
  });
  it('only the last session counts; bodyweight and ladders never ask for weight', () => {
    const older = log('2026-11-20', 'Day A', [{ name: curl.name, sets: sets(7.5, 12) }]);
    expect(readyForMoreWeight(home([log('2026-11-28', 'Day A', [{ name: curl.name, sets: sets(10, 8) }]), older]), curl)).toBe(false);
    const bridge = named('Glute bridge');
    expect(readyForMoreWeight(home([log('2026-11-28', 'Day A', [{ name: bridge.name, sets: sets(0, 15) }])]), bridge)).toBe(false);
    const push = named('Push-up ladder');
    expect(readyForMoreWeight(home([log('2026-11-28', 'Day A', [{ name: push.name, step: 1, sets: sets(0, 8) }])]), push)).toBe(false);
  });
});

describe('an order that changes the dumbbells as little as possible', () => {
  it('plans with the last logged weight, else the starting load', () => {
    const data = home([log('2026-11-28', 'Day A', [{ name: 'Dumbbell curl', sets: sets(7.5, 10) }])]);
    expect(plannedWeight(data, named('Dumbbell curl'), 'Day A')).toBe(7.5);
    expect(plannedWeight(home(), named('Overhead triceps extension'), 'Day A')).toBe(7.5);
    expect(plannedWeight(home(), named('Plank'), 'Day A')).toBe(0);
    expect(plannedWeight(home(), HOME_PLAN['Day B'].exercises.find((e) => e.name === 'Single-leg Romanian deadlift'), 'Day B')).toBe(0);
  });

  it('keeps the weight already on the dumbbells first, then heaviest to lightest; the main block stays', () => {
    const w = { 'Bent-over dumbbell row': 7.5, 'Dumbbell curl': 5, 'Overhead triceps extension': 7.5, 'Lateral raise': 2.5 };
    const out = dumbbellOrder(dayA, (e) => w[e.name] ?? 0);
    const main = dayA.filter((e) => e.part === 'main');
    expect(out.slice(0, main.length)).toEqual(main);
    expect(out.slice(main.length).map((e) => e.name)).toEqual(['Overhead triceps extension', 'Dumbbell curl', 'Lateral raise']);
  });

  it('keeps the plan order when the weights give no reason to move', () => {
    expect(dumbbellOrder(dayA, () => 0)).toEqual(dayA);
  });
});

describe('the Workout screen', () => {
  beforeEach(() => {
    resetScreenState();
    document.body.replaceChildren();
  });
  function mount(data) {
    const root = document.createElement('main');
    document.body.append(root);
    gym.routes['']({ root, data, readOnly: false, save: vi.fn(), navigate: vi.fn() });
    return root;
  }
  // Day C last, so Day A is next; the row is done at 7.5 kg, like the triceps extension.
  const data = home([
    log('2026-11-30', 'Day C', []),
    log('2026-11-28', 'Day A', [
      { name: 'Bent-over dumbbell row', sets: sets(7.5, 15) },
      { name: 'Dumbbell curl', sets: sets(5, 12) },
      { name: 'Overhead triceps extension', sets: sets(7.5, 10) },
      { name: 'Lateral raise', sets: sets(2.5, 12) },
    ]),
  ]);

  it('shows the add-on in the new order, says when the dumbbells change, and when to add weight', () => {
    const root = mount(data);
    expect(root.querySelector('[data-testid="gym-day"]').textContent).toBe('Day A');
    const names = [...root.querySelectorAll('.gym-ex__name')].map((n) => n.textContent);
    expect(names.slice(-3)).toEqual(['Overhead triceps extension', 'Dumbbell curl', 'Lateral raise']);
    const cues = [...root.querySelectorAll('.gym-ex__dumbbells')].map((c) => c.textContent);
    expect(cues).toEqual(['Dumbbells: 7.5 kg', 'Same dumbbells: 7.5 kg, no change', 'Change the dumbbells: 7.5 → 5 kg', 'Change the dumbbells: 5 → 2.5 kg']);
    const more = [...root.querySelectorAll('[data-testid^="gym-more-weight-"]')].map((m) => m.closest('.gym-ex').querySelector('.gym-ex__name').textContent);
    expect(more).toEqual(['Bent-over dumbbell row', 'Dumbbell curl']);
  });
});
