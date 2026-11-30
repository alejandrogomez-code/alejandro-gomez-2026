"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Mail,
  MapPin,
  Paperclip,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DatePicker } from "@/components/ui/DatePicker";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { DueBadge } from "@/components/agenda/DueBadge";
import {
  ClientForm,
  ClientTaskForm,
  MovementForm,
  StatusPill,
} from "@/components/clients/ClientForms";
import { TaskFiles, removeStoredFiles } from "@/components/clients/TaskFiles";
import { useRows } from "@/hooks/useRows";
import {
  accountTotals,
  compareClientTasks,
  isClientTaskOverdue,
  ledger,
} from "@/lib/calculations/clients";
import { formatShortDate, todayString } from "@/lib/calculations/dates";
import { formatMoney } from "@/lib/calculations/finance";
import { cn } from "@/lib/utils";
import type {
  ClientMovement,
  ClientMovementKind,
  ClientTask,
  Currency,
  TaskStatus,
} from "@/types/database";

type Tab = "tareas" | "cuenta" | "datos";
type TaskFilter = "open" | TaskStatus | "overdue" | "all";

const TASK_FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "open", label: "Abiertas" },
  { value: "pending", label: "Pendientes" },
  { value: "in_progress", label: "En proceso" },
  { value: "overdue", label: "Vencidas" },
  { value: "completed", label: "Finalizadas" },
  { value: "all", label: "Todas" },
];

