import * as React from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { Check, CornerDownLeft } from 'lucide-react'

import { Chip, Led, Meter, Plate, Trace, Well } from '#/components/bench.tsx'
import { Button } from '#/components/ui/button.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { Slider } from '#/components/ui/slider.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select.tsx'
import { cn } from '#/lib/utils.ts'
import {
  MARKETS,
  MODELS,
  PRESETS,
  PORTFOLIO_BASIS,
  RISK_PROFILES,
  addAgent,
  modelById,
  presetById,
  simStore,
  syntheticWalk,
  usd
  
  
} from '#/lib/sim.ts'
import type {Market, RiskProfile} from '#/lib/sim.ts';

export const Route = createFileRoute('/agents/new')({ component: CreateAgent })

interface Draft {
  name: string
  presetId: string | null
  philosophy: string
  modelId: string
  market: Market
  risk: RiskProfile
  capitalShare: number
  maxCash: number
  stopLoss: number
}

const BLANK: Draft = {
  name: '',
  presetId: null,
  philosophy: '',
  modelId: 'claude-opus-5',
  market: 'Stocks',
  risk: 'Balanced',
  capitalShare: 10,
  maxCash: 20,
  stopLoss: 12,
}

/** A field the way it sits on a spec plate: engraved label, recessed control. */
function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="engraved">
        {label}
      </Label>
      {children}
      {hint && <p className="text-[11px] leading-snug text-ink-3">{hint}</p>}
    </div>
  )
}

const controlClass =
  'well h-8 rounded-[3px] border-0 bg-transparent text-[12.5px] text-ink shadow-[inset_0_2px_5px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(150,170,196,0.045)] placeholder:text-ink-3 focus-visible:ring-0 focus-visible:shadow-[inset_0_2px_5px_rgba(0,0,0,0.85),inset_0_0_0_1px_var(--signal)]'

function ShareSlider({
  label,
  value,
  onChange,
  max,
  suffix = '%',
  hint,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  max: number
  suffix?: string
  hint?: string
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="engraved">{label}</span>
        <span className="readout num text-[14px] leading-none">
          {value}
          {suffix}
        </span>
      </div>
      <Slider
        value={[value]}
        min={0}
        max={max}
        step={1}
        onValueChange={([v]) => onChange(v)}
        aria-label={label}
      />
      {hint && <p className="text-[11px] leading-snug text-ink-3">{hint}</p>}
    </div>
  )
}

/** The drafted philosophy, read back the way the feed will carry it. */
function FirstTransmission({
  name,
  channel,
  model,
  philosophy,
  market,
}: {
  name: string
  channel: number
  model: string
  philosophy: string
  market: Market
}) {
  const line = philosophy.trim()
    ? `${philosophy.trim().split('. ')[0]}. That sentence is what every ${market.toLowerCase()} position I open has to survive.`
    : ''
  const [revealed, setRevealed] = React.useState(0)

  React.useEffect(() => {
    setRevealed(0)
  }, [line])

  React.useEffect(() => {
    if (revealed >= line.length) return
    const id = setTimeout(() => setRevealed((r) => Math.min(line.length, r + 2)), 18)
    return () => clearTimeout(id)
  }, [revealed, line])

  return (
    <Plate
      className="flex-1"
      label="First transmission"
      aside={<span className="engraved dim hidden  sm:inline">Preview · mock reasoning</span>}
    >
      {line === '' ? (
        <p className="px-3 py-6 text-[12px] text-ink-3">
          Write a philosophy and this is the first thing the channel will say on the bench.
        </p>
      ) : (
        <div className="grid grid-cols-[auto_1fr] gap-x-3 px-3 py-3">
          <div className="flex items-center gap-1.5 pt-0.5">
            <Led state={revealed < line.length ? 'live' : 'idle'} />
            <span className="num text-[10px] text-ink-3">
              CH{String(channel).padStart(2, '0')}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[12px] font-semibold text-ink">{name}</span>
              <span className="engraved dim">{model}</span>
            </div>
            <p
              className={cn(
                'mt-1 max-w-[68ch] text-[12.5px] leading-[1.55]',
                revealed < line.length ? 'text-ink caret' : 'text-ink-2',
              )}
            >
              {line.slice(0, revealed)}
            </p>
          </div>
        </div>
      )}
    </Plate>
  )
}

