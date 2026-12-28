'use client';

import CourseSetting from '@/components/account/CourseSetting';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { LinkedStudent } from '@/types/birdBrains';

/** The grade of a child this parent added, who has no Settings page of their own. */
export default function ManagedChildGrade({ child }: { child: LinkedStudent }) {
  const { getToken } = useSession();
  return (
    <div className="mt-2">
      <CourseSetting live course={child.course ?? null} name={child.name}
        save={async (course) => { await api.updateChild(await getToken(), child.studentId, child.name, course); }} />
    </div>
  );
}
