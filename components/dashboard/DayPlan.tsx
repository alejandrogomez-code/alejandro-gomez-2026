'use client';

import Link from 'next/link';
import { Check, Moon, Sun, Sunrise } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { DueBadge } from '@/components/agenda/DueBadge';
import { ACCENTS } from '@/lib/accents';
import { AREAS } from '@/lib/areas';
import { cn } from '@/lib/utils';
import type { DayPart, Task } from '@/types/database';

const PARTS: { key: DayPart; label: string; short: string; icon: LucideIcon }[] = [
  { key: 'manana', label: 'Mañana', short: 'M', icon: Sunrise },
  { key: 'tarde', label: 'Tarde', short: 'T', icon: Sun },
  { key: 'noche', label: 'Noche', short: 'N', icon: Moon },
];

function MoveButtons({ task, onMove }: { task: Task; onMove: (task: Task, part: DayPart | null) => void }) {
  return (
    <div className="flex shrink-0 gap-0.5" role="group" aria-label={`Momento del día de "${task.title}"`}>
      {PARTS.map((part) => {
        const active = task.day_part === part.key;
        return (
          <button
            key={part.key}
            type="button"
            onClick={() => onMove(task, active ? null : part.key)}
            aria-pressed={active}
            aria-label={active ? `Quitar de ${part.label}` : `Pasar a ${part.label}`}
            title={part.label}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition',
              active
                ? 'bg-brand-500 text-white'
                : 'text-sand-500 hover:bg-sand-100 hover:text-sand-900 dark:hover:bg-sand-800',
            )}
          >
            {part.short}
          </button>
        );
      })}
    </div>
  );
}

function TaskItem({
  task,
  today,
  onDone,
  onMove,
}: {
  task: Task;
  today: string;
  onDone: (task: Task) => void;
  onMove: (task: Task, part: DayPart | null) => void;
}) {
  const meta = AREAS[task.area];
  return (
    <li className="group flex items-center gap-2.5 rounded-2xl px-2 py-2 hover:bg-sand-50 dark:hover:bg-sand-800/50">
      <button
        type="button"
        onClick={() => onDone(task)}
        aria-label={`Marcar "${task.title}" como hecho`}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-sand-300 bg-white text-transparent transition hover:border-brand-500 hover:text-brand-500 dark:bg-sand-900"
      >
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-sand-900 dark:text-sand-100">{task.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className={cn('rounded-md px-1.5 py-0.5 font-bold', ACCENTS[meta.accent].pill)}>{meta.label}</span>
          {task.due_date && task.due_date < today ? <DueBadge date={task.due_date} /> : null}
        </p>
      </div>
      <div className="opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <MoveButtons task={task} onMove={onMove} />
      </div>
    </li>
  );
}

/** Tareas de hoy ordenadas por momento del día: mañana, tarde y noche. */
export function DayPlan({
  tasks,
  today,
  onDone,
  onMove,
}: {
  tasks: Task[];
  today: string;
  onDone: (task: Task) => void;
  onMove: (task: Task, part: DayPart | null) => void;
}) {
  const unplaced = tasks.filter((task) => !task.day_part);

  if (tasks.length === 0) {
    return (
      <section className="rounded-3xl bg-white p-5 shadow-card dark:bg-sand-900">
        <h2 className="text-lg font-extrabold">Tu día</h2>
        <p className="mt-2 text-sm text-sand-600 dark:text-sand-400">
          No hay tareas con fecha para hoy. Podés sumar una con el botón <span className="font-extrabold">+</span> o desde{' '}
          <Link href="/trabajo" className="font-bold underline">
            Trabajo
          </Link>{' '}
          y{' '}
          <Link href="/personal" className="font-bold underline">
            Personal
          </Link>
          .
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Tu día" className="space-y-3">
      {unplaced.length > 0 ? (
        <div className="rounded-3xl bg-white p-4 shadow-card dark:bg-sand-900">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-2">
            <h2 className="text-sm font-extrabold">Para ubicar en el día</h2>
            <p className="text-xs text-sand-500">Tocá M, T o N para pasarla a mañana, tarde o noche.</p>
          </div>
          <ul className="mt-1 grid gap-x-3 md:grid-cols-2">
            {unplaced.map((task) => (
              <TaskItem key={task.id} task={task} today={today} onDone={onDone} onMove={onMove} />
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-3">
        {PARTS.map((part) => {
          const list = tasks.filter((task) => task.day_part === part.key);
          const Icon = part.icon;
          return (
            <div key={part.key} className="rounded-3xl bg-white p-3 shadow-card dark:bg-sand-900">
              <h3 className="flex items-center gap-2 px-2 pb-1 pt-1 text-xs font-extrabold uppercase tracking-wide text-sand-500">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {part.label}
                <span className="tabular ml-auto font-bold normal-case">{list.length || ''}</span>
              </h3>
              {list.length === 0 ? (
                <p className="px-2 py-3 text-xs text-sand-400">Libre</p>
              ) : (
                <ul>
                  {list.map((task) => (
                    <TaskItem key={task.id} task={task} today={today} onDone={onDone} onMove={onMove} />
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
