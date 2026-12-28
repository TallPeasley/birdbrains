import Link from 'next/link';
import curricula from '@/backend/birdbrains/curricula/curricula.json';
import { SUBJECT_SAMPLES } from '@/lib/subjectSamples';
import { Hand } from '@/components/site/Hand';
import { NextStep, PageHead, Section, pageMeta } from '@/components/site/Page';
import SubjectMistakes from '@/components/site/SubjectMistakes';

export const metadata = pageMeta(
  '/subjects',
  'Subjects and curricula',
  'A Quark binder for every subject: math, biology, chemistry, physics, Earth science, English, and history, geography and civics from kindergarten to Grade 12, checked to your curriculum.',
);

/** Each math topic with a line of sample work. */
const MATH_TOPICS: [topic: string, line: string][] = [
  ['Number sense', '48 + 27 = 75'],
  ['Fractions and ratios', '3 : 4 = 9 : 12'],
  ['Algebra', '3x − 12 = 2x + 5'],
  ['Geometry', 'a^2 + b^2 = c^2'],
  ['Functions', 'f(x) = 2(x + 3)^2 − 13'],
  ['Statistics', 'mean = 84 ÷ 6 = 14'],
  ['Calculus', 'y = x^3, so y′ = 3x^2'],
];

/** Everything else in gradable_subjects (curricula.json). General science pages are sorted into one of the four sciences. */
const ALSO: { name: string; paper: string; looks: string; topics: string }[] = [
  { name: 'Biology', paper: 'biology', looks: 'Checks the cause behind each claim, and the labels on a diagram.', topics: 'Cells, genetics, ecology, evolution, body systems' },
  { name: 'Chemistry', paper: 'chemistry', looks: 'Checks balancing, ratios, units and the reasoning between them.', topics: 'Matter, atoms and bonding, reactions, the mole, stoichiometry, equilibrium' },
  { name: 'Physics', paper: 'physics', looks: 'Checks the diagram, the formula chosen, signs and units.', topics: 'Forces and motion, energy, electricity and magnetism, waves and light' },
  { name: 'Earth & space science', paper: 'earth', looks: 'Checks processes, time scales and how evidence is read.', topics: 'Weather and climate, rocks and plate tectonics, the solar system' },
  { name: 'English', paper: 'english', looks: 'Checks the thesis, the evidence, the explanation and the grammar, sentence by sentence.', topics: 'Reading, essays, using evidence, writing' },
  { name: 'History, geography & civics', paper: 'history', looks: 'Checks the claim, the sources behind it and the facts.', topics: 'Thinking with sources, building an argument, recalling the key facts' },
];

type Curriculum = { id: string; name: string; region: string };
const CURRICULA = (curricula as { curricula: Curriculum[] }).curricula;
const REGIONS = Array.from(new Set(CURRICULA.map((c) => c.region)));

const SHEETS = SUBJECT_SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  count: s.codeCount,
  rows: s.perPillar.map(({ kind, mistake, help }) => ({ kind, mistake, help })),
}));

export default function SubjectsPage() {
  return (
    <>
      <PageHead title="From fractions to final essays." lede="One binder for each subject, from kindergarten to Grade 12. Pick your curriculum and grade once, and Quark checks your work to that level. Send a photo and it works out the subject for you.">
        <Link href="/how-it-works" className="qs-btn">Try the sample</Link>
      </PageHead>

      <section className="qs-tint py-[clamp(3rem,6vw,5.5rem)]" aria-labelledby="status-heading">
        <div className="qs-wrap grid gap-x-16 gap-y-10 lg:grid-cols-2 lg:items-end">
          <div>
            <h2 id="status-heading" className="-ml-[.05em] whitespace-nowrap text-[min(36vw,14rem)] lg:text-[min(18vw,15rem)] leading-[.8] tracking-[-.055em]">Math</h2>
            <p className="qs-lede mt-8 lg:mt-12">Kindergarten to Grade 12, with a practice worksheet made from your own mistakes.</p>
          </div>
          <div>
            <p className="qs-body mb-4">What it covers, with a line of sample work for each.</p>
            <dl className="border-t-2 border-[color:var(--ink)]">
              {MATH_TOPICS.map(([topic, line]) => (
                <div key={topic} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-[color:var(--edge)] py-2">
                  <dt className="font-bold">{topic}</dt>
                  <dd className="qs-hand text-2xl"><Hand>{line}</Hand></dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section aria-labelledby="also-heading">
        <div className="qs-wrap pb-10 pt-[clamp(4rem,9vw,8rem)]">
          <h2 id="also-heading" className="qs-h2 max-w-[16em]">Six more subjects, same photo</h2>
          <p className="qs-lede mt-5">These are newer than math, so check their results with more care. Practice worksheets are made for math only so far.</p>
        </div>
        <ul>
          {ALSO.map((s) => (
            <li key={s.name} data-paper={s.paper} className="bg-[color:var(--paper)]">
              <div className="qs-wrap grid gap-x-10 gap-y-1 py-6 lg:grid-cols-[21rem_1fr] lg:items-baseline">
                <h3 className="qs-h3">{s.name}</h3>
                <p>{s.topics}.<br />{s.looks}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="h-[clamp(4rem,9vw,8rem)]" aria-hidden />

      <SubjectMistakes
        sheets={SHEETS}
        title="The same six kinds of mistake, in every subject"
        sub="Each subject has its own list of named mistakes behind the six pillars. Pick one to see a common mistake of each kind, straight from its list."
      />

      <Section
        id="curricula-heading"
        title="Your curriculum, your grade"
        split
        sub={
          <>
            <p>Choose one before your first upload. Ontario Grade 9 (MTH1W) and Grade 10 (MPM2D) math have been tested the longest.</p>
            <p className="mt-4">Forecasts use your curriculum’s own scale, like EQAO levels in Ontario.</p>
          </>
        }
      >
        <dl className="qs-rows">
          {REGIONS.map((region) => (
            <div key={region} className="grid gap-x-8 gap-y-1 sm:grid-cols-[11rem_1fr]">
              <dt className="font-extrabold">{region === 'Any' ? 'Anywhere' : region}</dt>
              {CURRICULA.filter((c) => c.region === region).map((c) => (
                <dd key={c.id} className="sm:col-start-2">{c.name}</dd>
              ))}
            </div>
          ))}
        </dl>
      </Section>

      <NextStep title="See a math quiz get diagnosed." links={[['/families', 'Students and parents'], ['/schools', 'Schools']]} />
    </>
  );
}
