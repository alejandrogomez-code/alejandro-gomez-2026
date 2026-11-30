'use client';

import { addDays, parseDate, toDateString } from '@/lib/calculations/dates';
import { cn } from '@/lib/utils';

const LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** Tira de la semana actual con las tareas de cada día y los días con reflexiones. */
export function WeekStrip({
  weekStart,
  today,
  taskCountByDay,
  reflectionDays,
}: {
  weekStart: Date;
  today: string;
  taskCountByDay: Map<string, number>;
  reflectionDays: Set<string>;
}) {
  return (
    <section aria-label="Semana" className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {LABELS.map((label, index) => {
        const day = toDateString(addDays(weekStart, index));
        const isToday = day === today;
        const count = taskCountByDay.get(day) ?? 0;
        return (
          <div
            key={day}
            aria-current={isToday ? 'date' : undefined}
            className={cn(
              'relative flex flex-col items-center rounded-2xl px-1 py-2.5 text-center',
              isToday ? 'bg-brand-500 text-white' : 'bg-white shadow-card dark:bg-sand-900',
            )}
          >
            <span className={cn('text-[11px] font-semibold', isToday ? 'text-white/85' : 'text-sand-500')}>{label}</span>
            <span className="tabular text-lg font-extrabold leading-tight">{parseDate(day).getDate()}</span>
            <span className={cn('hidden text-[11px] sm:block', isToday ? 'text-white/85' : 'text-sand-500')}>
              {count > 0 ? `${count} ${count === 1 ? 'tarea' : 'tareas'}` : '—'}
            </span>
            {reflectionDays.has(day) ? (
              <span
                className={cn('absolute right-2 top-2 h-1.5 w-1.5 rounded-full', isToday ? 'bg-white' : 'bg-rose-500')}
                aria-label="Con reflexiones"
              />
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
