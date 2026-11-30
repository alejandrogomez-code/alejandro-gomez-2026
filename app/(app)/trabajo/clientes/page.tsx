'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { DueBadge } from '@/components/agenda/DueBadge';
import { ClientForm, StatusPill } from '@/components/clients/ClientForms';
import { useRows } from '@/hooks/useRows';
import { accountTotals, compareClientTasks, isClientTaskOverdue } from '@/lib/calculations/clients';
import { todayString } from '@/lib/calculations/dates';
import { formatMoney } from '@/lib/calculations/finance';
import { cn } from '@/lib/utils';
import type { Currency } from '@/types/database';

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'warn' }) {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-card dark:bg-sand-900">
      <p className="text-xs font-bold text-sand-500">{label}</p>
      <p className={cn('tabular mt-1 text-xl font-extrabold', tone === 'warn' && 'text-clay-600 dark:text-clay-200')}>
        {value}
      </p>
    </div>
  );
}

export default function ClientesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const today = todayString();
  const clients = useRows('clients', { order: [{ column: 'name', ascending: true }] });
  const tasks = useRows('client_tasks', { order: [{ column: 'due_date', ascending: true, nullsFirst: false }] });
  const movements = useRows('client_movements', { order: [{ column: 'date', ascending: true }] });
  const [query, setQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [creating, setCreating] = useState(false);

  const clientName = useMemo(() => new Map(clients.rows.map((client) => [client.id, client.name])), [clients.rows]);
  const openTasks = tasks.rows.filter((task) => task.status !== 'completed');
  const overdue = openTasks.filter((task) => isClientTaskOverdue(task, today));
  const totals = accountTotals(movements.rows);
  const receivable = (['ARS', 'USD'] as Currency[])
    .filter((currency) => totals[currency] && Math.abs(totals[currency]!.balance) >= 0.005)
    .map((currency) => formatMoney(totals[currency]!.balance, currency))
    .join(' · ');

  const normalized = query.trim().toLowerCase();
  const visible = clients.rows.filter(
    (client) =>
      (showInactive || client.status === 'activo') &&
      (!normalized ||
        [client.name, client.cuit, client.contact_name, client.email]
          .filter(Boolean)
          .some((field) => field!.toLowerCase().includes(normalized))),
  );
  const inactiveCount = clients.rows.filter((client) => client.status === 'inactivo').length;
  const upcoming = [...openTasks].sort(compareClientTasks).slice(0, 8);

  const loading = clients.loading || tasks.loading || movements.loading;
  const error = clients.error || tasks.error || movements.error;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clientes"
        description="Datos de cada cliente, sus tareas y su cuenta corriente."
        icon={Building2}
        accent="plum"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo cliente
          </Button>
        }
      />

      {error ? <ErrorState message={error} /> : null}

      {loading ? (
        <LoadingState label="Cargando clientes…" />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumen de clientes">
            <Stat label="Clientes activos" value={String(clients.rows.length - inactiveCount)} />
            <Stat label="Tareas abiertas" value={String(openTasks.length)} />
            <Stat label="Tareas vencidas" value={String(overdue.length)} tone={overdue.length > 0 ? 'warn' : undefined} />
            <Stat label="Saldo a cobrar" value={receivable || formatMoney(0)} />
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section className="space-y-3" aria-label="Lista de clientes">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sand-400" aria-hidden="true" />
                  <Input
                    aria-label="Buscar cliente"
                    placeholder="Buscar por nombre, CUIT o contacto"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="pl-9"
                  />
                </div>
                {inactiveCount > 0 ? (
                  <label className="flex items-center gap-2 text-sm text-sand-600 dark:text-sand-300">
                    <input
                      type="checkbox"
                      checked={showInactive}
                      onChange={(event) => setShowInactive(event.target.checked)}
                      className="h-4 w-4 accent-brand-500"
                    />
                    Ver inactivos ({inactiveCount})
                  </label>
                ) : null}
              </div>

              {visible.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Building2 className="h-7 w-7" aria-hidden="true" />}
                    title={clients.rows.length === 0 ? 'Todavía no cargaste clientes' : 'Sin resultados'}
                    description={clients.rows.length === 0 ? 'Sumá el primero para llevar sus tareas y su cuenta corriente.' : undefined}
                    action={
                      clients.rows.length === 0 ? (
                        <Button onClick={() => setCreating(true)}>
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          Nuevo cliente
                        </Button>
                      ) : undefined
                    }
                  />
                </Card>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {visible.map((client) => {
                    const own = openTasks.filter((task) => task.client_id === client.id);
                    const ownOverdue = own.filter((task) => isClientTaskOverdue(task, today)).length;
                    const next = [...own].sort(compareClientTasks)[0];
                    const balances = accountTotals(movements.rows.filter((m) => m.client_id === client.id));
                    const balanceText = (['ARS', 'USD'] as Currency[])
                      .filter((currency) => balances[currency] && Math.abs(balances[currency]!.balance) >= 0.005)
                      .map((currency) => formatMoney(balances[currency]!.balance, currency))
                      .join(' · ');
                    return (
                      <li key={client.id}>
                        <Link
                          href={`/trabajo/clientes/${client.id}`}
                          className="flex h-full flex-col gap-2 rounded-3xl bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-float focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30 dark:bg-sand-900"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-extrabold text-sand-900 dark:text-sand-100">{client.name}</p>
                              <p className="truncate text-xs text-sand-500">
                                {[client.contact_name, client.cuit].filter(Boolean).join(' · ') || 'Sin datos de contacto'}
                              </p>
                            </div>
                            {client.status === 'inactivo' ? (
                              <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-bold text-sand-500 dark:bg-sand-800">
                                Inactivo
                              </span>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-sand-600 dark:text-sand-300">
                            <span>
                              <b className="text-sand-900 dark:text-sand-100">{own.length}</b> {own.length === 1 ? 'tarea abierta' : 'tareas abiertas'}
                              {ownOverdue > 0 ? <span className="font-bold text-clay-600"> · {ownOverdue} vencida{ownOverdue === 1 ? '' : 's'}</span> : null}
                            </span>
                            <span>
                              Saldo: <b className="tabular text-sand-900 dark:text-sand-100">{balanceText || 'al día'}</b>
                            </span>
                          </div>
                          {next ? (
                            <p className="truncate text-xs text-sand-500">
                              Próxima: {next.title}
                              {next.due_date ? ` · ${new Date(`${next.due_date}T12:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}` : ''}
                            </p>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <Card>
              <CardHeader title="Próximas tareas de clientes" description="Las abiertas, por fecha de vencimiento." />
              <CardContent>
                {upcoming.length === 0 ? (
                  <p className="text-sm text-sand-500">No hay tareas abiertas.</p>
                ) : (
                  <ul className="divide-y divide-sand-100 dark:divide-sand-800">
                    {upcoming.map((task) => (
                      <li key={task.id} className="flex items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => router.push(`/trabajo/clientes/${task.client_id}`)}
                            className="block w-full truncate text-left text-sm font-semibold hover:underline"
                          >
                            {task.title}
                          </button>
                          <p className="truncate text-xs text-sand-500">{clientName.get(task.client_id) ?? ''}</p>
                        </div>
                        <DueBadge date={task.due_date} />
                        <StatusPill
                          status={task.status}
                          onChange={(status) =>
                            void tasks
                              .update(task.id, {
                                status,
                                completed_at: status === 'completed' ? new Date().toISOString() : null,
                              })
                              .catch(() => toast('No se pudo cambiar el estado', 'error'))
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="Nuevo cliente">
        <ClientForm
          submitLabel="Crear cliente"
          onCancel={() => setCreating(false)}
          onSubmit={async (values) => {
            const created = await clients.create(values);
            setCreating(false);
            toast('Cliente creado');
            const id = (created as { id?: string } | null)?.id;
            if (id) router.push(`/trabajo/clientes/${id}`);
          }}
        />
      </Modal>
    </div>
  );
}
