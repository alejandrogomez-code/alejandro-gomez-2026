import type { ClientMovement, ClientTask, Currency, TaskStatus } from '@/types/database';

/** Estados de las tareas de clientes, con las palabras de la sección. */
export const CLIENT_TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En proceso',
  completed: 'Finalizado',
};

export const CLIENT_TASK_STATUS_ORDER: TaskStatus[] = ['pending', 'in_progress', 'completed'];

export const CLIENT_TASK_STATUS_CLASSES: Record<TaskStatus, string> = {
  pending: 'bg-sand-100 text-sand-700 dark:bg-sand-800 dark:text-sand-200',
  in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-100',
  completed: 'bg-brand-100 text-brand-700 dark:bg-brand-400/15 dark:text-brand-100',
};

export function isClientTaskOverdue(task: ClientTask, today: string): boolean {
  return task.status !== 'completed' && !!task.due_date && task.due_date < today;
}

/** Abiertas primero (vencidas y con fecha más cercana arriba), finalizadas al final. */
export function compareClientTasks(a: ClientTask, b: ClientTask): number {
  const doneA = a.status === 'completed' ? 1 : 0;
  const doneB = b.status === 'completed' ? 1 : 0;
  if (doneA !== doneB) return doneA - doneB;
  if (doneA === 1) return (b.completed_at ?? '').localeCompare(a.completed_at ?? '');
  if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
  if (a.due_date) return -1;
  if (b.due_date) return 1;
  return a.created_at.localeCompare(b.created_at);
}

export interface AccountTotals {
  invoiced: number;
  paid: number;
  /** Lo que falta cobrar: facturado − cobrado. */
  balance: number;
}

/** Totales de la cuenta corriente por moneda (solo las monedas con movimientos). */
export function accountTotals(movements: ClientMovement[]): Partial<Record<Currency, AccountTotals>> {
  const result: Partial<Record<Currency, AccountTotals>> = {};
  for (const movement of movements) {
    const totals = (result[movement.currency] ??= { invoiced: 0, paid: 0, balance: 0 });
    const amount = Number(movement.amount);
    if (movement.kind === 'factura') totals.invoiced += amount;
    else totals.paid += amount;
    totals.balance = totals.invoiced - totals.paid;
  }
  return result;
}

export interface LedgerRow {
  movement: ClientMovement;
  debit: number;
  credit: number;
  /** Saldo acumulado en la moneda del movimiento. */
  running: number;
}

/** Movimientos en orden cronológico con saldo acumulado por moneda. */
export function ledger(movements: ClientMovement[]): LedgerRow[] {
  const sorted = [...movements].sort(
    (a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at),
  );
  const running: Record<string, number> = {};
  return sorted.map((movement) => {
    const amount = Number(movement.amount);
    const debit = movement.kind === 'factura' ? amount : 0;
    const credit = movement.kind === 'pago' ? amount : 0;
    running[movement.currency] = (running[movement.currency] ?? 0) + debit - credit;
    return { movement, debit, credit, running: running[movement.currency] };
  });
}
