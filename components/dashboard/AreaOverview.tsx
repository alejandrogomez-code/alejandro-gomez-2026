'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { AREAS, FINANCE_META, GOALS_META } from '@/lib/areas';
import { ACCENTS, type Accent } from '@/lib/accents';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface AreaCardProps {
  href: string;
  label: string;
  icon: LucideIcon;
  accent: Accent;
  value: ReactNode;
  detail: ReactNode;
  valueClassName?: string;
}

function AreaCard({ href, label, icon: Icon, accent, value, detail, valueClassName, className }: AreaCardProps & { className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex flex-col gap-1.5 rounded-3xl bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-float dark:bg-sand-900',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30',
        className,
      )}
    >
      <span className="flex items-center gap-2 text-xs font-bold text-sand-600 dark:text-sand-300">
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg', ACCENTS[accent].chip)} aria-hidden="true">
          <Icon className="h-4 w-4" />
        </span>
        {label}
      </span>
      <span className={cn('tabular text-2xl font-extrabold leading-tight tracking-tight text-sand-900 dark:text-sand-100', valueClassName)}>
        {value}
      </span>
      <span className="text-xs text-sand-500 dark:text-sand-400">{detail}</span>
    </Link>
  );
}

export interface AreaOverviewProps {
  work: { pending: number; dueSoon: number };
  personal: { pending: number; nextDate: string | null };
  health: { habitsLabel: string; stepsLabel: string };
  goals: { active: number; averageProgress: number | null };
  /** Estado de las finanzas, sin montos: el dinero se ve solo dentro de la sección. */
  finance?: { status: string; tone: 'good' | 'warn' | 'neutral'; detail: string };
}

/** Una tarjeta por área, con lo esencial de cada una. */
export function AreaOverview({ work, personal, health, goals, finance }: AreaOverviewProps) {
  return (
    <section aria-label="Resumen por área" className={cn('grid grid-cols-2 gap-3', finance ? 'md:grid-cols-3 xl:grid-cols-5' : 'lg:grid-cols-4')}>
      <AreaCard
        href="/trabajo"
        label={AREAS.trabajo.label}
        icon={AREAS.trabajo.icon}
        accent={AREAS.trabajo.accent}
        value={work.pending}
        detail={
          work.dueSoon > 0
            ? `pendientes · ${work.dueSoon} ${work.dueSoon === 1 ? 'vence' : 'vencen'} pronto`
            : 'pendientes'
        }
      />
      <AreaCard
        href="/personal"
        label={AREAS.personal.label}
        icon={AREAS.personal.icon}
        accent={AREAS.personal.accent}
        value={personal.pending}
        detail={personal.nextDate ? `pendientes · próxima fecha: ${personal.nextDate}` : 'pendientes'}
      />
      <AreaCard
        href="/salud/resumen"
        label={AREAS.salud.label}
        icon={AREAS.salud.icon}
        accent={AREAS.salud.accent}
        value={health.habitsLabel}
        detail={`hábitos de hoy · ${health.stepsLabel}`}
      />
      <AreaCard
        href="/objetivos"
        label={GOALS_META.label}
        icon={GOALS_META.icon}
        accent={GOALS_META.accent}
        value={goals.active}
        detail={
          goals.averageProgress === null
            ? 'activos'
            : `activos · ${Math.round(goals.averageProgress)}% de avance promedio`
        }
      />
      {finance ? (
        <AreaCard
          href={FINANCE_META.href}
          label={FINANCE_META.short}
          icon={FINANCE_META.icon}
          accent={FINANCE_META.accent}
          value={finance.status}
          valueClassName={cn(
            'text-xl',
            finance.tone === 'good' && 'text-leaf-600 dark:text-leaf-200',
            finance.tone === 'warn' && 'text-clay-600 dark:text-clay-200',
          )}
          detail={finance.detail}
          className="col-span-2 md:col-span-1"
        />
      ) : null}
    </section>
  );
}