function CreateAgent() {
  const navigate = useNavigate()
  const agents = useStore(simStore, (s) => s.agents)
  const remaining =
    100 - agents.filter((a) => a.active).reduce((sum, a) => sum + a.capitalShare, 0)
  const [draft, setDraft] = React.useState<Draft>({
    ...BLANK,
    capitalShare: Math.min(BLANK.capitalShare, Math.max(0, remaining)),
  })
  const [touchedName, setTouchedName] = React.useState(false)

  const set = <TKey extends keyof Draft>(key: TKey, value: Draft[TKey]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  function applyPreset(id: string) {
    const preset = presetById(id)!
    setDraft((d) => ({
      ...d,
      presetId: id,
      philosophy: preset.philosophy,
      market: preset.market,
      risk: preset.risk,
      name: touchedName ? d.name : preset.name,
    }))
  }

  const committed = agents.filter((a) => a.active).reduce((s, a) => s + a.capitalShare, 0)
  const overCommitted = committed + draft.capitalShare > 100
  const nameTaken = agents.some((a) => a.name.toLowerCase() === draft.name.trim().toLowerCase())
  const philosophyReady = draft.philosophy.trim().length >= 40
  const ready = draft.name.trim().length > 0 && philosophyReady && !nameTaken && !overCommitted
  const preset = presetById(draft.presetId)
  const model = modelById(draft.modelId)
  const previewSeries = React.useMemo(
    () => syntheticWalk(draft.risk, draft.capitalShare),
    [draft.risk, draft.capitalShare],
  )

  function commit() {
    if (!ready) return
    const id = addAgent({ ...draft, name: draft.name.trim() })
    navigate({ to: '/agents/$agentId', params: { agentId: id } })
  }

  return (
    <div className="grid min-h-[calc(100dvh-5.9rem)] gap-3 p-3 sm:p-4 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,300px)]">
      {/* 1 — the philosophy library */}
      <Plate label="Philosophy · presets" className="self-start" bodyClassName="divide-y divide-rule/60">
        <button
          type="button"
          onClick={() =>
            setDraft((d) => ({
              ...BLANK,
              name: d.name,
              modelId: d.modelId,
              capitalShare: d.capitalShare,
            }))
          }
          className={cn(
            'block w-full px-3 py-2.5 text-left transition-colors hover:bg-white/[0.03]',
            draft.presetId === null && 'bg-signal/6',
          )}
        >
          <div className="flex items-center gap-2">
            <Led state={draft.presetId === null ? 'live' : 'off'} />
            <span className="text-[12.5px] font-semibold text-ink">From scratch</span>
          </div>
          <p className="mt-1 pl-3.5 text-[11.5px] leading-snug text-ink-3">
            Write the philosophy in your own words. Nothing is filled in for you.
          </p>
        </button>

        {PRESETS.map((p) => {
          const selected = draft.presetId === p.id
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={cn(
                'block w-full px-3 py-2.5 text-left transition-colors hover:bg-white/[0.03]',
                selected && 'bg-signal/6',
              )}
            >
              <div className="flex items-center gap-2">
                <Led state={selected ? 'live' : 'off'} />
                <span className="text-[12.5px] font-semibold text-ink">{p.name}</span>
                <span className="engraved dim">{p.attribution}</span>
                <Chip tone={p.market} className="ml-auto">
                  {p.market}
                </Chip>
              </div>
              <p className="mt-1 line-clamp-2 pl-3.5 text-[11.5px] leading-snug text-ink-3">
                {p.philosophy}
              </p>
              <p className="engraved dim mt-1.5 pl-3.5 ">
                {p.tenets.slice(0, 3).join(' · ')}
              </p>
            </button>
          )
        })}
      </Plate>

      {/* 2 — the spec plate */}
      <div className="flex flex-col gap-3">
      <Plate
        label="Agent spec"
        aside={
          <span className="engraved dim">
            {preset ? `Started from ${preset.name}` : 'From scratch'}
          </span>
        }
      >
        <div className="space-y-5 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Agent name" htmlFor="name" hint="It gets a channel on the bench. Cornerstone, Quicksilver, Ballast.">
              <Input
                id="name"
                value={draft.name}
                placeholder="Name this agent"
                onChange={(e) => {
                  setTouchedName(true)
                  set('name', e.target.value)
                }}
                aria-invalid={nameTaken}
                className={controlClass}
              />
              {nameTaken && (
                <p className="text-[11px] text-alert">
                  Channel {agents.find((a) => a.name.toLowerCase() === draft.name.trim().toLowerCase())?.channel} already
                  runs an agent by this name. Pick another.
                </p>
              )}
            </Field>

            <Field label="Model" hint={`${model.lab} · reasoning is simulated, not called.`}>
              <Select value={draft.modelId} onValueChange={(v) => set('modelId', v)}>
                <SelectTrigger className={cn(controlClass, 'w-full')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      <span className="text-ink">{m.name}</span>
                      <span className="engraved dim ml-2 ">{m.lab}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field
            label="Philosophy"
            htmlFor="philosophy"
            hint={
              philosophyReady
                ? `${draft.philosophy.trim().length} characters. This is what the agent argues from.`
                : `${draft.philosophy.trim().length} of 40 characters minimum. Write it the way you would brief a person — “buy a wonderful business at a fair price and hold it; sell when the moat goes.”`
            }
          >
            <Textarea
              id="philosophy"
              rows={7}
              value={draft.philosophy}
              onChange={(e) => set('philosophy', e.target.value)}
              placeholder="Say what this agent buys, what it refuses, and what makes it sell."
              className={cn(
                controlClass,
                'h-auto max-w-[72ch] resize-y py-2 leading-[1.6] whitespace-pre-wrap',
              )}
            />
          </Field>

          {preset && (
            <div className="flex flex-wrap gap-1.5">
              {preset.tenets.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          )}

          <div className="score-x h-px" />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Market" hint="One agent trades one market.">
              <div className="well flex gap-px rounded-[3px] p-px">
                {MARKETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => set('market', m)}
                    aria-pressed={draft.market === m}
                    className={cn(
                      'h-7 flex-1 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors',
                      draft.market === m
                        ? 'bg-signal/18 text-signal shadow-[inset_0_0_0_1px_rgba(255,107,26,0.35)]'
                        : 'text-ink-3 hover:bg-white/6 hover:text-ink',
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Risk profile" hint="Sets position sizing and how fast it cuts.">
              <div className="well grid grid-cols-4 gap-px rounded-[3px] p-px">
                {RISK_PROFILES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => set('risk', r)}
                    aria-pressed={draft.risk === r}
                    className={cn(
                      'h-7 truncate rounded-[2px] px-0.5 text-[10px] font-medium transition-colors',
                      draft.risk === r
                        ? 'bg-signal/18 text-signal shadow-[inset_0_0_0_1px_rgba(255,107,26,0.35)]'
                        : 'text-ink-3 hover:bg-white/6 hover:text-ink',
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <div className="score-x h-px" />

          <div className="grid gap-6 sm:grid-cols-3">
            <ShareSlider
              label="Capital share"
              value={draft.capitalShare}
              onChange={(v) => set('capitalShare', v)}
              max={100 - committed}
              hint={`${usd((PORTFOLIO_BASIS * draft.capitalShare) / 100, 0)} of the portfolio. ${100 - committed}% uncommitted.`}
            />
            <ShareSlider
              label="Max cash"
              value={draft.maxCash}
              onChange={(v) => set('maxCash', v)}
              max={100}
              hint="The most it may hold uninvested."
            />
            <ShareSlider
              label="Stop-loss"
              value={draft.stopLoss}
              onChange={(v) => set('stopLoss', v)}
              max={40}
              hint="Drawdown that forces it out of a position."
            />
          </div>

          {overCommitted && (
            <p className="rounded-[3px] border border-alert/45 bg-alert/8 px-2.5 py-1.5 text-[11.5px] text-alert">
              Capital share exceeds what is left. Live channels already hold {committed}%. Lower this
              agent or mute a channel on the bench.
            </p>
          )}
        </div>
      </Plate>

      {/* 2b — what the philosophy sounds like on air */}
      <FirstTransmission
        name={draft.name.trim() || 'Unnamed agent'}
        channel={agents.length + 1}
        model={`${model.lab} ${model.name}`}
        philosophy={draft.philosophy}
        market={draft.market}
      />
      </div>

      {/* 3 — the channel it becomes */}
      <div className="flex flex-col gap-3">
        <Plate label="Channel preview">
          <div className="p-3">
            <div className="flex items-baseline gap-2">
              <span className="num text-[10px] text-ink-3">
                CH{String(agents.length + 1).padStart(2, '0')}
              </span>
              <span className="truncate text-[13px] font-semibold text-ink">
                {draft.name.trim() || 'Unnamed agent'}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <Chip tone={draft.market}>{draft.market}</Chip>
              <Chip>{draft.risk}</Chip>
              <span className="engraved dim">{model.name}</span>
            </div>

            <Well className="mt-3 h-12" etched="fine">
              <Trace series={previewSeries} height={46} strokeWidth={1.3} filled />
            </Well>

            <dl className="mt-3 space-y-2">
              {[
                ['Capital share', `${draft.capitalShare}%`, draft.capitalShare],
                ['Max cash', `${draft.maxCash}%`, draft.maxCash],
                ['Stop-loss', `${draft.stopLoss}%`, (draft.stopLoss / 40) * 100],
              ].map(([label, value, pct]) => (
                <div key={label as string}>
                  <div className="flex items-baseline justify-between">
                    <dt className="engraved">{label}</dt>
                    <dd className="num text-[12px] text-ink">{value}</dd>
                  </div>
                  <Meter pct={pct as number} className="mt-1" />
                </div>
              ))}
            </dl>

            <p className="mt-3 border-t border-rule pt-3 text-[11.5px] leading-snug text-ink-3">
              {draft.philosophy.trim()
                ? `“${draft.philosophy.trim().slice(0, 150)}${draft.philosophy.trim().length > 150 ? '…' : ''}”`
                : 'No philosophy yet. The agent has nothing to argue from.'}
            </p>
          </div>
        </Plate>

        <Plate label="Commit" className="flex-1">
          <div className="space-y-2.5 p-3">
            <ul className="space-y-1.5">
              {[
                ['Named', draft.name.trim().length > 0 && !nameTaken],
                ['Philosophy written', philosophyReady],
                ['Capital available', !overCommitted],
              ].map(([label, ok]) => (
                <li key={label as string} className="flex items-center gap-2 text-[11.5px]">
                  <Led state={ok ? 'live' : 'off'} />
                  <span className={ok ? 'text-ink-2' : 'text-ink-3'}>{label}</span>
                  {ok && <Check className="ml-auto size-3 text-signal" />}
                </li>
              ))}
            </ul>

            <Button
              type="button"
              disabled={!ready}
              onClick={commit}
              className="h-9 w-full rounded-[3px] border border-signal/50 bg-signal/16 text-[11.5px] font-bold tracking-[0.14em] text-signal-hot uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:bg-signal/26 hover:text-ink disabled:border-rule disabled:bg-transparent disabled:text-ink-3"
            >
              Put on the bench
              <CornerDownLeft className="size-3.5" />
            </Button>

            <p className="text-[11px] leading-snug text-ink-3">
              The agent starts armed and begins reasoning on the next tick. Simulated only — it
              places no real order.
            </p>
          </div>
        </Plate>
      </div>
    </div>
  )
}
