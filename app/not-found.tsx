import Link from 'next/link';
import SiteShell from '@/components/site/SiteShell';

// Next already marks the 404 page noindex.
export const metadata = { title: 'Page not found · Quark', alternates: { canonical: null } };

export default function NotFound() {
  return (
    <SiteShell>
      <section className="qs-pad grid min-h-[70vh] items-center py-20">
        <div className="qs-wrap">
          <h1 className="qs-h1 max-w-[10em]">This page is missing.</h1>
          <p className="qs-lede mt-6">The address is wrong or the page has moved.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/" className="qs-btn">Go to the home page</Link>
            <Link href="/plans" className="qs-link py-2">See plans</Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
