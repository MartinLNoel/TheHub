// The Bulgarian starter course (0.9.15; Martin, 2026-11-21: no book content yet, "build based on other information
// on the internet", and "I also need to learn the alphabet first"). Unit files *-s<N>.json: every Bulgarian text is
// real Cyrillic, every pronunciation spells its Latin form, every objective is taught and quizzed, and the
// Bulgarian home puts the letters first until they are learned.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkCourse } from '../../src/core/study/content.js';
import { sayProblems } from '../../src/modules/bulgarian/content.js';
import { transliterate } from '../../src/modules/bulgarian/data.js';
import { cardSay } from '../../src/modules/bulgarian/index.js';

const DIR = join(import.meta.dirname, '..', '..', 'content', 'bulgarian');
const readJSON = (name) => JSON.parse(readFileSync(join(DIR, name), 'utf8'));
const MANIFEST = readJSON('index.json');
const LETTERS = readJSON('alphabet.json').letters;
const load = (kind) => MANIFEST[kind].flatMap((f) => readJSON(f));
const LESSONS = load('lessons');
const QUESTIONS = load('questions');
const CARDS = load('cards');

const BG_CHARS = new Set(LETTERS.flatMap((l) => [l.upper, l.lower]));
const BG_EXTRAS = /^[ \-?!,.…]$/;
const notBulgarian = (s) => [...s].filter((ch) => !BG_CHARS.has(ch) && !BG_EXTRAS.test(ch));

describe('the starter course content', () => {
  it('has unit 1: four lessons, cards and a quiz, with our own ids', () => {
    expect(MANIFEST.chapters[0]).toMatchObject({ chapter: 1, files: { lessons: 'lessons-s1.json', questions: 'questions-s1.json', cards: 'cards-s1.json' } });
    expect(LESSONS.map((l) => l.id)).toEqual(['s1.1', 's1.2', 's1.3', 's1.4']);
    expect(CARDS.length).toBeGreaterThanOrEqual(20);
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(12);
    for (const c of CARDS) expect(c.id).toMatch(/^s\d+-[a-z0-9-]+$/);
    for (const q of QUESTIONS) expect(q.id).toMatch(/^qs\d+\.\d+-[a-z]$/);
  });

  it('passes the study engine\'s content check with no problems', () => {
    const { problems } = checkCourse({ lessons: LESSONS, questions: QUESTIONS, cards: CARDS });
    expect(problems).toEqual([]);
  });

  it('every objective is taught by a lesson, quizzed at least twice and has cards (the reading lesson excepted)', () => {
    const taught = new Set(LESSONS.flatMap((l) => l.objectives));
    for (const q of QUESTIONS) expect(taught.has(q.objective), q.id).toBe(true);
    for (const c of CARDS) expect(taught.has(c.objective), c.id).toBe(true);
    for (const o of taught) {
      expect(QUESTIONS.filter((q) => q.objective === o).length, o).toBeGreaterThanOrEqual(2);
      if (o !== 'BGS-1.1') expect(CARDS.filter((c) => c.objective === o).length, o).toBeGreaterThanOrEqual(4);
    }
  });

  it('every card is two-way Bulgarian → English, in real Cyrillic, with a pronunciation that spells it', () => {
    for (const c of CARDS) {
      expect(c, c.id).toMatchObject({ twoWay: true, lang: { front: 'bg', back: 'en' } });
      expect(notBulgarian(c.front), c.id).toEqual([]);
      expect(sayProblems(c.say, transliterate(c.front, LETTERS)), c.id).toEqual([]);
    }
    expect(new Set(CARDS.map((c) => c.front.toLowerCase())).size).toBe(CARDS.length);
  });

  it('every question has four different options, an answer, and a note for each wrong option', () => {
    for (const q of QUESTIONS) {
      expect(new Set(q.options).size, q.id).toBe(4);
      const wrong = ['A', 'B', 'C', 'D'].filter((x) => x !== q.answer);
      expect(Object.keys(q.distractorNotes).sort(), q.id).toEqual(wrong);
      expect(q.source).toBe('generated');
    }
  });

  it('the answers are not all the same letter (no pattern to game)', () => {
    expect(new Set(QUESTIONS.map((q) => q.answer)).size).toBeGreaterThanOrEqual(3);
  });

  it('the lessons write every Bulgarian word in Cyrillic code points, never Latin look-alikes', () => {
    for (const l of LESSONS) {
      for (const word of l.body.match(/\*\*([^*]+)\*\*/g) || []) {
        const inner = word.slice(2, -2);
        if (!/[Ѐ-ӿ]/.test(inner)) continue;
        expect(notBulgarian(inner.replace(/[:;()"]/g, '')), `${l.id}: ${inner}`).toEqual([]);
      }
    }
  });
});

describe('a card\'s Bulgarian side', () => {
  it('shows how to say it when the card has a pronunciation, and the 🔊 button either way', () => {
    const withSay = cardSay({ say: 'zdra-VEY' }, 'здравей');
    expect(withSay.querySelector('[data-testid="card-say"]').textContent).toBe('Say: zdra-VEY');
    expect(withSay.querySelector('[data-testid="speak"]')).not.toBeNull();
    const plain = cardSay({ front: 'мляко' }, 'мляко');
    expect(plain.dataset.testid).toBe('speak');
  });
});
