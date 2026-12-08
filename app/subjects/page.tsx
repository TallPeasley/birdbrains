import Link from 'next/link';
import { ArrowRight, Atom, BookOpen, Calculator, Dna, FlaskConical, Globe, Landmark } from 'lucide-react';
import curricula from '@/backend/birdbrains/curricula/curricula.json';
import { PILLARS } from '@/lib/pillars';
import { PILLAR_ICONS } from '@/lib/pillarIcons';
import { SUBJECT_SAMPLES } from '@/lib/subjectSamples';
import Reveal from '@/components/home/Reveal';
import { ExploreGrid, InfoHero, InfoSection, pageMeta } from '@/components/info/InfoPage';

export const metadata = pageMeta(
  '/subjects',
  'Subjects and curricula',
  'Quark grades math from kindergarten to Grade 12 in your curriculum. Biology, chemistry, physics and Earth science are next, then English and history, all on the same six pillars.',
);

type Status = 'Live' | 'Grading next' | 'Planned';

/** Keep in step with gradable_subjects in curricula.json and the home page. */
const SUBJECTS: { icon: typeof Calculator; name: string; status: Status; body: string; topics: string[] }[] = [
  { icon: Calculator, name: 'Math', status: 'Live', body: 'Graded today, kindergarten to Grade 12, in your curriculum and grade.', topics: ['Number sense', 'Fractions and ratios', 'Algebra', 'Geometry', 'Functions', 'Statistics', 'Calculus'] },
  { icon: Dna, name: 'Biology', status: 'Grading next', body: 'Topics and common mistakes are mapped for every grade.', topics: ['Cells', 'Genetics', 'Ecology', 'Evolution', 'Body systems'] },
  { icon: FlaskConical, name: 'Chemistry', status: 'Grading next', body: 'Mapped for every grade.', topics: ['Matter', 'Atoms and bonding', 'Reactions', 'The mole', 'Stoichiometry', 'Equilibrium'] },
  { icon: Atom, name: 'Physics', status: 'Grading next', body: 'Mapped for every grade.', topics: ['Forces and motion', 'Energy', 'Electricity and magnetism', 'Waves and light'] },
  { icon: Globe, name: 'Earth & space science', status: 'Grading next', body: 'Mapped for every grade.', topics: ['Weather and climate', 'Rocks and plate tectonics', 'The solar system'] },
  { icon: BookOpen, name: 'English', status: 'Planned', body: 'Reading, essays, evidence and writing, sorted on the same six pillars.', topics: ['Reading', 'Essays', 'Using evidence', 'Writing'] },
  { icon: Landmark, name: 'History, geography & civics', status: 'Planned', body: 'Thinking with sources, building an argument and recalling the facts that matter.', topics: ['Sources', 'Arguments', 'Key facts'] },
];

const STATUS_CLASS: Record<Status, string> = { Live: 'boson-badge--ok', 'Grading next': 'boson-badge--accent', Planned: '' };

type Curriculum = { id: string; name: string; region: string };
const CURRICULA = (curricula as { curricula: Curriculum[] }).curricula;
const REGIONS = Array.from(new Set(CURRICULA.map((c) => c.region)));

export default function SubjectsPage() {
  return (
    <div className="space-y-20 pb-8 sm:space-y-24">
      <InfoHero
        eyebrow="Subjects and curricula"
        title="Math today. Every subject on the same six pillars."
        lede="Pick your curriculum and grade, and Quark pitches every diagnosis to that level. Math is graded from kindergarten to Grade 12 now. The sciences are mapped grade by grade and are next, then English and history."
      >
        <Link href="/how-it-works" className="btn btn-lg btn-primary">
          Try it with a sample quiz <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </InfoHero>

      <InfoSection id="status-heading" n={1} title="What Quark covers" sub="Where each subject is today.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SUBJECTS.map(({ icon: Icon, name, status, body, topics }, i) => (
            <Reveal key={name} delay={(i % 4) * 70} className="card flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className={`boson-badge ${STATUS_CLASS[status]}`}>{status}</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold tracking-display text-slate-900">{name}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{body}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {topics.map((t) => (
                  <li key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </InfoSection>

      <InfoSection
        id="pillars-by-subject-heading"
        n={2}
        title="The same six kinds of mistake, in every subject"
        sub="Each subject has its own list of named mistakes behind the six pillars. Here is one common mistake for each pillar, straight from those lists."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {SUBJECT_SAMPLES.map((s, i) => (
            <Reveal key={s.id} delay={(i % 2) * 90} className="card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
                <h3 className="font-display text-lg font-bold tracking-display text-slate-900">{s.name}</h3>
                <span className="flex items-center gap-2">
                  <span className="boson-coord">{s.codeCount} NAMED MISTAKES</span>
                  <span className={`boson-badge ${s.live ? 'boson-badge--ok' : ''}`}>{s.live ? 'Graded' : 'Mapped'}</span>
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {s.perPillar.map(({ pillar, mistake, help }) => {
                  const Icon = PILLAR_ICONS[pillar];
                  return (
                    <li key={pillar} className="flex gap-3 px-5 py-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: PILLARS[pillar].color }} aria-hidden />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500">{PILLARS[pillar].short}</p>
                        <p className="text-sm font-medium text-slate-900">{mistake}</p>
                        {help && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{help}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>
      </InfoSection>

      <InfoSection
        id="curricula-heading"
        n={3}
        title="Your curriculum, your grade"
        sub="Choose one when you sign up. Ontario Grade 9 (MTH1W) and Grade 10 (MPM2D) math have been tested the longest. Forecasts use your curriculum's own scale, like EQAO levels in Ontario."
      >
        <div className="boson-cells sm:grid-cols-3 lg:grid-cols-5">
          {REGIONS.map((region, i) => (
            <Reveal key={region} delay={(i % 5) * 70} className={`p-5 ${i === REGIONS.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
              <p className="boson-eyebrow">{region}</p>
              <ul className="mt-3 space-y-1.5">
                {CURRICULA.filter((c) => c.region === region).map((c) => (
                  <li key={c.id} className="text-sm text-slate-800">
                    {c.name}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </InfoSection>

      <ExploreGrid current="/subjects" title="Keep exploring" />
    </div>
  );
}
