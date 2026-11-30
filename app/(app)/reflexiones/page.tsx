'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Feather, History, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { GospelCard, SaintCard } from '@/components/dashboard/DailyInfo';
import { ReflectionComposer, ReflectionEntry, REFLECTION_TAGS } from '@/components/reflections/Journal';
import { useRows } from '@/hooks/useRows';
import {
  CALENDAR_HEADERS,
  addDaysString,
  eachDayString,
  endOfMonth,
  formatLongDate,
  formatMonthYear,
  parseDate,
  startOfMonth,
  todayString,
} from '@/lib/calculations/dates';
import { cn } from '@/lib/utils';

function MonthCalendar({
  month,
  selected,
  today,
  withEntries,
  onSelect,
  onMonthChange,
}: {
  month: Date;
  selected: string;
  today: string;
  withEntries: Set<string>;
  onSelect: (date: string) => void;
  onMonthChange: (month: Date) => void;
}) {
  const first = startOfMonth(month);
  const days = eachDayString(first, endOfMonth(month));
  const offset = (first.getDay() + 6) % 7;
  const canGoNext = startOfMonth(new Date()) > first;

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onMonthChange(new Date(first.getFullYear(), first.getMonth() - 1, 1))}
            aria-label="Mes anterior"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-sand-100 dark:hover:bg-sand-800"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="text-sm font-extrabold capitalize">{formatMonthYear(first)}</p>
          <button
            type="button"
            onClick={() => onMonthChange(new Date(first.getFullYear(), first.getMonth() + 1, 1))}
            aria-label="Mes siguiente"
            disabled={!canGoNext}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-sand-800"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-sand-500">
          {CALENDAR_HEADERS.map((label, index) => (
            <span key={index}>{label}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: offset }).map((_, index) => (
            <span key={`pad-${index}`} />
          ))}
          {days.map((day) => {
            const isSelected = day === selected;
            const future = day > today;
            return (
              <button
                key={day}
                type="button"
                disabled={future}
                onClick={() => onSelect(day)}
                aria-label={formatLongDate(day)}
                aria-pressed={isSelected}
                className={cn(
                  'relative flex aspect-square items-center justify-center rounded-xl text-sm transition',
                  isSelected
                    ? 'bg-brand-500 font-bold text-white'
                    : day === today
                      ? 'font-bold text-brand-600 ring-1 ring-brand-300 dark:text-brand-200'
                      : 'hover:bg-sand-100 dark:hover:bg-sand-800',
                  future && 'opacity-30',
                )}
              >
                {parseDate(day).getDate()}
                {withEntries.has(day) ? (
                  <span
                    className={cn(
                      'absolute bottom-1 h-1.5 w-1.5 rounded-full',
                      isSelected ? 'bg-white' : 'bg-rose-500',
                    )}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-sand-500">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
          Días con reflexiones
        </p>
      </CardContent>
    </Card>
  );
}

export default function ReflexionesPage() {
  const today = todayString();
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  const { rows, loading, error, create, update, remove } = useRows('reflections', {
    order: [
      { column: 'date', ascending: false },
      { column: 'created_at', ascending: false },
    ],
  });

  // Permite abrir un día puntual con /reflexiones?fecha=YYYY-MM-DD.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('fecha');
    if (requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today) {
      setDate(requested);
      setMonth(startOfMonth(parseDate(requested)));
    }
  }, [today]);

  function selectDate(next: string) {
    if (next > today) return;
    setDate(next);
    setMonth(startOfMonth(parseDate(next)));
  }

  const withEntries = useMemo(() => new Set(rows.map((row) => row.date)), [rows]);
  const dayEntries = rows
    .filter((row) => row.date === date)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const yearAgo = (() => {
    const d = parseDate(date);
    d.setFullYear(d.getFullYear() - 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return rows.filter((row) => row.date === key);
  })();

  const normalized = query.trim().toLowerCase();
  const searchResults =
    normalized || tagFilter
      ? rows.filter(
          (row) =>
            (!tagFilter || row.tag === tagFilter) &&
            (!normalized ||
              row.body.toLowerCase().includes(normalized) ||
              (row.gospel_ref ?? '').toLowerCase().includes(normalized)),
        )
      : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reflexiones"
        description="El evangelio, el santo y tu bitácora de cada día."
        icon={Feather}
        accent="rose"
      />

      <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-white p-2 shadow-card dark:bg-sand-900">
        <button
          type="button"
          onClick={() => selectDate(addDaysString(date, -1))}
          aria-label="Día anterior"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand-100 dark:hover:bg-sand-800"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <p className="min-w-0 flex-1 text-center text-base font-extrabold capitalize">{formatLongDate(date)}</p>
        <button
          type="button"
          onClick={() => selectDate(addDaysString(date, 1))}
          disabled={date >= today}
          aria-label="Día siguiente"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand-100 disabled:opacity-30 dark:hover:bg-sand-800"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        {date !== today ? (
          <Button size="sm" variant="ghost" onClick={() => selectDate(today)}>
            Hoy
          </Button>
        ) : null}
      </div>

      {error ? <ErrorState message={error} /> : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Bitácora"
              description={
                date === today
                  ? 'Escribí cuantas veces quieras: cada entrada queda guardada con su hora.'
                  : 'Las entradas que agregues quedan asociadas a este día.'
              }
            />
            <CardContent className="space-y-4">
              <ReflectionComposer
                key={date}
                date={date}
                label={date === today ? '¿Qué te dejó el día?' : 'Agregar una reflexión a este día'}
                onSave={(draft) => create(draft)}
              />
              {loading ? (
                <LoadingState />
              ) : dayEntries.length === 0 ? (
                <p className="text-sm text-sand-500">Todavía no hay reflexiones en este día.</p>
              ) : (
                <div className="space-y-3">
                  {dayEntries.map((entry) => (
                    <ReflectionEntry key={entry.id} entry={entry} onUpdate={update} onDelete={remove} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <GospelCard key={`gospel-${date}`} date={date} defaultOpen />
        </div>

        <div className="space-y-5">
          <SaintCard key={`saint-${date}`} date={date} />

          <MonthCalendar
            month={month}
            selected={date}
            today={today}
            withEntries={withEntries}
            onSelect={selectDate}
            onMonthChange={setMonth}
          />

          {yearAgo.length > 0 ? (
            <Card className="bg-rose-50 dark:bg-rose-500/10">
              <CardHeader title="Hace un año escribiste" />
              <CardContent className="space-y-3">
                {yearAgo.map((entry) => (
                  <ReflectionEntry key={entry.id} entry={entry} compact />
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Buscar en la bitácora" description={`${rows.length} reflexiones en total`} />
            <CardContent className="space-y-3">
              <Input
                aria-label="Buscar reflexiones"
                placeholder="Palabra o cita (ej. Mateo)"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por etiqueta">
                {REFLECTION_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={tagFilter === tag}
                    onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-bold transition',
                      tagFilter === tag
                        ? 'bg-rose-500 text-white'
                        : 'bg-sand-100 text-sand-600 hover:bg-sand-200 dark:bg-sand-800 dark:text-sand-300',
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              {normalized || tagFilter ? (
                searchResults.length === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-sand-500">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Sin resultados.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {searchResults.slice(0, 30).map((entry) => (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() => selectDate(entry.date)}
                          className="w-full rounded-2xl px-3 py-2 text-left hover:bg-sand-50 dark:hover:bg-sand-800"
                        >
                          <ReflectionEntry entry={entry} showDate compact />
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <p className="flex items-center gap-2 text-xs text-sand-500">
                  <History className="h-4 w-4" aria-hidden="true" />
                  Tocá un día del calendario para releer lo que escribiste.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
