'use client';

import { useEffect, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { courseLabel } from '@/lib/curricula';
import type { ClassroomClass, ClassroomCourse, ClassroomGrade, GradeCourse } from '@/types/birdBrains';

const DEMO_CLASS: ClassroomClass = {
  courseId: 'demo_mpm2d',
  name: 'MPM2D · Principles of Mathematics',
  section: 'Period 2',
  course: 'MPM2D',
  importedAt: '2026-12-01T14:00:00Z',
  work: [
    { id: 'demo_w1', title: 'Quadratics Factoring Check-In', maxPoints: 20, dueDate: '2026-11-20' },
    { id: 'demo_w2', title: 'Linear Systems Exit Ticket', maxPoints: 10, dueDate: '2026-11-27' },
  ],
  students: [
    {
      studentId: 'stu_demo_1',
      name: 'Ana Silva',
      grades: [
        { workId: 'demo_w1', state: 'RETURNED', assignedGrade: 17, late: false },
        { workId: 'demo_w2', state: 'TURNED_IN', assignedGrade: null, late: false },
      ],
    },
    {
      studentId: 'stu_demo_2',
      name: 'Ben Okoro',
      grades: [
        { workId: 'demo_w1', state: 'RETURNED', assignedGrade: 14, late: true },
        { workId: 'demo_w2', state: 'CREATED', assignedGrade: null, late: false },
      ],
    },
  ],
};

function cell(g: ClassroomGrade | undefined, maxPoints?: number | null): string {
  if (!g) return '–';
  if (g.assignedGrade !== null) return `${g.assignedGrade}${maxPoints ? ` / ${maxPoints}` : ''}`;
  if (g.state === 'TURNED_IN') return 'Handed in';
  if (g.state === 'RETURNED') return 'Returned';
  return 'Not handed in';
}

/**
 * Whole classes copied from Google Classroom: every student, every assignment, and the
 * status and grade of each. A copy as of the last import, so it can be brought up to date.
 */
export default function ClassroomGradebook({
  selected,
  course,
  errText,
  onImported,
}: {
  /** The Classroom class picked above; null when Google Classroom is not connected. */
  selected: ClassroomCourse | null;
  course: GradeCourse;
  errText: (err: unknown) => string;
  onImported: () => Promise<void>;
}) {
  const { live, getToken } = useSession();
  const [classes, setClasses] = useState<ClassroomClass[]>([]);
  const [openId, setOpenId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    void (async () => {
      try {
        const rows = await api.classroomClasses(await getToken());
        if (!cancelled) setClasses(rows);
      } catch (err) {
        if (!cancelled) setError(errText(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [live, getToken, errText]);

  const shown = classes.find((c) => c.courseId === openId) ?? classes.find((c) => c.courseId === selected?.id) ?? classes[0];
  const already = classes.some((c) => c.courseId === selected?.id);

  const importClass = async () => {
    if (!selected) return;
    setError('');
    if (!live) {
      setClasses([{ ...DEMO_CLASS, courseId: selected.id, name: selected.name, section: selected.section }]);
      setOpenId(selected.id);
      return;
    }
    setBusy(true);
    try {
      const got = await api.classroomImportClass(await getToken(), selected.id, course);
      setClasses((prev) => [...prev.filter((c) => c.courseId !== got.courseId), got].sort((a, b) => a.name.localeCompare(b.name)));
      setOpenId(got.courseId);
      await onImported();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  if (!selected && classes.length === 0) return null;

  return (
    <section className="card space-y-4 p-6" aria-labelledby="classroom-gradebook-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="classroom-gradebook-heading" className="text-lg font-semibold text-slate-900">
            Google Classroom classes
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Bring in a whole class at once: its students, assignments, who handed in, and the grades you returned.
            Disconnecting Google Classroom deletes these grades from Quark.
          </p>
        </div>
        {selected && (
          <button type="button" disabled={busy} onClick={() => void importClass()} className="btn btn-primary btn-sm">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
            {already ? 'Update' : 'Import'} {selected.name}
          </button>
        )}
      </div>

      {selected && !already && (
        <p className="text-xs text-slate-500">
          Students will be added as {courseLabel(course, course)}. Change it under “Students’ course” above.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      {shown && (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            {classes.length > 1 ? (
              <select
                aria-label="Imported class"
                value={shown.courseId}
                onChange={(e) => setOpenId(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.name}
                    {c.section ? ` (${c.section})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-medium text-slate-900">
                {shown.name}
                {shown.section ? ` (${shown.section})` : ''}
              </span>
            )}
            <span>
              {shown.students.length} students · {shown.work.length} assignments · as of{' '}
              {new Date(shown.importedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          </div>
          {shown.work.length === 0 || shown.students.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              This class has no {shown.students.length === 0 ? 'students' : 'assignments'} in Google Classroom yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label={`Grades for ${shown.name}`}>
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th scope="col" className="sticky left-0 bg-slate-50 px-3 py-2 font-semibold">
                      Student
                    </th>
                    {shown.work.map((w) => (
                      <th key={w.id} scope="col" className="min-w-36 px-3 py-2 font-semibold">
                        {w.title}
                        {w.dueDate && <span className="block font-normal text-slate-500">Due {w.dueDate}</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shown.students.map((s) => (
                    <tr key={s.studentId}>
                      <th scope="row" className="sticky left-0 whitespace-nowrap bg-white px-3 py-2 font-medium text-slate-900">
                        {s.name}
                      </th>
                      {shown.work.map((w) => {
                        const g = s.grades.find((x) => x.workId === w.id);
                        return (
                          <td key={w.id} className="whitespace-nowrap px-3 py-2 text-slate-700">
                            {cell(g, w.maxPoints)}
                            {g?.late && <span className="ml-1.5 text-xs text-amber-700">Late</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
