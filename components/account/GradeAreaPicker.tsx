'use client';

import { useId, useState } from 'react';
import { courseId, curriculaByRegion, findCurriculum, gradeSubjects, isGradable, parseCourse, type Curriculum } from '@/lib/curricula';

const select = 'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm';

/** The course Quark grades against for a grade: the first subject offered there, math where there is math. */
function courseFor(area: string, grade: string): string | null {
  const subject = gradeSubjects(area, grade).find((s) => isGradable(s.id));
  return subject ? courseId(area, grade, subject.id) : null;
}

const gradesOf = (c: Curriculum) => c.grades.filter((g) => courseFor(c.id, g.id));

/**
 * A student's area and grade. Subject is not asked: one account covers every subject.
 * Nothing is filled in for them, and `onChange` gives null until both are chosen.
 */
export default function GradeAreaPicker({ value, onChange }: { value: string | null; onChange: (course: string | null) => void }) {
  const uid = useId();
  const start = parseCourse(value);
  const [area, setArea] = useState(start?.curriculum.id ?? '');
  const [grade, setGrade] = useState(start?.grade.id ?? '');
  const grades = area ? gradesOf(findCurriculum(area)!) : [];

  const pickArea = (id: string) => {
    // Keep the same age-equivalent grade where the new area has one.
    const level = grades.find((g) => g.id === grade)?.level;
    const next = gradesOf(findCurriculum(id)!).find((g) => g.level === level)?.id ?? '';
    setArea(id);
    setGrade(next);
    onChange(next ? courseFor(id, next) : null);
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor={`${uid}-area`} className="block text-sm font-medium text-slate-700">Area or curriculum</label>
        <select id={`${uid}-area`} required value={area} onChange={(e) => pickArea(e.target.value)} className={select}>
          <option value="" disabled>Choose one</option>
          {curriculaByRegion().map(([region, list]) => {
            const usable = list.filter((c) => gradesOf(c).length > 0);
            return usable.length > 0 && (
              <optgroup key={region} label={region}>
                {usable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </optgroup>
            );
          })}
        </select>
      </div>
      <div>
        <label htmlFor={`${uid}-grade`} className="block text-sm font-medium text-slate-700">Grade</label>
        <select id={`${uid}-grade`} required disabled={!area} value={grade}
          onChange={(e) => { setGrade(e.target.value); onChange(courseFor(area, e.target.value)); }} className={select}>
          <option value="" disabled>{area ? 'Choose one' : 'Choose an area first'}</option>
          {grades.map((g) => <option key={g.id} value={g.id}>{g.stage ? `${g.label} · ${g.stage}` : g.label}</option>)}
        </select>
      </div>
    </div>
  );
}
