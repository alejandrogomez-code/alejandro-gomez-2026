'use client';

import { useState, type FormEvent } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useJson } from '@/components/dashboard/DailyInfo';
import { formatShortDate } from '@/lib/calculations/dates';
import { cn } from '@/lib/utils';
import type { GospelInfo, SaintInfo } from '@/lib/inicio/types';
import type { Reflection } from '@/types/database';

/** Etiquetas opcionales para agrupar las entradas de la bitácora. */
export const REFLECTION_TAGS = ['Gratitud', 'Oración', 'Familia', 'Trabajo', 'Propósito'] as const;

/** Hora local de una entrada: '07:45'. */
export function entryTime(entry: Reflection): string {
  return new Date(entry.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

/** Cita del evangelio y santo de un día, para guardarlos junto a cada entrada. */
export function useDayReading(date: string) {
  const gospel = useJson<GospelInfo>(`/api/inicio/evangelio?date=${date}`);
  const saint = useJson<SaintInfo>(`/api/inicio/santo?date=${date}`);
  return {
    gospelRef: gospel.status === 'ok' ? gospel.data.reference : null,
    saint: saint.status === 'ok' ? saint.data.name : null,
  };
}

export interface ReflectionDraft {
  body: string;
  tag: string | null;
  date: string;
  gospel_ref: string | null;
  saint: string | null;
}

function TagPicker({ value, onChange }: { value: string | null; onChange: (tag: string | null) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Etiqueta (opcional)">
      {REFLECTION_TAGS.map((tag) => {
        const active = value === tag;
        return (
          <button
            key={tag}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : tag)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-bold transition',
              active
                ? 'bg-rose-500 text-white'
                : 'bg-sand-100 text-sand-600 hover:bg-sand-200 dark:bg-sand-800 dark:text-sand-300',
            )}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}

/** Cuadro para escribir una reflexión del día indicado. */
export function ReflectionComposer({
  date,
  onSave,
  placeholder = 'Escribí tu reflexión o pensamiento…',
  rows = 4,
  label = '¿Qué te dejó el día?',
}: {
  date: string;
  onSave: (draft: ReflectionDraft) => Promise<unknown>;
  placeholder?: string;
  rows?: number;
  label?: string;
}) {
  const { toast } = useToast();
  const reading = useDayReading(date);
  const [body, setBody] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setSaving(true);
    try {
      await onSave({ body: body.trim(), tag, date, gospel_ref: reading.gospelRef, saint: reading.saint });
      setBody('');
      setTag(null);
      toast('Reflexión guardada');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo guardar', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Textarea
        label={label}
        placeholder={placeholder}
        rows={rows}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        className="resize-y rounded-2xl bg-sand-50 leading-relaxed"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TagPicker value={tag} onChange={setTag} />
        <Button type="submit" loading={saving} disabled={!body.trim()}>
          Guardar
        </Button>
      </div>
    </form>
  );
}

/** Una entrada de la bitácora, con edición y borrado. */
export function ReflectionEntry({
  entry,
  onUpdate,
  onDelete,
  showDate = false,
  compact = false,
}: {
  entry: Reflection;
  onUpdate?: (id: string, values: { body: string }) => Promise<unknown>;
  onDelete?: (id: string) => Promise<unknown>;
  showDate?: boolean;
  compact?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.body);

  async function save() {
    if (!draft.trim() || !onUpdate) return;
    await onUpdate(entry.id, { body: draft.trim() });
    setEditing(false);
  }

  return (
    <article className={cn('group', compact ? 'text-sm' : 'rounded-2xl bg-sand-50 p-4 dark:bg-sand-800/50')}>
      <div className="flex items-center gap-2 text-xs text-sand-500">
        <span className="tabular font-bold text-rose-600 dark:text-rose-200">
          {showDate ? `${formatShortDate(entry.date)} · ` : ''}
          {entryTime(entry)}
        </span>
        {entry.tag ? (
          <span className="rounded-full bg-rose-50 px-2 py-0.5 font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-200">
            {entry.tag}
          </span>
        ) : null}
        {!compact && entry.gospel_ref ? <span className="truncate">· {entry.gospel_ref}</span> : null}
        {!editing && (onUpdate || onDelete) ? (
          <span className="ml-auto flex gap-0.5 opacity-100 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            {onUpdate ? (
              <button
                type="button"
                onClick={() => {
                  setDraft(entry.body);
                  setEditing(true);
                }}
                aria-label="Editar reflexión"
                className="rounded-full p-1.5 hover:bg-white dark:hover:bg-sand-700"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('¿Borrar esta reflexión?')) void onDelete(entry.id);
                }}
                aria-label="Borrar reflexión"
                className="rounded-full p-1.5 hover:bg-white dark:hover:bg-sand-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </span>
        ) : null}
      </div>
      {editing ? (
        <div className="mt-2 space-y-2">
          <Textarea aria-label="Editar reflexión" rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
              <X className="h-4 w-4" aria-hidden="true" />
              Cancelar
            </Button>
            <Button type="button" size="sm" onClick={() => void save()} disabled={!draft.trim()}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Guardar
            </Button>
          </div>
        </div>
      ) : (
        <p className={cn('mt-1 whitespace-pre-line leading-relaxed text-sand-800 dark:text-sand-100', compact ? 'line-clamp-3' : 'text-[15px]')}>
          {entry.body}
        </p>
      )}
    </article>
  );
}
