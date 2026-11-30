'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DatePicker } from '@/components/ui/DatePicker';
import { ErrorState } from '@/components/ui/States';
import { CLIENT_TASK_STATUS_CLASSES, CLIENT_TASK_STATUS_LABELS, CLIENT_TASK_STATUS_ORDER } from '@/lib/calculations/clients';
import { todayString } from '@/lib/calculations/dates';
import { cn } from '@/lib/utils';
import type { Client, ClientMovement, ClientMovementKind, ClientStatus, ClientTask, Currency, TaskStatus } from '@/types/database';

/** Acepta 150000, 150.000, 150.000,50 o 150000.50. */
function parseAmount(value: string): number {
  const text = value.trim().replace(/[\s$]/g, '');
  if (text.includes(',')) return Number(text.replace(/\./g, '').replace(',', '.'));
  if (/^\d{1,3}(\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ''));
  return Number(text);
}

const blank = (value: string) => (value.trim() ? value.trim() : null);

async function submitWith(
  setSaving: (value: boolean) => void,
  setError: (value: string | null) => void,
  action: () => Promise<unknown>,
) {
  setSaving(true);
  setError(null);
  try {
    await action();
  } catch (error) {
    setError(error instanceof Error ? error.message : 'No se pudo guardar.');
  } finally {
    setSaving(false);
  }
}

// Cliente ----------------------------------------------------------------------

export interface ClientFormValues {
  name: string;
  cuit: string | null;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  status: ClientStatus;
}

