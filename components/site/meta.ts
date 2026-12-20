/** Title, description and link-preview data for a public page. */
export function pageMeta(path: string, title: string, description: string) {
  return {
    title: `${title} · Quark`,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: 'Quark by Boson', title: `${title} · Quark`, description, url: path },
  };
}
