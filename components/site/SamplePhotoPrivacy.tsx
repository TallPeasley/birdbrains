import type { ReactNode } from 'react';

/** One homework page twice: as it is sent, and as Quark reads it. Wording must match docs/legal/privacy-policy.md. */
export default function SamplePhotoPrivacy() {
  return (
    <figure>
      <div className="grid gap-10 md:grid-cols-2 md:gap-8 lg:gap-16">
        <Page title="What you send" name="Sam Rivera" details={[['Photo file', 'Location and camera details attached']]} />
        <Page
          title="What Quark reads"
          name={<><span aria-hidden className="inline-block select-none blur-[7px]">Sam Rivera</span><span className="sr-only">blurred</span></>}
          details={[['Photo file', 'Location and camera details removed'], ['Read under', <span key="c" className="font-bold">Student code 7K2F9Q</span>]]}
        />
      </div>
      <figcaption className="qs-body mt-8">
        Sample page with a made-up student and code. The name is blurred and the page goes by a code instead. The math stays as it was written.
      </figcaption>
    </figure>
  );
}

function Page({ title, name, details }: { title: string; name: ReactNode; details: [string, ReactNode][] }) {
  return (
    <div className="flex flex-col">
      <h3 className="qs-h3">{title}</h3>
      <div className="qs-sheet qs-pad mt-4 !bg-white">
        <p className="flex items-baseline gap-3 border-b-2 border-[color:var(--ink)] pb-1">
          <span className="font-semibold">Name</span>
          <span className="qs-hand text-2xl">{name}</span>
        </p>
        <div className="qs-hand qs-hand-lg mt-6">
          <p>2(x + 4) = 18</p>
          <p>2x + 8 = 18</p>
          <p>2x = 10</p>
          <p>x = 5</p>
        </div>
      </div>
      <dl className="mt-5">
        {details.map(([k, v]) => (
          <div key={k} className="grid gap-x-4 py-1 min-[360px]:grid-cols-[6.5rem_1fr]">
            <dt className="font-semibold">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
