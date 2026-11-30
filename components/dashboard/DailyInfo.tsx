'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Flame,
  Moon,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { describeWeather, type GospelInfo, type SaintInfo, type WeatherInfo } from '@/lib/inicio/types';

const WEATHER_ICONS: Record<string, LucideIcon> = {
  sun: Sun,
  'cloud-sun': CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

export type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: T };

export function useJson<T>(url: string): Load<T> {
  const [state, setState] = useState<Load<T>>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: T) => alive && setState({ status: 'ok', data }))
      .catch(() => alive && setState({ status: 'error' }));
    return () => {
      alive = false;
    };
  }, [url]);
  return state;
}

const round = (value: number) => Math.round(value);

export function WeatherCard() {
  const state = useJson<WeatherInfo>('/api/inicio/clima');

  return (
    <section
      aria-label="Clima en Córdoba"
      className="flex flex-col gap-3 rounded-3xl bg-ocean-50 p-5 text-ocean-900 dark:bg-ocean-500/10 dark:text-ocean-50"
    >
      <span className="text-xs font-extrabold uppercase tracking-wide">Clima · Córdoba</span>

      {state.status === 'loading' ? (
        <div className="h-16 animate-pulse rounded-2xl bg-white/40" />
      ) : state.status === 'error' ? (
        <p className="text-sm font-semibold">No se pudo cargar el clima ahora.</p>
      ) : (
        (() => {
          const w = state.data;
          const { label, icon } = describeWeather(w.code);
          const Icon = !w.isDay && (icon === 'sun' || icon === 'cloud-sun') ? Moon : WEATHER_ICONS[icon] ?? Cloud;
          return (
            <>
              <div className="flex items-center gap-4">
                <Icon className="h-12 w-12 shrink-0" aria-hidden="true" />
                <div>
                  <p className="tabular text-4xl font-extrabold leading-none tracking-tight">
                    {round(w.temperature)}°
                  </p>
                  <p className="mt-1 text-sm font-bold">{label}</p>
                </div>
              </div>
              <p className="tabular flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                <span>Sensación {round(w.apparent)}°</span>
                {w.max !== null && w.min !== null ? (
                  <span>
                    Máx {round(w.max)}° · Mín {round(w.min)}°
                  </span>
                ) : null}
                {w.rainChance !== null ? (
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                    {w.rainChance}% lluvia
                  </span>
                ) : null}
              </p>
            </>
          );
        })()
      )}
    </section>
  );
}

/** Santo del día. Con `date` (YYYY-MM-DD) muestra el de ese día. */
export function SaintCard({ date }: { date?: string } = {}) {
  const state = useJson<SaintInfo>(date ? `/api/inicio/santo?date=${date}` : '/api/inicio/santo');
  const [open, setOpen] = useState(false);

  return (
    <section
      aria-label="Santo del día"
      className="flex flex-col gap-3 rounded-3xl bg-rose-50 p-5 text-rose-900 dark:bg-rose-500/10 dark:text-rose-50"
    >
      <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
        <Flame className="h-4 w-4" aria-hidden="true" />
        Santo del día
      </span>

      {state.status === 'loading' ? (
        <div className="h-10 animate-pulse rounded-2xl bg-white/40" />
      ) : state.status === 'error' ? (
        <p className="text-sm font-semibold">No se pudo cargar el santo del día ahora.</p>
      ) : (
        <>
          <p className="text-lg font-extrabold leading-snug">{state.data.name}</p>
          {state.data.others.length > 0 ? (
            <>
              {open ? (
                <ul className="flex flex-col gap-1 text-xs font-semibold opacity-90">
                  {state.data.others.map((other) => (
                    <li key={other}>{other}</li>
                  ))}
                </ul>
              ) : null}
              <div>
                <button
                  type="button"
                  onClick={() => setOpen((value) => !value)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/60 px-3 py-1.5 text-xs font-bold transition hover:bg-white dark:bg-white/10 dark:hover:bg-white/20"
                  aria-expanded={open}
                >
                  {open ? 'Ocultar' : `También se recuerda a ${state.data.others.length} más`}
                  <ChevronDown className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : null}
          <a
            href={state.data.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="self-end text-xs font-bold opacity-70 hover:underline"
          >
            Fuente: Evangelio del Día
          </a>
        </>
      )}
    </section>
  );
}

export function ToggleButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-full bg-sand-100 px-3 py-1.5 text-xs font-bold transition hover:bg-sand-200 dark:bg-white/10 dark:hover:bg-white/20"
      aria-expanded={open}
    >
      {open ? 'Mostrar menos' : 'Leer completo'}
      <ChevronDown className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} aria-hidden="true" />
    </button>
  );
}

