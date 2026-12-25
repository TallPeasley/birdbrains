/** Three metal rings on their plate. Each ring is two halves that part in the middle; `data-act` on a parent opens and shuts them (site.css). */
export default function Rings() {
  return (
    <span className="qs-rings" aria-hidden>
      {[0, 1, 2].map((n) => (
        <svg key={n} viewBox="0 0 48 24">
          <circle cx="42" cy="18" r="3.4" />
          <Half d="M6 18C6 8 13 4 24 4" side="l" />
          <Half d="M42 18C42 8 35 4 24 4" side="r" />
        </svg>
      ))}
    </span>
  );
}

function Half({ d, side }: { d: string; side: 'l' | 'r' }) {
  return <g data-side={side}><path d={d} /><path d={d} /><path d={d} /></g>;
}

/** A page on its way into or out of the rings. */
export function MovingPage({ title }: { title: string }) {
  return <span className="qs-moving" aria-hidden><span>{title}</span></span>;
}

/** Shown once above a new diagnosis: the page going into its binder. */
export function Filed({ binder, paper, title }: { binder: string; paper: string; title: string }) {
  return (
    <p className="qs-filed" data-paper={paper}>
      <span className="qs-filed__art" data-act="in" aria-hidden><Rings /><MovingPage title={title} /></span>
      <strong>Filed in your {binder} binder.</strong>
    </p>
  );
}