export function ClientForm({
  client = null,
  onSubmit,
  onCancel,
  submitLabel = 'Guardar',
}: {
  client?: Client | null;
  onSubmit: (values: ClientFormValues) => Promise<unknown>;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const [name, setName] = useState(client?.name ?? '');
  const [cuit, setCuit] = useState(client?.cuit ?? '');
  const [contact, setContact] = useState(client?.contact_name ?? '');
  const [email, setEmail] = useState(client?.email ?? '');
  const [phone, setPhone] = useState(client?.phone ?? '');
  const [address, setAddress] = useState(client?.address ?? '');
  const [notes, setNotes] = useState(client?.notes ?? '');
  const [status, setStatus] = useState<ClientStatus>(client?.status ?? 'activo');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    void submitWith(setSaving, setError, () =>
      onSubmit({
        name: name.trim(),
        cuit: blank(cuit),
        contact_name: blank(contact),
        email: blank(email),
        phone: blank(phone),
        address: blank(address),
        notes: blank(notes),
        status,
      }),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? <ErrorState message={error} /> : null}
      <Input label="Nombre o razón social" value={name} onChange={(e) => setName(e.target.value)} required autoFocus={!client} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="CUIT" value={cuit} onChange={(e) => setCuit(e.target.value)} placeholder="20-12345678-9" />
        <Input label="Persona de contacto" value={contact} onChange={(e) => setContact(e.target.value)} />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Teléfono" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <Input label="Dirección" value={address} onChange={(e) => setAddress(e.target.value)} />
      <Textarea label="Notas" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Condiciones, honorarios acordados, datos útiles…" />
      {client ? (
        <Select
          label="Estado"
          value={status}
          onChange={(e) => setStatus(e.target.value as ClientStatus)}
          options={[
            { value: 'activo', label: 'Activo' },
            { value: 'inactivo', label: 'Inactivo' },
          ]}
        />
      ) : null}
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" loading={saving} disabled={!name.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

// Tareas -----------------------------------------------------------------------

export interface ClientTaskFormValues {
  title: string;
  notes: string | null;
  due_date: string | null;
  status: TaskStatus;
}

export function ClientTaskForm({
  task = null,
  onSubmit,
  onCancel,
}: {
  task?: ClientTask | null;
  onSubmit: (values: ClientTaskFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [due, setDue] = useState(task?.due_date ?? '');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'pending');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    void submitWith(setSaving, setError, () =>
      onSubmit({ title: title.trim(), notes: blank(notes), due_date: due || null, status }),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? <ErrorState message={error} /> : null}
      <Input label="Tarea" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <DatePicker label="Vence" value={due} onChange={(e) => setDue(e.target.value)} />
        <Select
          label="Estado"
          value={status}
          onChange={(e) => setStatus(e.target.value as TaskStatus)}
          options={CLIENT_TASK_STATUS_ORDER.map((value) => ({ value, label: CLIENT_TASK_STATUS_LABELS[value] }))}
        />
      </div>
      <Textarea label="Notas" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving} disabled={!title.trim()}>
          Guardar
        </Button>
      </div>
    </form>
  );
}

/** Píldora de estado: cada toque pasa a Pendiente → En proceso → Finalizado. */
export function StatusPill({ status, onChange }: { status: TaskStatus; onChange: (next: TaskStatus) => void }) {
  const index = CLIENT_TASK_STATUS_ORDER.indexOf(status);
  const next = CLIENT_TASK_STATUS_ORDER[(index + 1) % CLIENT_TASK_STATUS_ORDER.length];
  return (
    <button
      type="button"
      onClick={() => onChange(next)}
      title={`Pasar a ${CLIENT_TASK_STATUS_LABELS[next]}`}
      aria-label={`Estado: ${CLIENT_TASK_STATUS_LABELS[status]}. Pasar a ${CLIENT_TASK_STATUS_LABELS[next]}`}
      className={cn(
        'shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition hover:opacity-80',
        CLIENT_TASK_STATUS_CLASSES[status],
      )}
    >
      {CLIENT_TASK_STATUS_LABELS[status]}
    </button>
  );
}

// Cuenta corriente -------------------------------------------------------------

export interface MovementFormValues {
  date: string;
  kind: ClientMovementKind;
  number: string | null;
  description: string | null;
  amount: number;
  currency: Currency;
}

export function MovementForm({
  movement = null,
  defaultKind = 'factura',
  defaultCurrency = 'ARS',
  onSubmit,
  onCancel,
}: {
  movement?: ClientMovement | null;
  defaultKind?: ClientMovementKind;
  defaultCurrency?: Currency;
  onSubmit: (values: MovementFormValues) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<ClientMovementKind>(movement?.kind ?? defaultKind);
  const [date, setDate] = useState(movement?.date ?? todayString());
  const [number, setNumber] = useState(movement?.number ?? '');
  const [description, setDescription] = useState(movement?.description ?? '');
  const [amount, setAmount] = useState(movement ? String(Number(movement.amount)) : '');
  const [currency, setCurrency] = useState<Currency>(movement?.currency ?? defaultCurrency);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = parseAmount(amount);
  const valid = Number.isFinite(parsed) && parsed > 0 && !!date;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!valid) return;
    void submitWith(setSaving, setError, () =>
      onSubmit({ date, kind, number: blank(number), description: blank(description), amount: parsed, currency }),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? <ErrorState message={error} /> : null}
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de movimiento">
        {(['factura', 'pago'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={kind === value}
            onClick={() => setKind(value)}
            className={cn(
              'h-11 rounded-xl text-sm font-bold transition',
              kind === value
                ? value === 'factura'
                  ? 'bg-plum-500 text-white'
                  : 'bg-brand-500 text-white'
                : 'bg-sand-100 text-sand-600 hover:bg-sand-200 dark:bg-sand-800 dark:text-sand-300',
            )}
          >
            {value === 'factura' ? 'Factura emitida' : 'Pago recibido'}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <DatePicker label="Fecha" value={date} onChange={(e) => setDate(e.target.value)} required />
        <Input
          label={kind === 'factura' ? 'N° de factura' : 'N° de recibo / referencia'}
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder={kind === 'factura' ? 'C 0001-00000123' : 'Transferencia'}
        />
        <Input
          label="Importe"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="150000"
          required
        />
        <Select
          label="Moneda"
          value={currency}
          onChange={(e) => setCurrency(e.target.value as Currency)}
          options={[
            { value: 'ARS', label: 'Pesos (ARS)' },
            { value: 'USD', label: 'Dólares (USD)' },
          ]}
        />
      </div>
      <Input label="Concepto" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Honorarios noviembre" />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving} disabled={!valid}>
          Guardar
        </Button>
      </div>
    </form>
  );
}
