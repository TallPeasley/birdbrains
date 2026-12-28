/**
 * Questions for /faq. Answers are plain text so the same words go into the page and into
 * its FAQPage structured data. Every privacy answer must match app/privacy/page.tsx,
 * docs/legal/privacy-policy.md and what lib/attribution.ts and CookieConsent actually do;
 * every accessibility answer must match what the site does today. Change them together.
 */
export type FaqItem = { q: string; a: string[]; link?: { href: string; label: string }; widget?: 'cookie-choice' };
export type FaqGroup = { id: string; title: string; sub: string; items: FaqItem[] };

export const FAQ: FaqGroup[] = [
  {
    id: 'privacy',
    title: 'Privacy',
    sub: 'Photos, cookies and your data. The privacy page has the full photo journey.',
    items: [
      {
        q: 'What does Quark collect?',
        a: [
          'As little as it can: an account (email, display name, student or parent, and a student’s age group and course or grade), the schoolwork you upload, and the results made from it.',
          'Quark does not ask for home addresses, phone numbers, government ID numbers or payment card numbers. Card payments are handled by Stripe, and Quark only receives the plan and payment status.',
        ],
        link: { href: '/privacy', label: 'Read what happens to a photo' },
      },
      {
        q: 'Are names on the page hidden?',
        a: [
          'Yes. Before a photo is saved or read, location and camera details are removed from the file, and names, emails and phone numbers written on the page are blurred. You can turn the blur off for photos you only want to save; photos sent to be checked are always blurred. A page you have checked is then read under a random student code, never a name.',
          'No automatic check is perfect, so please keep personal details out of the working area of the page. PDF, Word and PowerPoint files are saved exactly as you send them, with no blurring.',
        ],
      },
      {
        q: 'Where is my information kept, and for how long?',
        a: [
          'Your work, results and the analysis are stored and processed in Canada (Montréal). Sign-in is handled by Google Firebase Authentication, which may process account details outside Canada.',
          'As long as you choose. Work stays in your binders until you delete it, or you can pick 30 days, 90 days or a year, and Quark deletes it the night that runs out. Photos sent before binders arrived, and hand-ins a teacher imports, are deleted after 90 days. Results and progress stay while the account exists.',
        ],
      },
      {
        q: 'Is my child’s work used to train AI?',
        a: [
          'No. The analysis runs on Google’s Gemini models through Google Cloud in Montréal, and under Google Cloud’s terms Google does not use this data to train its models. Photos are marked only after names are blurred.',
        ],
      },
      {
        q: 'What cookies does Quark use?',
        a: [
          'Quark has no ads, no advertising trackers and no third-party analytics. The first time you visit, a notice asks whether Quark may keep a cookie that remembers which link or invite brought you here.',
          'If you choose “Allow”, Quark keeps first-party cookies: where you came from (for up to 180 days) and a random visitor id (for up to a year), and counts one anonymous visit a day. They hold no name or email. If you choose “No thanks”, Quark keeps one small cookie that only remembers that choice, for up to a year, so we do not ask again.',
          'If you arrive on a tagged link, such as a partner’s or an article’s link to Quark, that arrival is counted either way with only the link’s tags, the linking website and the page opened: no cookie, visitor id or IP address. Staying signed in uses your browser’s own storage, which the site needs to work. Once you sign in, one more small cookie remembers for up to a year that this browser has had an account, so the Dashboard button can put “Log in” first. It doesn’t say who you are, and deleting your account removes it.',
        ],
      },
      {
        q: 'Can I change my cookie choice?',
        a: ['Yes, at any time, with the buttons just below. Choosing “No thanks” removes the visit cookies straight away.'],
        widget: 'cookie-choice',
      },
      {
        q: 'How do I delete my data or get a copy of it?',
        a: [
          '“Delete my data” in Settings removes a student’s photos, saved files, results, progress, worksheets and account. A linked parent can do this for their child.',
          'To ask for a copy of everything we hold about you, send us a message with the form at the bottom of this page. Copies are prepared by hand for now.',
        ],
        link: { href: '/account', label: 'Open Settings' },
      },
      {
        q: 'Who can see a student’s photos and results?',
        a: [
          'Only the signed-in student and their linked parent. If a teacher brings in class work from Google Classroom, that teacher sees the results for their own class. Each family’s and each school’s records are kept separate, and everything is encrypted in transit and at rest.',
        ],
      },
      {
        q: 'Is Quark for children under 13?',
        a: [
          'Yes, with a parent or guardian. Quark covers kindergarten to Grade 12. Students choose their age group when they sign up. If they are under 13, nothing can be uploaded or opened until a parent or guardian approves the account from their own Quark account. An account nobody approves is deleted after 30 days. Accounts made before this step was added were not asked. A parent or guardian can ask to see or delete their child’s information at any time.',
        ],
      },
    ],
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    sub: 'What works today, what does not yet, and how to tell us.',
    items: [
      {
        q: 'Can I use Quark with a keyboard?',
        a: [
          'Yes. Every page starts with a “Skip to main content” link, links and buttons show a visible focus ring, and menus and switches can be reached with Tab and used with Enter or Space.',
        ],
      },
      {
        q: 'Does the site respect reduced motion and zoom?',
        a: [
          'Yes. If your device is set to reduce motion, the scrolling and fade-in effects are turned off and everything appears in its finished place. Text grows with your browser’s zoom, and the layout reflows on narrow screens and phones.',
        ],
      },
      {
        q: 'Does it work with a screen reader?',
        a: [
          'Pages, headings, buttons and forms are labelled for screen readers. One known gap: math in results (fractions and equations) is drawn visually and is not yet read out well by screen readers. We are working on it.',
          'If you use a screen reader, magnifier or switch device and something is hard to use, please tell us with the form below. Accessibility reports are read first.',
        ],
      },
      {
        q: 'I can’t take a clear photo. What can I do?',
        a: [
          'You can upload from a phone by scanning the QR code on the upload screen, or choose a picture already on your computer. Quark reads handwriting as it is, so the page does not need to be neat, only in focus and well lit.',
        ],
      },
      {
        q: 'Is Quark checked against an accessibility standard?',
        a: [
          'We aim to meet WCAG 2.1 level AA but have not had a formal audit yet, so we do not claim full conformance. Reports from people who use assistive technology are the fastest way for us to find and fix problems.',
        ],
      },
    ],
  },
  {
    id: 'general',
    title: 'General',
    sub: 'Accounts, plans and how results work.',
    items: [
      {
        q: 'What does Quark do?',
        a: [
          'Quark gives you one binder per subject for all your schoolwork, and keeps it as you move from grade to grade. Save anything you like. The binder builds itself: send a photo of your homework and Quark works out the subject, names the page, solves each question, finds the line that went wrong, says what kind of mistake it was and files it. It covers math, the sciences, English, and history, geography and civics, from kindergarten to Grade 12. For math it also makes a practice worksheet.',
        ],
        link: { href: '/how-it-works', label: 'Try it with sample work' },
      },
      {
        q: 'Can results be wrong?',
        a: [
          'Yes. Results are made automatically and can be wrong, especially with messy photos or unusual methods. Treat them as a second opinion, not a final mark. If a result looks wrong, tell us with the form below.',
        ],
      },
      {
        q: 'How much does it cost?',
        a: ['Binders are free and saving is unlimited. Only AI homework checks are limited: 10 a month on Free, unlimited on Premium and Max, which also add more features. Paid plans can be cancelled any time from your account page.'],
        link: { href: '/plans', label: 'See plans' },
      },
      {
        q: 'How do parents and students link accounts?',
        a: ['A student shares a link code from their account, and the parent enters it in theirs. The parent can then see that student’s results and progress.'],
        link: { href: '/families', label: 'More for students and parents' },
      },
      {
        q: 'Can teachers use Quark with a class?',
        a: ['Yes. Students join with a class code, and the Max plan adds class patterns and reports. Max teachers can also ask to test importing hand-ins from Google Classroom, which is in beta with limited places. Google doesn’t let Quark send scores back to Classroom. Canvas and Brightspace are coming soon.'],
        link: { href: '/schools', label: 'More for teachers and schools' },
      },
    ],
  },
];

/** Topics offered in the feedback form. */
export const FEEDBACK_TOPICS = ['Privacy', 'Accessibility', 'A result looks wrong', 'Something is broken', 'An idea', 'Something else'] as const;
