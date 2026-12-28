/**
 * The Terms of Use shown at /terms. This is the only copy. Every line must match what Quark does today.
 * When the meaning changes, change TERMS_VERSION here and in backend/birdbrains/api.py (a test checks they match).
 */
export const TERMS_VERSION = '2026-12-28';

/** Left empty until Maalik gives them. The page marks what is missing, and must not go live like that. */
export const LEGAL_NAME = '';
export const MAILING_ADDRESS = '';
export const CONTACT_EMAIL = 'feedback@quark.study';

const who = LEGAL_NAME || '[business name to add]';
const where = MAILING_ADDRESS || '[mailing address to add]';

export interface TermsSection { id: string; title: string; body: (string | string[])[] }

/** A string is a paragraph; a list of strings is a bulleted list. */
export const TERMS: TermsSection[] = [
  { id: 'agreement', title: 'Who this is between', body: [
    `These terms are an agreement between you and ${who} (“Quark”, “we”). You agree to them when you make an account.`,
    'If you are 13 to 17, read them with a parent or guardian and make sure they agree. If you are under 13, a parent or guardian has to agree for you.',
  ] },
  { id: 'what', title: 'What Quark is', body: [
    'Quark is a study aid. It keeps schoolwork in binders, checks photos of homework, shows where a mistake was made, and makes practice worksheets for math.',
    'It is not a teacher, a tutor or an official assessment, and it does not replace them.',
  ] },
  { id: 'results', title: 'Results can be wrong', body: [
    'Results are made by artificial intelligence. It can misread handwriting, mark a correct step wrong, or miss a mistake.',
    [
      'Scores and level forecasts are for practice. They are not grades.',
      'Quark is not connected to or endorsed by EQAO, any school board or any ministry of education.',
      'Mood and effort signals are guesses from how a page looks. They are not a medical or psychological assessment.',
      'Don’t rely on Quark alone for a decision about marks, placement or a student’s wellbeing.',
    ],
  ] },
  { id: 'accounts', title: 'Your account', body: [
    [
      'Give true information, including your age group, and keep your password to yourself.',
      'Each student has their own account.',
      'Parent and teacher accounts are for people 18 or older.',
      'You are responsible for what is done with your account. Tell us if you think someone else has used it.',
    ],
  ] },
  { id: 'under-13', title: 'Students under 13', body: [
    'A student under 13 can start an account, but nothing can be uploaded or opened until a parent or guardian approves it. They do that from their own Quark account, with the code the student is shown.',
    'By approving, the parent or guardian agrees to these terms for the student and consents to Quark keeping and checking the student’s schoolwork. They can take that back at any time by deleting the student’s data.',
    'An account that nobody approves is deleted after 30 days.',
  ] },
  { id: 'uploads', title: 'What you upload', body: [
    'Your work stays yours. You allow us to store and process it only to run Quark for you, as the privacy page explains.',
    [
      'Upload only schoolwork that is yours or your child’s, or that you have permission to upload.',
      'Don’t upload pictures of people, other people’s private information, or anything unlawful or abusive.',
    ],
  ] },
  { id: 'fair-use', title: 'Fair use', body: [
    'Please don’t:',
    [
      'use Quark to cheat on a graded test, exam or assignment;',
      'try to break it, overload it, or get around its security or limits;',
      'copy or resell it, or use it to build a competing product.',
    ],
    'We may suspend or close an account that does.',
  ] },
  { id: 'teachers', title: 'Teachers and schools', body: [
    'If you bring students’ work or class lists into Quark, you confirm that your school allows it and that any consent it needs from families has been given.',
  ] },
  { id: 'plans', title: 'Plans and payment', body: [
    'Saving work is free. The Plans page lists what each plan includes, how many AI checks come with Free, and the current prices in Canadian dollars. Tax may be added at checkout, where you see the full amount before you pay.',
    [
      'Paid plans renew every month, and Stripe charges your card, until you cancel.',
      'You can cancel any time from your account page. You keep the plan until the end of the month you paid for.',
      'If you switch between paid plans, the charge is adjusted for the rest of the month.',
      'We don’t refund part of a month, unless we made a billing mistake or the law says we must.',
      'Deleting your account ends a paid plan right away.',
    ],
    'Someone under 18 needs a parent or guardian’s permission to buy a plan. We will tell you before a price goes up or a paid plan loses something.',
  ] },
  { id: 'privacy', title: 'Privacy', body: [
    'The privacy page explains what we collect, where it is kept and how to delete it.',
  ] },
  { id: 'ours', title: 'What belongs to us', body: [
    'The Quark software, design and name are ours. Worksheets made for you are yours to print and use for studying or for your own teaching.',
  ] },
  { id: 'ending', title: 'Changes and ending', body: [
    'We try to keep Quark running, but we can’t promise it will always be available or free of errors. We may change or stop a feature.',
    'You can stop using Quark and delete your account at any time. We may close an account that breaks these terms.',
    'If we change these terms in a way that matters, we will tell account holders before the change takes effect.',
  ] },
  { id: 'limits', title: 'Limits on what we owe', body: [
    'Quark is provided as it is. As far as the law allows, we make no guarantee that it is accurate or right for a particular purpose, and we are not responsible for indirect losses.',
    'The most we would owe you is what you paid us in the 12 months before the claim, or $50 CAD if you paid nothing.',
    'Nothing here takes away rights that consumer protection law gives you.',
  ] },
  { id: 'law', title: 'Which law applies', body: [
    'The laws of Ontario, and the laws of Canada that apply there, cover these terms. If the consumer law where you live gives you more protection, you keep it.',
  ] },
  { id: 'contact', title: 'Contact', body: [
    `${who}, ${where}. Email ${CONTACT_EMAIL}.`,
  ] },
];
