/**
 * The full privacy policy, shown at /privacy#policy. This is the only copy: docs/legal/privacy-policy.md holds the
 * open points. Every line must match what is deployed. Google reviews the Classroom section against its Limited Use
 * rules, so keep that section true to backend/birdbrains/classroom.py. Change UPDATED with any change of meaning.
 */
export const POLICY_UPDATED = 'December 30, 2026';
export const PRIVACY_EMAIL = 'feedback@quark.study';

/** A string is a paragraph, a list is bullets. `[text](address)` makes a link. */
export type PolicyPart = { id: string; title: string; body: (string | string[])[] };

export const POLICY: PolicyPart[] = [
  {
    id: 'policy-who',
    title: 'Who we are',
    body: [
      'Quark (quark.study) is a Boson product, run by Maalik Khaial in Ontario, Canada (“we”). It looks at a student’s schoolwork and explains where the mistakes came from. This policy says what we collect, why, where it is kept and how to delete it.',
    ],
  },
  {
    id: 'policy-collect',
    title: 'What we collect',
    body: [
      [
        '**Account details:** email address, display name, whether you are a student, parent or teacher, and a student’s grade and area. Passwords go to our sign-in provider and we never see them. If you sign in with Google, Microsoft, Canvas or Brightspace, we get your name and an account ID from them, and your email address where they share it.',
        '**Birth month and year:** students give these at sign-up. We check them once to see whether a parent is needed, and do not keep them.',
        '**Schoolwork:** the photos and files you upload. Location and device details are removed from photos. Names, emails and phone numbers on the page are blurred before the photo is saved or read, unless you turn that off for a photo you only want to save. PDF, Word and PowerPoint files are saved as you send them. No automatic check is perfect, so please keep personal details off the page.',
        '**What we make from it:** a typed copy of the work, which steps were right or wrong, scores, feedback, progress over time and practice worksheets.',
        '**Mood and effort signals:** on Premium and Max, an estimate of how a page felt, from signs such as cross-outs. It is not a diagnosis. On Free it is not kept.',
        '**Agreement:** when you agreed to the [Terms of Use](/terms), and which version.',
        '**Usage records:** how many checks an account used each month, its plan, and technical logs such as the time, type of request and errors.',
        '**Free months:** the code you used, and when your free month started and ends.',
        '**Payments:** Stripe handles card payments. We receive the plan, the payment status and a customer reference, never the card number.',
        '**Bug reports:** your message, the page you name, and screenshots you attach. Names in screenshots are not blurred, so please cover anything private.',
        '**How you found us:** the link that brought you here. The [FAQ](/faq#privacy) explains our cookies and lets you change your choice.',
      ],
      'We do not ask for home addresses, phone numbers or government ID numbers.',
    ],
  },
  {
    id: 'policy-google',
    title: 'Google Classroom and Google Drive data',
    body: [
      'Connecting Google Classroom is optional, and access is read-only. Quark never changes anything in Classroom or Drive.',
      [
        '**Teachers:** Quark reads the list of classes the teacher runs. For a class the teacher imports, it reads the students’ names, the assignments, and each student’s hand-in status and returned grade. When the teacher imports an assignment’s hand-ins, Quark downloads the photos and PDF files that students attached to it from Google Drive. It opens no other Drive files.',
        '**Students aged 13 or older:** Quark reads their own classes, assignments, instructions, rubrics and grades. It does not ask for Drive access.',
      ],
      'We use this information only to show the class to the teacher, to show students their own assignments, and to check the work they or their teacher chose to send. Hand-ins are blurred and checked like any other photo.',
      [
        'We do not use it for advertising, and we do not sell it.',
        'We do not use it to train or improve artificial intelligence models, ours or anyone else’s.',
        'Nobody at Quark reads it, unless the teacher or student asks us to, or we must for security or by law.',
        'We share it only with Google Cloud, which runs our service in Montréal, and with others only if the law requires it.',
      ],
      'Disconnecting Google Classroom ends our access and deletes the copied assignments, hand-in statuses and grades. Hand-in photos are deleted 90 days after import. The student list and the results of checked work stay until the teacher deletes their account, or asks us to remove them sooner. You can also remove Quark’s access in your [Google account](https://myaccount.google.com/permissions).',
      'Quark’s use and transfer to any other app of information received from Google APIs will adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.',
    ],
  },
  {
    id: 'policy-use',
    title: 'Why we use it',
    body: [
      [
        'To check work and make feedback, progress views and worksheets.',
        'To show a parent their own child’s results, and a teacher the class they brought in.',
        'To run, secure and fix the service, and to apply plan limits.',
      ],
      'We do not sell or rent personal information, show ads or build advertising profiles.',
    ],
  },
  {
    id: 'policy-ai',
    title: 'Artificial intelligence',
    body: [
      'Google’s Gemini models check the work through Google Cloud in Montréal. Pages are labelled with a random student code, not a name. Under Google Cloud’s terms, Google does not use this data to train its models, and we do not train models on it either. Results are automatic and can be wrong.',
    ],
  },
  {
    id: 'policy-children',
    title: 'Children under 13',
    body: [
      'A child under 13 cannot make their own Quark account. A parent or guardian makes an account, adds the child to it, and agrees to this policy for them. The child gets no email, password or sign-in with us, and cannot connect Google Classroom.',
      'For a child added this way we keep the first name or nickname the parent types, the grade, the schoolwork and its results, and a record that the parent agreed. The parent can see all of it, change the name and grade, and delete it at any time.',
      'If someone under 13 tries to sign up alone, we keep none of their details and ask them to get a parent. If you think a child under 13 has their own account, tell us and we will delete it.',
      'A teacher who brings a class into Quark must have their school’s permission to do so, including any parent consent the school needs.',
    ],
  },
  {
    id: 'policy-where',
    title: 'Where it is kept, and who helps us',
    body: [
      [
        '**Google Cloud, Montréal, Canada:** runs the service, stores work and results, finds and blurs personal details, and does the AI checks.',
        '**Google Firebase Authentication, United States:** sign-in, including email address, password check and IP address.',
        '**Google Firebase Hosting, worldwide:** delivers the website’s pages. No schoolwork is kept there.',
        '**Stripe, United States and other countries:** payments, for people who buy a plan.',
        '**Resend, United States:** sends the thank-you email after a purchase.',
      ],
      'They may use the information only to provide these services to us. We may also disclose information if the law requires it.',
    ],
  },
  {
    id: 'policy-keep',
    title: 'How long we keep it',
    body: [
      [
        '**Work in binders:** until you delete it, or for 30 days, 90 days or a year if you choose that.',
        '**Photos sent before binders arrived, and hand-ins a teacher imports:** 90 days.',
        '**Results, progress and worksheets:** while the account exists.',
        '**Bug reports:** while the account exists. Screenshots are deleted after 90 days.',
        '**Accounts:** until you delete them.',
      ],
      'Deleted information leaves the live service right away. Copies in Google’s own systems can take up to 180 days to clear.',
    ],
  },
  {
    id: 'policy-choices',
    title: 'Your choices',
    body: [
      [
        '**See and correct:** change your name and grade in [Settings](/account), or ask us for a copy of everything we hold. We prepare copies by hand.',
        '**Delete:** “Delete my data” in Settings removes the account and everything in it. A linked parent can do this for their child. A parent’s account takes with it the children added to it.',
        '**Withdraw consent:** stop using Quark and delete the account at any time.',
        '**Complain:** write to us first if you can. You can also contact the [Office of the Privacy Commissioner of Canada](https://www.priv.gc.ca).',
      ],
    ],
  },
  {
    id: 'policy-security',
    title: 'Security and changes',
    body: [
      'Information is encrypted in transit and at rest. Work opens only for the signed-in student, their linked parent, and a teacher who brought it in. If a breach creates a real risk of significant harm, we will tell the people affected and the Privacy Commissioner as the law requires.',
      'If we change this policy in a way that matters, we will tell account holders by email or on the site before the change takes effect.',
    ],
  },
  {
    id: 'policy-contact',
    title: 'Contact',
    body: [`Privacy questions and requests: Maalik Khaial, [${PRIVACY_EMAIL}](mailto:${PRIVACY_EMAIL}?subject=Privacy).`],
  },
];
