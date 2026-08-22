/**
 * Signal Bench primitives. Every panel on the bench is built from these, so the
 * chassis stays one object instead of a stack of unrelated cards.
 */
import * as React from 'react'
import { useStore } from '@tanstack/react-store'
import { cn } from '#/lib/utils.ts'
import { simStore, tick } from '#/lib/sim.ts'

/** Drives the whole simulation. Mounted once, in the root shell. */
export function useSimClock() {
  const playing = useStore(simStore, (s) => s.playing)
  const speed = useStore(simStore, (s) => s.speed)

  React.useEffect(() => {
    if (!playing) return
    const period = speed === 1 ? 90 : speed === 10 ? 55 : 28
    const id = setInterval(tick, period)
    return () => clearInterval(id)
  }, [playing, speed])
}

/** A raised anodized plate. The only container on the bench. */
export function Plate({
  label,
  aside,
  children,
  className,
  bodyClassName,
  as: As = 'section',
}: {
  label?: React.ReactNode
  aside?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  as?: React.ElementType
}) {
  return (
    <As className={cn('plate flex min-h-0 flex-col', className)}>
      {label !== undefined && (
        <header className="flex min-h-8 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule px-3 py-1">
          <span className="engraved truncate">{label}</span>
          <span className="score-y h-px min-w-4 flex-1" />
          {aside}
        </header>
      )}
      <div className={cn('min-h-0 flex-1', bodyClassName)}>{children}</div>
    </As>
  )
}

/** Recessed well: anything that reads as a screen or a data surface. */
export function Well({
  children,
  className,
  etched,
}: {
  children?: React.ReactNode
  className?: string
  etched?: 'coarse' | 'fine'
}) {
  return (
    <div
      className={cn(
        'well relative overflow-hidden',
        etched === 'coarse' && 'etch',
        etched === 'fine' && 'etch-fine',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function Led({
  state,
  className,
}: {
  state: 'live' | 'idle' | 'off' | 'breach'
  className?: string
}) {
  const tone =
    state === 'live'
      ? 'bg-signal text-signal led-live'
      : state === 'breach'
        ? 'bg-alert text-alert led-live'
        : state === 'idle'
          ? 'bg-steel/55 text-steel/55 shadow-[0_0_4px_0_currentColor]'
          : 'bg-ink-4/40 text-transparent'
  return (
    <span
      aria-hidden
      className={cn('inline-block size-1.5 shrink-0 rounded-full', tone, className)}
    />
  )
}

/** Signed number in the bench's two-sided colour language: orange up, steel down. */
export function Delta({
  value,
  suffix = '%',
  digits = 2,
  className,
}: {
  value: number
  suffix?: string
  digits?: number
  className?: string
}) {
  const shown = Math.abs(value) < 5 * 10 ** -(digits + 1) ? 0 : value
  const up = shown >= 0
  return (
    <span
      className={cn('num tabular-nums', up ? 'text-signal-hot' : 'text-steel', className)}
    >
      {up ? '+' : '−'}
      {Math.abs(shown).toFixed(digits)}
      {suffix}
    </span>
  )
}

/**
 * Engraved meter: a recessed slot graduated into quarters, the way the bridge it
 * sits on is graduated. The bench's only bar form.
 */
export function Meter({
  pct,
  tone = 'signal',
  divisions = 4,
  scale,
  className,
}: {
  pct: number
  tone?: 'signal' | 'steel' | 'amber'
  /** Engraved graduations across the slot. 0 leaves it plain. */
  divisions?: number
  /** Full-scale reading, engraved at the right of the slot. Say what 100% is. */
  scale?: string
  className?: string
}) {
  const fill =
    tone === 'signal'
      ? 'bg-signal shadow-[0_0_8px_rgba(255,107,26,0.45)]'
      : tone === 'amber'
        ? 'bg-amber shadow-[0_0_8px_rgba(255,171,66,0.35)]'
        : 'bg-steel shadow-[0_0_8px_rgba(111,146,189,0.3)]'
  const slot = (
    <div className={cn('well relative h-1.5 rounded-[2px] p-px', scale ? 'flex-1' : className)}>
      <div
        className={cn('h-full rounded-[1px] transition-[width] duration-500 ease-out', fill)}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
      {divisions > 1 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[2px]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent 0, transparent calc(100% / ' +
              divisions +
              ' - 1px), rgba(0,0,0,0.75) calc(100% / ' +
              divisions +
              ' - 1px), rgba(0,0,0,0.75) calc(100% / ' +
              divisions +
              '))',
          }}
        />
      )}
    </div>
  )

  if (!scale) return slot

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      {slot}
      <span className="engraved dim shrink-0 leading-none">{scale}</span>
    </div>
  )
}

function pathFor(series: Array<number>, w: number, h: number, pad = 0) {
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const step = w / Math.max(1, series.length - 1)
  return series
    .map((v, i) => {
      const x = i * step
      const y = pad + (h - pad * 2) * (1 - (v - min) / span)
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
}

/**
 * The trace. The feed's signal drawn on the grid — the bench's central object,
 * not a decorative sparkline.
 */
export function Trace({
  series,
  tone = 'signal',
  filled = false,
  strokeWidth = 1.5,
  height = 40,
  marks = [],
  className,
}: {
  series: Array<number>
  tone?: 'signal' | 'steel' | 'amber' | 'ink'
  filled?: boolean
  strokeWidth?: number
  height?: number
  /** Action stamps: fractional position 0..1 along the trace. */
  marks?: Array<{ at: number; kind: 'buy' | 'sell' | 'rebalance' | 'alert' }>
  className?: string
}) {
  const w = 1000
  const h = 100
  const stroke =
    tone === 'signal'
      ? 'var(--signal)'
      : tone === 'amber'
        ? 'var(--amber)'
        : tone === 'steel'
          ? 'var(--steel)'
          : 'var(--ink-3)'
  const id = React.useId()
  const d = pathFor(series, w, h, strokeWidth)

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      style={{ height }}
      className={cn('w-full', className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={`f-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {filled && <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#f-${id})`} />}
      {marks.map((m, i) => (
        <line
          key={i}
          x1={m.at * w}
          x2={m.at * w}
          y1="0"
          y2={h}
          stroke={m.kind === 'alert' ? 'var(--alert)' : 'var(--amber)'}
          strokeOpacity={m.kind === 'rebalance' ? 0.3 : 0.5}
          strokeWidth="1"
          strokeDasharray={m.kind === 'rebalance' ? '3 4' : undefined}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ filter: `drop-shadow(0 0 3px ${stroke}66)` }}
      />
    </svg>
  )
}

/** Value + engraved label, the bench's readout cell. */
export function Cell({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <span className="engraved">{label}</span>
      <span className="num text-[15px] leading-none text-ink">{children}</span>
    </div>
  )
}

const CHIP_TONE = {
  Stocks: 'text-amber border-amber/35 bg-amber/8',
  Bonds: 'text-steel border-steel/35 bg-steel/8',
  Crypto: 'text-signal border-signal/40 bg-signal/8',
  neutral: 'text-ink-2 border-rule bg-white/3',
} as const

export function Chip({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode
  tone?: keyof typeof CHIP_TONE
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-[2px] border px-1.5 py-px text-[9.5px] font-semibold tracking-[0.14em] uppercase',
        CHIP_TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
