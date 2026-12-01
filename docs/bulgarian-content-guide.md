# Bulgarian content guide

How the Bulgarian course content is written: the rules, the file layout, and what the run with the course book
must do. Read this before writing any Bulgarian content. The ISTQB equivalent is `docs/istqb-content-guide.md`.

## The rules (copyright and accuracy)

- **The course book is the canonical source** (the Bulgarian project's spec,
  `C:\Users\marti\Documents\Education\Bulgarian\SPEC.md`): lessons, vocabulary and exercises follow the book. The
  book itself stays in that private folder, **never in TheHub** (the repo is public).
- **Write everything in your own words.** Explanations of grammar and sounds are ours.
- **Follow the book's order and vocabulary**: chapter N in the app teaches what chapter N of the book teaches, with
  the book's words, in the book's order.
- **Never copy the book's texts, exercises or dialogues** into the repo, not even reworded line by line. Write new
  example sentences and new questions that use the chapter's words and grammar.
- **Single-word vocabulary lists are fine**: a word with its translation (and gender, plural, aspect partner where
  the book gives them) is a fact, not the book's text.
- **Martin checks chapter 1 before more is written.** Write chapter 1, ship it, and stop until he has studied it
  and said the style is right.
- **Double-check every Bulgarian word**: spelling (Cyrillic code points, never Latin look-alikes such as A or E),
  meaning, and the Latin form. The unit tests catch look-alikes and Latin forms that do not match the letters;
  meanings and stress are checked by you (and by Ask Claude when unsure). Say "unverified" in the commit if a word
  could not be checked.

## What exists before the book (2026-10-18)

Independent of the book, in our own words, and not pretending to follow it:

| File | Holds | Checked by |
|---|---|---|
| `content/bulgarian/index.json` | the manifest: `chapters` (book chapters written so far), `lessons`, `questions`, `cards` (file lists in book order), `alphabet`, `reading` (trainer files); all course lists are **empty** until the book | `tests/unit/bulgarian.test.js`, `study-content.test.js` |
| `content/bulgarian/alphabet.json` | `notes` and the 30 `letters`: `{ id, upper, lower, latin, sound, approx, example: { bg, latin, en } }` | 30 letters by code point, in order; unique sounds; example Latin forms |
| `content/bulgarian/reading.json` | 42 short everyday words for reading practice: `{ id, bg, latin, en, topic, note? }` (greetings, courtesy, numbers 1–10, food and drink, people, places) | only Bulgarian letters; `latin` must be what the letters spell |

The Latin forms use the app's letter-by-letter spelling (the alphabet's `latin` field): the official Bulgarian
system, except Ъ = "ă" (official "a") so it is not confused with А. The reading words are **not** flashcards: the
spec wants vocabulary from the book (Q-23 asks Martin whether he wants them as cards anyway).

## The starter course (2026-11-21, before the book)

Martin, 2026-11-21: he cannot get the book's content to Claude for now, so build from general knowledge meanwhile;
he is a complete beginner, so **the letters come first**. The starter course is the course until the book arrives:

- **Files** `lessons-s<N>.json`, `questions-s<N>.json`, `cards-s<N>.json`, one set per unit, listed in
  `index.json` (`chapters` holds each unit: `{ chapter: N, title, files: { lessons, questions, cards } }`; the
  engine calls a unit a chapter). Ids: lessons `s<N>.<k>`, objectives `BGS-<N>.<k>`, cards `s<N>-<word>`,
  questions `qs<N>.<k>-<letter>`; card topics `unit <N>: <topic>`. Add each file to `PRECACHE` in `sw.js`.
- **Every card** is two-way Bulgarian → English with a **`say`**: the Latin form in syllables, the stressed syllable
  in capitals (`zdra-VEY`, `KAK se KAZ-vash?`); a little unstressed word (се, си, ми) stays lower case. It shows
  under the card's Bulgarian side. Tests check it spells the Latin form (`tests/unit/bulgarian-starter.test.js`).
