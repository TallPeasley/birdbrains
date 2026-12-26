import Link from 'next/link';
import Rings from '@/components/student/Rings';
import { SAMPLE } from '@/lib/homeSample';
import { Hand, Ring } from './Hand';

const FILED: [topic: string, when: string][] = [['Factoring', 'Last week'], ['Expanding brackets', 'October'], ['Linear systems', 'September']];

/**
 * The pitch, and one binder that shows it. The page goes onto the rings, the mistake is ringed, Quark's own
 * solution appears beside it and the binder fills itself in. It plays once, in CSS only (.qs-build in site.css);
 * with reduced motion or no script everything is simply there.
 */
export default function HomeHero() {
  const { question, lines, wrong, note, solution } = SAMPLE.hero;
  return (
    <section className="qs-hero qs-pad" data-paper="math" aria-labelledby="hero-title">
      <div className="qs-wrap">
        <h1 id="hero-title" className="qs-h1"><span>The binder that builds itself.</span> <span>The solver that shows its work.</span></h1>
        <div className="qs-hero__pitch">
          <p className="qs-lede">Send a photo of your homework. Quark solves every question, finds the line where yours went wrong, and files the page for you.</p>
          <div>
            <Link href="/demo" className="qs-btn">Open the sample binders</Link>
            <Link href="/how-it-works" className="qs-link py-2">How it works</Link>
          </div>
        </div>
        <figure className="qs-build" data-act="in" aria-labelledby="build-title">
          <div className="qs-build__right">
            <div className="qs-build__page">
              <p className="qs-build__ask"><strong><Hand>{question}</Hand></strong></p>
              <div>
                <h2>Your page</h2>
                <ol className="qs-hand">
                  {lines.map((line, i) => (
                    <li key={line}>
                      {i === wrong
                        ? <><Ring draw><Hand>{line}</Hand></Ring><span className="qs-build__note"><span className="sr-only">Mistake: </span>{note}</span></>
                        : <Hand>{line}</Hand>}
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h2>Quark’s solution</h2>
                <ol className="qs-build__solution">
                  {solution.map(([step, start, marked]) => (
                    <li key={step}><span>{step}</span><b><Hand>{start}</Hand>{marked && <mark className="qs-mark">{marked}</mark>}</b></li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
          <Rings />
          <div className="qs-build__left">
            <div className="qs-build__inside">
              <figcaption id="build-title"><strong>Math binder</strong> Sample</figcaption>
              <ul>
                <li className="qs-build__new"><b>Completing the square</b> <span>Just now</span></li>
                {FILED.map(([topic, when]) => <li key={topic}><b>{topic}</b> <span>{when}</span></li>)}
              </ul>
              <div className="qs-build__auto">
                <p><strong>Keeps coming up</strong>A number that never got multiplied. On 3 of 4 pages.</p>
                <p><strong>Practice from this mistake</strong>Ready tomorrow morning.</p>
              </div>
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}
