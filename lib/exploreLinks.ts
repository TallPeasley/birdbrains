import { BookOpen, GraduationCap, HelpCircle, School, ShieldCheck, Sparkles, PlayCircle, type LucideIcon } from 'lucide-react';

/** The site's detail pages, shown as a link grid on the home page and at the foot of each one. */
export const EXPLORE: { href: string; title: string; body: string; icon: LucideIcon }[] = [
  { href: '/how-it-works', title: 'Try it with a sample quiz', body: 'Click through the real student and parent screens. No account needed.', icon: PlayCircle },
  { href: '/subjects', title: 'Subjects and curricula', body: 'What is graded today, what comes next, and the curricula you can pick.', icon: BookOpen },
  { href: '/families', title: 'For students and parents', body: 'The student portal, worksheets, textbook help and the parent view.', icon: GraduationCap },
  { href: '/schools', title: 'For teachers and schools', body: 'Class patterns, reports and Google Classroom, Canvas and Brightspace.', icon: School },
  { href: '/privacy', title: 'Privacy and safety', body: 'What happens to a photo, where it is kept and how to delete it.', icon: ShieldCheck },
  { href: '/faq', title: 'Questions and feedback', body: 'Privacy, cookies and accessibility answers, and a way to reach us.', icon: HelpCircle },
  { href: '/plans', title: 'Plans', body: 'Free for 10 uploads a month. Premium and Max add more.', icon: Sparkles },
];