- **Lessons**: short, English explanations, every Bulgarian word with its Latin and stress the first time, tables
  Bulgarian | Latin | Say | meaning. Our own words and examples; never copied course text. Generic names (Иван,
  Ана) and places, **never Martin's** (the repo is public).
- **Unit 1 is written** (reading and the letters, hello and goodbye, courtesy, a first conversation). **Stop there
  until Martin has studied it and said the style is right** (as for the book's chapter 1). Proposed next units:
  2 numbers and prices; 3 food and drink (with the Fridge's words); 4 family and people (the gender of nouns);
  5 the definite article ending; 6 present tense of everyday verbs; 7 getting around.
- **When the book arrives**: agree with Martin whether the starter units stay (as revision) or give way to the
  book's chapters; keep the card ids (they hold his review history) either way.

## The book run: what it still has to do

1. **Course map first.** Read the book's table of contents and agree the chapter list with Martin (what each
   chapter teaches). Record it in `index.json` `chapters`: `[{ "chapter": 1, "title": "…", "files": { … } }]`
   (titles in your own words). Then write chapter 1 only.
2. **Per chapter**, files named by chapter, listed in `index.json` in book order:
   - `lessons-ch<N>.json`: engine lessons (`src/core/study/README.md`): `{ id: "bg<N>.<k>", chapter: N, section:
     "<N>.<k>", title, objectives: ["BG-<N>.<k>"], body }`. Objectives are our own codes (`BG-1.1` …), one per thing
     the chapter teaches (a grammar point, a group of words).
   - `cards-ch<N>.json`: the chapter's vocabulary as two-way cards `{ id: "ch<N>-<word>", front: <bg>, back: <en>,
     topic: "ch<N> <topic>", twoWay: true, lang: { front: "bg", back: "en" } }`. Ids must not contain `~`.
   - `questions-ch<N>.json`: the chapter quiz, engine questions (4 options, `why`, a note per wrong option,
     `source: "generated"`), written by us, never the book's exercises.
3. **The module UI for lessons** (*done 2026-11-15, version 0.9.6:* the Lessons tab and the session card appear
   by themselves once `index.json` lists lessons; still to do with the content: chapter progress, "next lesson" on
   the Today card, chapter quizzes): the Bulgarian home now shows a "Lessons start when your course book is added"
   panel instead of lessons (it disappears once lessons exist). Add the session card and chapter progress (the
   engine's session, or a Bulgarian variant), the Lessons tab, and "next lesson" on the Today card
   (`src/modules/bulgarian/index.js`, `screens.js`). Add chapter quizzes as engine `mocks` (one per chapter) if
   the book's chapters suit them.
4. **Duplicates with the home deck**: the Fridge may already have added a word (deck "home", id `home-<n>`). Keep
   the book's card too (it carries the chapter topic); `accept` already declines new home words that a course card
   has. Do not delete home cards: they hold Martin's review history.
5. **Tests**: extend `tests/unit/bulgarian.test.js` (every card's `front` passes the Bulgarian-letters check;
   chapter files listed in order; ids unique) and add an e2e for one lesson.
6. Bump the version, update `docs/CHANGELOG.md`, `docs/BACKLOG.md`, `docs/plans/part-7-bulgarian.md`, and commit
   per chapter (`content/bulgarian-ch<N>`).

## House style

- Short paragraphs; one idea per lesson section; English explanations, Bulgarian examples marked with their Latin
  form the first time a word appears.
- **No Russian, anywhere:** no comparisons, examples or fun facts from Russian. Martin: "I dont know russian nor
  trying to learn it" (2026-12-01). Explain Bulgarian on its own terms, with English sounds; this also holds when
  Claude teaches him in a chat (Ask Claude). The content check rejects a `russian` field and a test scans every
  content file for the word.
- Mark stress only when you are sure of it.
- No personal data (Martin's answers, notes) in content files or commits.
