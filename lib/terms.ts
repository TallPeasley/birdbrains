import { PRIVACY_EMAIL, type PolicyPart } from '@/lib/privacyPolicy';

/**
 * The Terms of Use shown at /terms. This is the only copy. Every line must match what Quark does today.
 * When the meaning changes, change TERMS_VERSION here and in backend/birdbrains/api.py (a test checks they match).
 */
export const TERMS_VERSION = '2026-12-30';

export const TERMS: PolicyPart[] = [
  { id: 'terms-agreement', title: 'Who this is between', body: [
    'These terms are an agreement between you and Maalik Khaial, who runs Quark, a Boson product, in Ontario, Canada (“we”). You agree to them when you make an account.',
    'If you are under 18, read them with a parent or guardian and make sure they agree.',
  ] },
  { id: 'terms-what', title: 'What Quark is', body: [
    'Quark is a study aid. It keeps schoolwork in binders, checks photos of homework, shows where a mistake was made, and makes practice worksheets for math.',
    'It is not a teacher, a tutor or an official assessment, and it does not replace them.',
  ] },
  { id: 'terms-results', title: 'Results can be wrong', body: [
    'Results are made by artificial intelligence. It can misread handwriting, mark a correct step wrong, or miss a mistake.',
    [
      'Scores and level forecasts are for practice. They are not grades.',
      'Quark is not connected to or endorsed by EQAO, any school board or any ministry of education.',
      'Mood and effort signals are guesses from how a page looks. They are not a medical or psychological assessment.',
      'Don’t rely on Quark alone for a decision about marks, placement or a student’s wellbeing.',
    ],
  ] },
  { id: 'terms-accounts', title: 'Your account', body: [
    [
      'Give true information, including when you were born, and keep your password to yourself.',
      'Parent and teacher accounts are for people 18 or older.',
      'You are responsible for what is done with your account. Tell us if you think someone else has used it.',
    ],
  ] },
  { id: 'terms-under-13', title: 'Children under 13', body: [
    'A child under 13 can’t make their own account. A parent or guardian makes one, adds the child to it, and agrees to these terms for them. They can take that back at any time by deleting the child’s data.',
  ] },
  { id: 'terms-uploads', title: 'What you upload', body: [
    'Your work stays yours. You allow us to store and process it only to run Quark for you, as the [privacy policy](/privacy#policy) explains.',
    [
      'Upload only schoolwork that is yours or your child’s, or that you have permission to upload.',
      'Don’t upload pictures of people, other people’s private information, or anything unlawful or abusive.',
    ],
  ] },
  { id: 'terms-fair-use', title: 'Fair use', body: [
    'Please don’t:',
    [
      'use Quark to cheat on a graded test, exam or assignment;',
      'try to break it, overload it, or get around its security or limits;',
      'copy or resell it, or use it to build a competing product.',
    ],
    'We may suspend or close an account that does.',
  ] },
  { id: 'terms-teachers', title: 'Teachers and schools', body: [
    'If you bring students’ work or class lists into Quark, you confirm that your school allows it and that any consent it needs from families has been given.',
  ] },
  { id: 'terms-plans', title: 'Plans and payment', body: [
    'Saving work is free. The [Plans page](/plans) lists what each plan includes, how many AI checks come with Free, and the current prices in Canadian dollars. Tax may be added at checkout, where you see the full amount before you pay.',
    [
      'Paid plans renew every month, and Stripe charges your card, until you cancel.',
      'You can cancel any time from [your account page](/account). You keep the plan until the end of the month you paid for.',
      'If you switch between paid plans, the charge is adjusted for the rest of the month.',
      'We don’t refund part of a month, unless we made a billing mistake or the law says we must.',
      'Deleting your account ends a paid plan right away.',
    ],
    'Sometimes we give out codes for a free month of Premium. It lasts 30 days, one per account, and we ask for no card. Nothing is charged when it ends: the account goes back to Free. Each code works for a limited number of people and we can stop a code at any time, but a month that has started runs to its end.',
    'Someone under 18 needs a parent or guardian’s permission to buy a plan. We will tell you before a price goes up or a paid plan loses something.',
  ] },
  { id: 'terms-privacy', title: 'Privacy', body: [
    'The [privacy policy](/privacy#policy) explains what we collect, where it is kept and how to delete it.',
  ] },
  { id: 'terms-ours', title: 'What belongs to us', body: [
    'The Quark software, design and name are ours. Worksheets made for you are yours to print and use for studying or for your own teaching.',
  ] },
  { id: 'terms-ending', title: 'Changes and ending', body: [
    'We try to keep Quark running, but we can’t promise it will always be available or free of errors. We may change or stop a feature.',
    'You can stop using Quark and delete your account at any time. We may close an account that breaks these terms.',
    'If we change these terms in a way that matters, we will tell account holders before the change takes effect.',
  ] },
  { id: 'terms-limits', title: 'Limits on what we owe', body: [
    'Quark is provided as it is. As far as the law allows, we make no guarantee that it is accurate or right for a particular purpose, and we are not responsible for indirect losses.',
    'The most we would owe you is what you paid us in the 12 months before the claim, or $50 CAD if you paid nothing.',
    'Nothing here takes away rights that consumer protection law gives you.',
  ] },
  { id: 'terms-law', title: 'Which law applies', body: [
    'The laws of Ontario, and the laws of Canada that apply there, cover these terms. If the consumer law where you live gives you more protection, you keep it.',
  ] },
  { id: 'terms-contact', title: 'Contact', body: [
    `Maalik Khaial, [${PRIVACY_EMAIL}](mailto:${PRIVACY_EMAIL}?subject=Terms).`,
  ] },
];
