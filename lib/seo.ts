import type { Metadata } from 'next';

/** Main address. Keep in step with metadataBase in app/layout.tsx, public/robots.txt and public/sitemap.xml. */
export const SITE_URL = 'https://quark.study';

export const SITE_DESCRIPTION =
  'Step-by-step mistake diagnostics on six pillars and three-stage practice worksheets for students, parents and teachers. Pick your curriculum and grade: math is graded from kindergarten to Grade 12, with sciences, English and history on the way.';

/**
 * Metadata for signed-in screens (dashboards, account, uploads). They show nothing useful to a
 * search engine without an account, so they stay out of results. Links on them are still followed.
 * canonical: null drops the root layout's canonical ("/"), which would otherwise be inherited.
 */
export function appPage(title: string): Metadata {
  return { title, robots: { index: false, follow: true }, alternates: { canonical: null } };
}

/** schema.org data for the home page: who makes Quark, the site, and the app with its plans. */
export function homeJsonLd(faq: [q: string, a: string][]) {
  const org = { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: 'Boson', url: SITE_URL, logo: `${SITE_URL}/icons/icon-512.png` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: 'Quark', publisher: { '@id': org['@id'] }, inLanguage: 'en' },
      {
        '@type': 'WebApplication',
        name: 'Quark',
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Web, iOS, Android',
        image: `${SITE_URL}/opengraph-image`,
        publisher: { '@id': org['@id'] },
        audience: { '@type': 'EducationalAudience', educationalRole: ['student', 'parent', 'teacher'] },
        offers: [
          { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'CAD' },
          { '@type': 'Offer', name: 'Premium', price: '15', priceCurrency: 'CAD', category: 'subscription' },
          { '@type': 'Offer', name: 'Max', price: '29', priceCurrency: 'CAD', category: 'subscription' },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };
}
