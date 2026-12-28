import { appPage } from '@/lib/seo';
import ClassroomReturn from '@/components/ClassroomReturn';

export const metadata = { ...appPage('Connecting Google Classroom · Quark'), referrer: 'no-referrer' as const };

/** Google sends people back here after they allow Classroom access, because Google only accepts domains we own. */
export default function ClassroomCallbackPage() {
  return <ClassroomReturn />;
}
