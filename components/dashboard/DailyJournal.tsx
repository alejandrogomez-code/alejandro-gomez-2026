'use client';

import Link from 'next/link';
import { Feather } from 'lucide-react';
import { useJson } from '@/components/dashboard/DailyInfo';
import { ReflectionComposer, ReflectionEntry, type ReflectionDraft } from '@/components/reflections/Journal';
import type { GospelInfo, SaintInfo } from '@/lib/inicio/types';
import type { Reflection } from '@/types/database';

/** Primera oración del evangelio, para mostrarla como cita breve. */
function firstSentence(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const match = clean.match(/^.{20,220}?[.;:](\s|$)/);
  return (match ? match[0] : clean.slice(0, 200)).trim();
}

/** Bitácora del día en el Inicio: evangelio y santo breves, cuadro para escribir y entradas de hoy. */
export function DailyJournal({
  today,
  entries,
  onSave,
}: {
  today: string;
  entries: Reflection[];
  onSave: (draft: ReflectionDraft) => Promise<unknown>;
}) {
  const gospel = useJson<GospelInfo>('/api/inicio/evangelio');
  const saint = useJson<SaintInfo>('/api/inicio/santo');

  return (
    <aside aria-label="Bitácora de hoy" className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-card dark:bg-sand-900">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-rose-600 dark:text-rose-200">
          <Feather className="h-4 w-4" aria-hidden="true" />
          Bitácora · hoy
        </span>
        <Link href="/reflexiones" className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-200">
          Ver todo →
        </Link>
      </div>

      <div className="rounded-2xl bg-rose-50 p-4 dark:bg-rose-500/10">
        {gospel.status === 'loading' ? (
          <div className="h-14 animate-pulse rounded-xl bg-white/60" />
        ) : gospel.status === 'error' ? (
          <p className="text-sm text-sand-600">No se pudo cargar el evangelio ahora.</p>
        ) : (
          <>
            <p className="text-sm font-extrabold text-sand-900 dark:text-sand-50">
              {[gospel.data.reference, gospel.data.liturgicalDay].filter(Boolean).join(' · ')}
            </p>
            {gospel.data.text ? (
              <p className="mt-1.5 font-serif text-[15px] italic leading-relaxed text-sand-700 dark:text-sand-200">
                {firstSentence(gospel.data.text)}
              </p>
            ) : null}
          </>
        )}
        {saint.status === 'ok' ? (
          <p className="mt-2 text-xs text-sand-600 dark:text-sand-300">Santo del día: {saint.data.name}</p>
        ) : null}
        <Link
          href="/reflexiones"
          className="mt-2 inline-block text-xs font-bold text-rose-600 hover:underline dark:text-rose-200"
        >
          Leer evangelio y reflexión completos
        </Link>
      </div>

      <ReflectionComposer date={today} onSave={onSave} rows={3} />

      {entries.length > 0 ? (
        <div className="space-y-3 border-t border-sand-100 pt-3 dark:border-sand-800">
          <p className="text-xs font-bold text-sand-500">Entradas de hoy</p>
          {entries.map((entry) => (
            <ReflectionEntry key={entry.id} entry={entry} compact />
          ))}
        </div>
      ) : null}
    </aside>
  );
}