export default function ClientePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const today = todayString();

  const clients = useRows("clients", { eq: { id } });
  const tasks = useRows("client_tasks", {
    eq: { client_id: id },
    order: [{ column: "due_date", ascending: true }],
  });
  const movements = useRows("client_movements", {
    eq: { client_id: id },
    order: [{ column: "date", ascending: true }],
  });
  const files = useRows("client_task_files", {
    eq: { client_id: id },
    order: [{ column: "created_at", ascending: true }],
  });
  const [openFiles, setOpenFiles] = useState<Set<string>>(new Set());

  const [tab, setTab] = useState<Tab>("tareas");
  const [filter, setFilter] = useState<TaskFilter>("open");
  const [newTitle, setNewTitle] = useState("");
  const [newDue, setNewDue] = useState("");
  const [editingTask, setEditingTask] = useState<ClientTask | null>(null);
  const [movementDialog, setMovementDialog] = useState<{
    movement: ClientMovement | null;
    kind: ClientMovementKind;
  } | null>(null);
  const [editingClient, setEditingClient] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const client = clients.rows[0];

  async function run(action: () => Promise<unknown>, success?: string) {
    try {
      await action();
      if (success) toast(success);
    } catch (error) {
      toast(
        error instanceof Error
          ? error.message
          : "No se pudo completar la acción.",
        "error",
      );
    }
  }

  function changeStatus(task: ClientTask, status: TaskStatus) {
    void run(
      () =>
        tasks.update(task.id, {
          status,
          completed_at:
            status === "completed" ? new Date().toISOString() : null,
        }),
      status === "completed" ? `"${task.title}" finalizada` : undefined,
    );
  }

  if (clients.loading) return <LoadingState label="Cargando cliente…" />;

  if (!client) {
    return (
      <div className="space-y-5">
        {clients.error ? <ErrorState message={clients.error} /> : null}
        <EmptyState
          icon={<Building2 className="h-8 w-8" aria-hidden="true" />}
          title="No encontramos este cliente"
          description="Puede que se haya eliminado."
          action={
            <Link href="/trabajo/clientes">
              <Button>Ver clientes</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const sortedTasks = [...tasks.rows].sort(compareClientTasks);
  const filteredTasks = sortedTasks.filter((task) => {
    if (filter === "all") return true;
    if (filter === "open") return task.status !== "completed";
    if (filter === "overdue") return isClientTaskOverdue(task, today);
    return task.status === filter;
  });
  const openCount = tasks.rows.filter(
    (task) => task.status !== "completed",
  ).length;
  const totals = accountTotals(movements.rows);
  const currencies = (["ARS", "USD"] as Currency[]).filter(
    (currency) => totals[currency],
  );
  const rows = ledger(movements.rows).reverse();
  const balanceLabel =
    currencies
      .filter((currency) => Math.abs(totals[currency]!.balance) >= 0.005)
      .map((currency) => formatMoney(totals[currency]!.balance, currency))
      .join(" · ") || "al día";

  const contactItems = [
    { icon: User, value: client.contact_name },
    {
      icon: Mail,
      value: client.email,
      href: client.email ? `mailto:${client.email}` : undefined,
    },
    {
      icon: Phone,
      value: client.phone,
      href: client.phone ? `tel:${client.phone.replace(/\s/g, "")}` : undefined,
    },
    { icon: MapPin, value: client.address },
  ].filter((item) => item.value);

  return (
    <div className="space-y-5">
      <Link
        href="/trabajo/clientes"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-sand-500 hover:text-sand-900 dark:hover:text-sand-100"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Clientes
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-3xl bg-white p-5 shadow-card dark:bg-sand-900">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">
              {client.name}
            </h1>
            {client.status === "inactivo" ? (
              <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-bold text-sand-500 dark:bg-sand-800">
                Inactivo
              </span>
            ) : null}
          </div>
          {client.cuit ? (
            <p className="text-sm text-sand-500">CUIT {client.cuit}</p>
          ) : null}
          {contactItems.length > 0 ? (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-sand-600 dark:text-sand-300">
              {contactItems.map(({ icon: Icon, value, href }) => (
                <li key={value} className="flex items-center gap-1.5">
                  <Icon className="h-4 w-4 text-sand-400" aria-hidden="true" />
                  {href ? (
                    <a href={href} className="hover:underline">
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="flex flex-wrap gap-x-4 text-sm">
            <span>
              <b>{openCount}</b>{" "}
              {openCount === 1 ? "tarea abierta" : "tareas abiertas"}
            </span>
            <span>
              Saldo: <b className="tabular">{balanceLabel}</b>
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditingClient(true)}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Editar
          </Button>
          <Button
            variant="ghost"
            onClick={() => setConfirmDelete(true)}
            aria-label="Eliminar cliente"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      <Tabs
        ariaLabel="Secciones del cliente"
        value={tab}
        onChange={setTab}
        items={[
          { value: "tareas", label: `Tareas (${openCount})` },
          { value: "cuenta", label: "Cuenta corriente" },
          { value: "datos", label: "Datos" },
        ]}
      />

      {tasks.error || movements.error ? (
        <ErrorState message={(tasks.error || movements.error)!} />
      ) : null}

      {tab === "tareas" ? (
        <Card>
          <CardContent className="space-y-4 pt-5">
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!newTitle.trim()) return;
                void run(async () => {
                  await tasks.create({
                    client_id: client.id,
                    title: newTitle.trim(),
                    due_date: newDue || null,
                  });
                  setNewTitle("");
                  setNewDue("");
                }, "Tarea agregada");
              }}
            >
              <div className="min-w-[200px] flex-[3]">
                <Input
                  label="Nueva tarea"
                  placeholder="Ej.: Presentar DDJJ de IVA"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                />
              </div>
              <div className="min-w-[150px] flex-1">
                <DatePicker
                  label="Vence"
                  value={newDue}
                  onChange={(event) => setNewDue(event.target.value)}
                />
              </div>
              <Button type="submit" disabled={!newTitle.trim()}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Agregar
              </Button>
            </form>

            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Filtrar tareas"
            >
              {TASK_FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-bold transition",
                    filter === item.value
                      ? "bg-sand-900 text-white dark:bg-sand-100 dark:text-sand-900"
                      : "bg-sand-100 text-sand-600 hover:bg-sand-200 dark:bg-sand-800 dark:text-sand-300",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {tasks.loading ? (
              <LoadingState />
            ) : filteredTasks.length === 0 ? (
              <p className="py-4 text-center text-sm text-sand-500">
                No hay tareas en esta vista.
              </p>
            ) : (
              <ul className="divide-y divide-sand-100 dark:divide-sand-800">
                {filteredTasks.map((task) => {
                  const taskFiles = files.rows.filter(
                    (file) => file.task_id === task.id,
                  );
                  const filesOpen = openFiles.has(task.id);
                  return (
                    <li
                      key={task.id}
                      className="group flex flex-wrap items-center gap-3 py-3"
                    >
                      <StatusPill
                        status={task.status}
                        onChange={(status) => changeStatus(task, status)}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-sm font-semibold",
                            task.status === "completed" &&
                              "text-sand-400 line-through",
                          )}
                        >
                          {task.title}
                        </p>
                        {task.notes ? (
                          <p className="truncate text-xs text-sand-500">
                            {task.notes}
                          </p>
                        ) : null}
                      </div>
                      {task.status !== "completed" ? (
                        <DueBadge date={task.due_date} />
                      ) : null}
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenFiles((current) => {
                              const next = new Set(current);
                              if (next.has(task.id)) next.delete(task.id);
                              else next.add(task.id);
                              return next;
                            })
                          }
                          aria-expanded={filesOpen}
                          aria-label={`Adjuntos de "${task.title}" (${taskFiles.length})`}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full p-2 text-sand-400 hover:bg-sand-100 hover:text-sand-900 dark:hover:bg-sand-800",
                            (filesOpen || taskFiles.length > 0) &&
                              "text-sand-700 dark:text-sand-200",
                          )}
                        >
                          <Paperclip className="h-4 w-4" aria-hidden="true" />
                          {taskFiles.length > 0 ? (
                            <span className="tabular text-xs font-bold">
                              {taskFiles.length}
                            </span>
                          ) : null}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTask(task)}
                          aria-label={`Editar "${task.title}"`}
                          className="rounded-full p-2 text-sand-400 hover:bg-sand-100 hover:text-sand-900 dark:hover:bg-sand-800"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `¿Borrar "${task.title}"${taskFiles.length ? " y sus adjuntos" : ""}?`,
                              )
                            )
                              void run(async () => {
                                await removeStoredFiles(
                                  taskFiles.map((file) => file.path),
                                );
                                await tasks.remove(task.id);
                              }, "Tarea borrada");
                          }}
                          aria-label={`Borrar "${task.title}"`}
                          className="rounded-full p-2 text-sand-400 hover:bg-sand-100 hover:text-clay-600 dark:hover:bg-sand-800"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      {filesOpen ? (
                        <div className="w-full">
                          <TaskFiles
                            taskId={task.id}
                            clientId={client.id}
                            files={taskFiles}
                            onCreate={(values) => files.create(values)}
                            onRemove={(fileId) => files.remove(fileId)}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "cuenta" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() =>
                setMovementDialog({ movement: null, kind: "factura" })
              }
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Registrar factura
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                setMovementDialog({ movement: null, kind: "pago" })
              }
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Registrar pago
            </Button>
          </div>

          {currencies.length === 0 ? null : (
            <div className="grid gap-3 sm:grid-cols-2">
              {currencies.map((currency) => {
                const total = totals[currency]!;
                return (
                  <div
                    key={currency}
                    className="rounded-3xl bg-white p-5 shadow-card dark:bg-sand-900"
                  >
                    <p className="text-xs font-bold text-sand-500">
                      {currency === "ARS" ? "Pesos" : "Dólares"}
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-xs text-sand-500">Facturado</p>
                        <p className="tabular font-bold">
                          {formatMoney(total.invoiced, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-sand-500">Cobrado</p>
                        <p className="tabular font-bold">
                          {formatMoney(total.paid, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-sand-500">
                          {total.balance < 0
                            ? "A favor del cliente"
                            : "Saldo a cobrar"}
                        </p>
                        <p
                          className={cn(
                            "tabular font-extrabold",
                            total.balance > 0.005
                              ? "text-clay-600 dark:text-clay-200"
                              : "text-brand-600 dark:text-brand-200",
                          )}
                        >
                          {formatMoney(Math.abs(total.balance), currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Card>
            <CardHeader
              title="Movimientos"
              description="Facturas emitidas y pagos recibidos, con el saldo después de cada uno."
            />
            <CardContent>
              {movements.loading ? (
                <LoadingState />
              ) : rows.length === 0 ? (
                <p className="py-4 text-center text-sm text-sand-500">
                  Todavía no hay facturas ni pagos.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-sand-200 text-left text-xs text-sand-500 dark:border-sand-800">
                        <th className="py-2 pr-3 font-bold">Fecha</th>
                        <th className="py-2 pr-3 font-bold">Comprobante</th>
                        <th className="py-2 pr-3 font-bold">Concepto</th>
                        <th className="py-2 pr-3 text-right font-bold">
                          Facturado
                        </th>
                        <th className="py-2 pr-3 text-right font-bold">
                          Cobrado
                        </th>
                        <th className="py-2 pr-3 text-right font-bold">
                          Saldo
                        </th>
                        <th className="py-2" aria-label="Acciones" />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ movement, debit, credit, running }) => (
                        <tr
                          key={movement.id}
                          className="border-b border-sand-100 last:border-0 dark:border-sand-800"
                        >
                          <td className="tabular whitespace-nowrap py-2.5 pr-3">
                            {formatShortDate(movement.date)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={cn(
                                "mr-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                                movement.kind === "factura"
                                  ? "bg-plum-50 text-plum-600 dark:bg-plum-500/15 dark:text-plum-200"
                                  : "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-200",
                              )}
                            >
                              {movement.kind === "factura" ? "Factura" : "Pago"}
                            </span>
                            {movement.number ?? ""}
                          </td>
                          <td className="max-w-[220px] truncate py-2.5 pr-3 text-sand-600 dark:text-sand-300">
                            {movement.description ?? "—"}
                          </td>
                          <td className="tabular whitespace-nowrap py-2.5 pr-3 text-right">
                            {debit
                              ? formatMoney(debit, movement.currency, 2)
                              : ""}
                          </td>
                          <td className="tabular whitespace-nowrap py-2.5 pr-3 text-right">
                            {credit
                              ? formatMoney(credit, movement.currency, 2)
                              : ""}
                          </td>
                          <td className="tabular whitespace-nowrap py-2.5 pr-3 text-right font-bold">
                            {formatMoney(running, movement.currency, 2)}
                          </td>
                          <td className="whitespace-nowrap py-1 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setMovementDialog({
                                  movement,
                                  kind: movement.kind,
                                })
                              }
                              aria-label="Editar movimiento"
                              className="rounded-full p-2 text-sand-400 hover:bg-sand-100 hover:text-sand-900 dark:hover:bg-sand-800"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "¿Borrar este movimiento de la cuenta corriente?",
                                  )
                                )
                                  void run(
                                    () => movements.remove(movement.id),
                                    "Movimiento borrado",
                                  );
                              }}
                              aria-label="Borrar movimiento"
                              className="rounded-full p-2 text-sand-400 hover:bg-sand-100 hover:text-clay-600 dark:hover:bg-sand-800"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "datos" ? (
        <Card>
          <CardContent className="pt-5">
            <ClientForm
              key={client.updated_at}
              client={client}
              onSubmit={(values) =>
                run(() => clients.update(client.id, values), "Datos guardados")
              }
            />
          </CardContent>
        </Card>
      ) : null}

      <Modal
        open={editingClient}
        onClose={() => setEditingClient(false)}
        title="Editar cliente"
      >
        <ClientForm
          client={client}
          onCancel={() => setEditingClient(false)}
          onSubmit={async (values) => {
            await clients.update(client.id, values);
            setEditingClient(false);
            toast("Datos guardados");
          }}
        />
      </Modal>

      <Modal
        open={editingTask !== null}
        onClose={() => setEditingTask(null)}
        title="Editar tarea"
      >
        {editingTask ? (
          <ClientTaskForm
            task={editingTask}
            onCancel={() => setEditingTask(null)}
            onSubmit={async (values) => {
              const completedAt =
                values.status === "completed"
                  ? (editingTask.completed_at ?? new Date().toISOString())
                  : null;
              await tasks.update(editingTask.id, {
                ...values,
                completed_at: completedAt,
              });
              setEditingTask(null);
              toast("Tarea actualizada");
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={movementDialog !== null}
        onClose={() => setMovementDialog(null)}
        title={
          movementDialog?.movement
            ? "Editar movimiento"
            : movementDialog?.kind === "pago"
              ? "Registrar pago"
              : "Registrar factura"
        }
      >
        {movementDialog ? (
          <MovementForm
            movement={movementDialog.movement}
            defaultKind={movementDialog.kind}
            defaultCurrency={currencies.length === 1 ? currencies[0] : "ARS"}
            onCancel={() => setMovementDialog(null)}
            onSubmit={async (values) => {
              if (movementDialog.movement)
                await movements.update(movementDialog.movement.id, values);
              else await movements.create({ ...values, client_id: client.id });
              setMovementDialog(null);
              toast(
                values.kind === "factura"
                  ? "Factura registrada"
                  : "Pago registrado",
              );
            }}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar este cliente?"
        description="Se borran también sus tareas, sus adjuntos y su cuenta corriente. No se puede deshacer."
        confirmLabel="Eliminar"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await run(async () => {
            await removeStoredFiles(files.rows.map((file) => file.path));
            await clients.remove(client.id);
            router.push("/trabajo/clientes");
          }, "Cliente eliminado");
          setConfirmDelete(false);
        }}
      />
    </div>
  );
}
