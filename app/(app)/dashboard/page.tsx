'use client';

import { useMemo } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { useGoals } from '@/hooks/useGoals';
import { useHabits } from '@/hooks/useHabits';
import { useHabitRecords } from '@/hooks/useHabitRecords';
import { useStepRecords } from '@/hooks/useStepRecords';
import { useWeightRecords } from '@/hooks/useWeightRecords';
import { AreaOverview } from '@/components/dashboard/AreaOverview';
import { UpcomingDeadlines } from '@/components/agenda/UpcomingDeadlines';
import { useRows } from '@/hooks/useRows';
import { calculateGoalProgress, isGoalActive } from '@/lib/calculations/goals';
import { needsAttention } from '@/lib/calculations/agenda';
import { formatNumber, formatPercent, formatShortDate } from '@/lib/calculations/dates';
import Link from 'next/link';
import { ClipboardCheck } from 'lucide-react';
import { WeeklySummary, type WeekMetrics } from '@/components/dashboard/WeeklySummary';
import { GoalOverview } from '@/components/dashboard/GoalOverview';
import { TodayList } from '@/components/dashboard/TodayList';
import { useJson } from '@/components/dashboard/DailyInfo';
import { DayPlan } from '@/components/dashboard/DayPlan';
import { WeekStrip } from '@/components/dashboard/WeekStrip';
import { DailyJournal } from '@/components/dashboard/DailyJournal';
import { describeWeather, type WeatherInfo } from '@/lib/inicio/types';
import { LoadingState, ErrorState } from '@/components/ui/States';
import {
  buildHabitContext,
  calculateDayCompletion,
  calculateWeeklyCompletion,
  getHabitDayState,
} from '@/lib/calculations/habits';
import {
  addDays,
  formatLongDate,
  greeting,
  startOfWeek,
  toDateString,
  todayString,
} from '@/lib/calculations/dates';
import type { DayPart, Habit, Task } from '@/types/database';
import { useUsdRate } from '@/components/finance/FinanceShared';
import { monthKey, monthTotals } from '@/lib/calculations/finance';

