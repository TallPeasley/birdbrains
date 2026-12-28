import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import type { PolicyPart } from '@/lib/privacyPolicy';

/** `**bold**` and `[text](address)`, the only marks the policy uses. */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) return <Link key={i} href={link[2]} className="qs-link">{link[1]}</Link>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function PolicyText({ parts }: { parts: PolicyPart[] }) {
  return (
    <div className="qs-rows">
      {parts.map((part) => (
        <section key={part.id} id={part.id} aria-labelledby={`${part.id}-h`}>
          <h3 id={`${part.id}-h`} className="qs-h3">{part.title}</h3>
          <div className="qs-body mt-3 space-y-3">
            {part.body.map((b, i) => (typeof b === 'string'
              ? <p key={i}>{inline(b)}</p>
              : <ul key={i} className="list-disc space-y-2 pl-5">{b.map((li) => <li key={li}>{inline(li)}</li>)}</ul>))}
          </div>
        </section>
      ))}
    </div>
  );
}
