/** A made-up class by the six kinds of mistake. Totals are added up here, so they always match the rows. */
const KINDS = ['Concepts', 'Strategy', 'Procedure', 'Calculation', 'Communication', 'Test habits'];
const CLASS: [name: string, counts: number[]][] = [
  ['Amara', [0, 1, 4, 0, 0, 0]],
  ['Ben', [0, 0, 3, 1, 0, 0]],
  ['Chloe', [0, 0, 3, 0, 1, 0]],
  ['Dev', [4, 1, 2, 0, 0, 0]],
  ['Elif', [0, 0, 4, 1, 0, 0]],
  ['Finn', [0, 0, 2, 1, 0, 1]],
];
const SHARED = 2; // Procedure: everyone has it
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const totals = KINDS.map((_, k) => sum(CLASS.map(([, c]) => c[k])));

const cell = 'border-b border-l border-[color:var(--edge)] text-center tabular-nums';
const head = 'border-l border-[color:var(--edge)] pb-2 align-bottom font-semibold';
/** Column names stand on end on narrow screens, as they do in a paper mark book. */
const upright = 'mx-auto block rotate-180 whitespace-nowrap [writing-mode:vertical-rl] lg:rotate-0 lg:[writing-mode:horizontal-tb]';

export default function SampleClassBook() {
  return (
    <div className="qs-sheet max-sm:-mx-5 max-sm:px-4">
      <table className="w-full table-fixed border-collapse">
        <caption className="pb-6 text-left">
          <span className="qs-h3 block font-extrabold">Sample class</span>
          Made-up students. Each number is how many mistakes of that kind they made.
        </caption>
        <thead>
          <tr className="border-b-2 border-[color:var(--ink)]">
            <th scope="col" className="w-[4.1rem] pb-2 text-left align-bottom font-semibold sm:w-32">Student</th>
            {KINDS.map((k, i) => (
              <th key={k} scope="col" className={`${head} ${i === SHARED ? 'bg-[color:var(--marker)]' : ''}`}><span className={upright}>{k}</span></th>
            ))}
            <th scope="col" className={head}><span className={upright}>Total</span></th>
          </tr>
        </thead>
        <tbody>
          {CLASS.map(([name, counts]) => (
            <tr key={name}>
              <th scope="row" className="border-b border-[color:var(--edge)] py-2.5 text-left font-semibold">{name}</th>
              {counts.map((n, i) => (
                <td key={KINDS[i]} className={`${cell} ${i === SHARED ? 'bg-[color:var(--marker)]' : ''} ${n > 2 ? 'font-extrabold' : ''}`}>{n}</td>
              ))}
              <td className={cell}>{sum(counts)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-extrabold">
            <th scope="row" className="py-3 text-left font-extrabold">Class</th>
            {totals.map((n, i) => (
              <td key={KINDS[i]} className={`border-l border-[color:var(--edge)] text-center tabular-nums ${i === SHARED ? 'bg-[color:var(--marker)]' : ''}`}>{n}</td>
            ))}
            <td className="border-l border-[color:var(--edge)] text-center tabular-nums">{sum(totals)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="qs-hand mt-6 grid gap-x-12 gap-y-3 text-2xl md:grid-cols-2">
        <p>Procedure: all six of them. Go over the steps in class.</p>
        <p>Concepts: only Dev. Sit down together.</p>
      </div>
    </div>
  );
}