export default function DashboardPage() {
  const { profile, loading: profileLoading } = useProfile();

  const today = todayString();
  const currentWeekStart = startOfWeek(new Date());
  const previousWeekStart = addDays(currentWeekStart, -7);
  const rangeFrom = toDateString(previousWeekStart);
  const rangeTo = toDateString(addDays(currentWeekStart, 6));

  const { activeHabits, loading: habitsLoading, error: habitsError } = useHabits();
  const {
    records: habitRecords,
    setRecord,
    loading: habitRecordsLoading,
  } = useHabitRecords({ from: rangeFrom, to: rangeTo });
  const {
    records: stepRecords,
    loading: stepsLoading,
  } = useStepRecords({ from: rangeFrom, to: rangeTo });
  const {
    records: weightRecords,
    loading: weightLoading,
  } = useWeightRecords({ from: toDateString(addDays(new Date(), -180)), to: today });
  const { goals, loading: goalsLoading } = useGoals();
  const { rows: taskRows, update: updateTask } = useRows('tasks', {
    eq: { done: false },
    order: [{ column: 'due_date', ascending: true }],
  });
  const { rows: deadlines } = useRows('deadlines', {
    eq: { done: false },
    order: [{ column: 'due_date', ascending: true }],
  });

  const usdRate = useUsdRate();
  const { rows: financeMovements } = useRows('finance_movements', { order: [{ column: 'date', ascending: false }] });
  const { rows: financeDebts } = useRows('finance_debts', { eq: { status: 'activa' } });
  const financeMonth = monthTotals(financeMovements, monthKey(today), usdRate);
  const { rows: reflections, create: createReflection } = useRows('reflections', {
    order: [
      { column: 'date', ascending: false },
      { column: 'created_at', ascending: false },
    ],
  });

  const dailyStepsGoal = profile?.daily_steps_goal ?? 10000;

  const context = useMemo(
    () => buildHabitContext(habitRecords, stepRecords),
    [habitRecords, stepRecords],
  );

  const todayHabits = useMemo(
    () =>
      activeHabits
        .map((habit) => ({ habit, state: getHabitDayState(habit, today, context) }))
        .filter((entry) => entry.state.scheduled),
    [activeHabits, context, today],
  );

  const dayCompletion = calculateDayCompletion(activeHabits, today, context);
  const todaySteps = stepRecords.find((record) => record.date === today)?.steps ?? 0;
  const tasks = taskRows.filter((task) => !task.done);
  const tasksForToday = tasks.filter((task) => task.due_date !== null && task.due_date <= today);
  const activeGoals = goals.filter(isGoalActive);
  const goalProgress = activeGoals
    .map((goal) => calculateGoalProgress(goal))
    .filter((value): value is number => value !== null);
  const nextPersonalDate = deadlines.find((deadline) => deadline.area === 'personal') ?? null;
  const weekday = new Date().getDay();
  const reviewTime = weekday === 0 || weekday === 5 || weekday === 6;

  const currentWeek = useMemo<WeekMetrics>(
    () => buildWeekMetrics(activeHabits, currentWeekStart),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeHabits, context, stepRecords, weightRecords, dailyStepsGoal],
  );

  const previousWeek = useMemo<WeekMetrics>(
    () => buildWeekMetrics(activeHabits, previousWeekStart),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeHabits, context, stepRecords, weightRecords, dailyStepsGoal],
  );

  function buildWeekMetrics(habits: Habit[], weekStart: Date): WeekMetrics {
    const from = toDateString(weekStart);
    const to = toDateString(addDays(weekStart, 6));
    const completion = calculateWeeklyCompletion(habits, from, to, context);
    const weekSteps = stepRecords.filter((record) => record.date >= from && record.date <= to);
    const averageSteps =
      weekSteps.length === 0
        ? 0
        : weekSteps.reduce((sum, record) => sum + record.steps, 0) / weekSteps.length;

    return {
      completionPercent: completion.percentage,
      completed: completion.completed,
      expected: completion.expected,
      averageSteps,
      stepGoalDays: weekSteps.filter((record) => record.steps >= dailyStepsGoal).length,
      weightRecords: weightRecords.filter((record) => record.date >= from && record.date <= to)
        .length,
    };
  }

  const weekRows = useMemo(
    () =>
      calculateWeeklyCompletion(
        activeHabits,
        toDateString(currentWeekStart),
        toDateString(addDays(currentWeekStart, 6)),
        context,
      ).byHabit,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeHabits, context],
  );

  const pendingToday =
    Math.max(0, dayCompletion.expected - dayCompletion.completed) + tasksForToday.length;

  const weeklyByHabit = useMemo(
    () =>
      new Map(
        weekRows.map((row) => [row.habit.id, { completed: row.completed, expected: row.expected }]),
      ),
    [weekRows],
  );

  // Finanzas sin montos: solo el estado del mes y los vencimientos de la semana.
  const dayOfMonth = new Date().getDate();
  const debtsDueThisWeek = financeDebts.filter((debt) => {
    if (!debt.due_day) return false;
    const diff = (debt.due_day - dayOfMonth + 31) % 31;
    return diff <= 7;
  }).length;
  const hasMovements = financeMovements.some((movement) => movement.date.startsWith(monthKey(today)));
  const financeStatus = !hasMovements
    ? { status: 'Sin movimientos', tone: 'neutral' as const }
    : financeMonth.balance >= 0
      ? { status: 'Mes en positivo', tone: 'good' as const }
      : { status: 'Mes en negativo', tone: 'warn' as const };

  const weekFrom = toDateString(currentWeekStart);
  const weekTo = toDateString(addDays(currentWeekStart, 6));
  const taskCountByDay = new Map<string, number>();
  for (const task of tasks) {
    if (task.due_date && task.due_date >= weekFrom && task.due_date <= weekTo) {
      taskCountByDay.set(task.due_date, (taskCountByDay.get(task.due_date) ?? 0) + 1);
    }
  }
  const reflectionDays = new Set(reflections.map((entry) => entry.date));
  const todayReflections = reflections
    .filter((entry) => entry.date === today)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const loading =
    profileLoading || habitsLoading || habitRecordsLoading || stepsLoading || weightLoading || goalsLoading;

  if (loading) return <LoadingState label="Cargando tu panel…" />;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm capitalize text-sand-500">{formatLongDate(today)}</p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {greeting()}
            {pendingToday > 0 ? (
              <span className="ml-2 align-middle text-sm font-bold text-brand-600 dark:text-brand-200">
                · {pendingToday} pendientes
              </span>
            ) : null}
          </h1>
        </div>
        <HeaderWeather />
      </header>

      <WeekStrip
        weekStart={currentWeekStart}
        today={today}
        taskCountByDay={taskCountByDay}
        reflectionDays={reflectionDays}
      />

      {habitsError ? <ErrorState message={habitsError} /> : null}

      {reviewTime ? (
        <Link
          href="/revision"
          className="flex items-center gap-3 rounded-3xl bg-amber-50 px-5 py-3.5 text-sm font-bold text-amber-700 transition hover:bg-amber-100 dark:bg-amber-400/10 dark:text-amber-100"
        >
          <ClipboardCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="flex-1">Se termina la semana: hacé tu revisión semanal guiada (5 minutos).</span>
          <span aria-hidden="true">→</span>
        </Link>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <DayPlan
            tasks={tasksForToday}
            today={today}
            onDone={(task: Task) => void updateTask(task.id, { done: true, done_at: new Date().toISOString() })}
            onMove={(task: Task, part: DayPart | null) => void updateTask(task.id, { day_part: part })}
          />
          <AreaOverview
            work={{
              pending: tasks.filter((task) => task.area === 'trabajo').length,
              dueSoon: deadlines.filter((deadline) => deadline.area === 'trabajo' && needsAttention(deadline)).length,
            }}
            personal={{
              pending: tasks.filter((task) => task.area === 'personal').length,
              nextDate: nextPersonalDate ? formatShortDate(nextPersonalDate.due_date) : null,
            }}
            health={{
              habitsLabel:
                dayCompletion.expected === 0 ? '—' : `${dayCompletion.completed}/${dayCompletion.expected}`,
              stepsLabel: `${formatNumber(todaySteps)} pasos (${formatPercent(
                dailyStepsGoal > 0 ? (todaySteps / dailyStepsGoal) * 100 : 0,
                0,
              )})`,
            }}
            goals={{
              active: activeGoals.length,
              averageProgress:
                goalProgress.length === 0
                  ? null
                  : goalProgress.reduce((sum, value) => sum + value, 0) / goalProgress.length,
            }}
            finance={{
              ...financeStatus,
              detail:
                debtsDueThisWeek > 0
                  ? `${debtsDueThisWeek} ${debtsDueThisWeek === 1 ? 'vencimiento' : 'vencimientos'} esta semana`
                  : 'sin vencimientos esta semana',
            }}
          />
          <TodayList
            habits={todayHabits}
            todaySteps={todaySteps}
            stepsGoal={dailyStepsGoal}
            stepsRecorded={stepRecords.some((record) => record.date === today)}
            weightRecordsThisWeek={currentWeek.weightRecords}
            weeklyByHabit={weeklyByHabit}
            onToggleHabit={(habit, next) =>
              void setRecord({ habitId: habit.id, date: today, completed: next })
            }
          />
        </div>
        <div className="space-y-5">
          <DailyJournal today={today} entries={todayReflections} onSave={(draft) => createReflection(draft)} />
          <UpcomingDeadlines title="Próximas fechas" limit={5} />
          <GoalOverview goals={goals} />
          <WeeklySummary
            current={currentWeek}
            previous={
              previousWeek.expected > 0 || previousWeek.averageSteps > 0 ? previousWeek : null
            }
            habitRows={weekRows}
          />
        </div>
      </div>
    </div>
  );
}

/** Clima de Córdoba en una línea, para el encabezado. */
function HeaderWeather() {
  const state = useJson<WeatherInfo>('/api/inicio/clima');
  if (state.status !== 'ok') return null;
  const { label } = describeWeather(state.data.code);
  return (
    <p className="tabular rounded-full bg-white px-4 py-2 text-sm text-sand-600 shadow-card dark:bg-sand-900 dark:text-sand-300">
      <span className="font-extrabold text-sand-900 dark:text-sand-100">{Math.round(state.data.temperature)}°</span>{' '}
      {label} · Córdoba
    </p>
  );
}