/** Evangelio y reflexión del día. Con `date` (YYYY-MM-DD) muestra los de ese día. */
export function GospelCard({ date, defaultOpen = false }: { date?: string; defaultOpen?: boolean } = {}) {
  const state = useJson<GospelInfo>(date ? `/api/inicio/evangelio?date=${date}` : '/api/inicio/evangelio');
  const [gospelOpen, setGospelOpen] = useState(defaultOpen);
  const [reflectionOpen, setReflectionOpen] = useState(false);

  return (
    <section
      aria-label="Evangelio del día"
      className="flex flex-col gap-3 rounded-3xl bg-white p-5 text-sand-900 shadow-card dark:bg-sand-900 dark:text-sand-50"
    >
      <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        Evangelio del día
      </span>

      {state.status === 'loading' ? (
        <div className="h-16 animate-pulse rounded-2xl bg-white/40" />
      ) : state.status === 'error' ? (
        <p className="text-sm font-semibold">No se pudo cargar el evangelio ahora.</p>
      ) : (
        <>
          <div>
            {state.data.reference ? (
              <p className="text-base font-extrabold leading-snug">{state.data.reference}</p>
            ) : null}
            {state.data.liturgicalDay ? (
              <p className="mt-0.5 text-xs font-semibold opacity-80">{state.data.liturgicalDay}</p>
            ) : null}
          </div>
          <p className={cn('whitespace-pre-line text-sm leading-relaxed', !gospelOpen && 'line-clamp-3')}>
            {state.data.text}
          </p>
          <div>
            <ToggleButton open={gospelOpen} onClick={() => setGospelOpen((value) => !value)} />
          </div>

          {state.data.reflection ? (
            <div className="mt-1 flex flex-col gap-2 rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200 dark:bg-white/5 dark:ring-sand-800">
              <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Reflexión
              </span>
              {state.data.reflection.title ? (
                <p className="text-sm font-extrabold leading-snug">{state.data.reflection.title}</p>
              ) : null}
              {state.data.reflection.author || state.data.reflection.source ? (
                <p className="text-xs font-semibold opacity-80">
                  {[state.data.reflection.author, state.data.reflection.source].filter(Boolean).join(' · ')}
                </p>
              ) : null}
              <p
                className={cn(
                  'whitespace-pre-line text-sm leading-relaxed',
                  !reflectionOpen && 'line-clamp-4',
                )}
              >
                {state.data.reflection.text}
              </p>
              <div>
                <ToggleButton
                  open={reflectionOpen}
                  onClick={() => setReflectionOpen((value) => !value)}
                />
              </div>
            </div>
          ) : null}

          <a
            href={state.data.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="self-end text-xs font-bold opacity-70 hover:underline"
          >
            {state.data.translation ? `${state.data.translation} · ` : ''}Fuente: Evangelio del Día
          </a>
        </>
      )}
    </section>
  );
}

/** Franja de inicio del panel: clima de Córdoba, santo del día, evangelio y reflexión. */
export function DailyInfo() {
  return (
    <div className="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-4">
      <div className="flex flex-col gap-3 lg:gap-4">
        <WeatherCard />
        <SaintCard />
      </div>
      <GospelCard />
    </div>
  );
}
