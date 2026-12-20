/** Made-up handwriting: each word is a run of loops, tall and short. It says nothing on purpose. */
const LINES = [
  [[9, 4, 4, 8, 4], [4, 4, 9], [4, 8, 4, 4, 4, 9, 4], [9, 4], [4, 4, 8, 4, 4], [9, 4, 4, 4], [4, 4, 4, 8]],
  [[4, 8, 4], [9, 4, 4, 4, 8, 4], [4, 4], [8, 4, 4, 9, 4], [4, 4, 4], [9, 4, 8, 4, 4]],
];
const STEP = 5;
const PATH = LINES.map((words, row) => {
  let x = 2;
  const y = 10 + row * 12;
  return words.map((word) => {
    const loops = word.map((h) => `c${STEP * 0.9} 0 ${STEP * 0.9} ${-h} ${STEP * 0.4} ${-h}s0 ${h} ${STEP * 0.6} ${h}`).join('');
    const d = `M${x} ${y}${loops}`;
    x += word.length * STEP + 8;
    return d;
  }).join('');
}).join('');

/** A notebook with its wire along the top. The cover turns over the wire to the back, and the page under it is already written on. */
export default function Notebook({ name, looksFor }: { name: string; looksFor: string }) {
  return (
    <>
      <span className="qs-binders__label">
        <svg className="qs-binders__scribble" viewBox="0 0 250 24" preserveAspectRatio="xMinYMid slice" fill="none" aria-hidden="true">
          <path d={PATH} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="qs-binders__name">{name}</span>
        <span className="qs-binders__topic"><span className="qs-binders__verb">Looks for </span>{looksFor}</span>
      </span>
      <span className="qs-binders__cover" aria-hidden="true">
        <span className="qs-binders__plate">
          <span className="qs-binders__name">{name}</span>
          <span className="qs-binders__topic">{looksFor}</span>
        </span>
      </span>
    </>
  );
}
