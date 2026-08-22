import { createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { Pause, Play } from 'lucide-react'

import { Chip, Led, Meter, Plate } from '#/components/bench.tsx'
import { Switch } from '#/components/ui/switch.tsx'
import { cn } from '#/lib/utils.ts'
import {
  MODELS,
  PORTFOLIO_BASIS,
  clockLabel,
  setPlaying,
  setSpeed,
  simStore,
  toggleAgent,
  usd
  
} from '#/lib/sim.ts'
import type {Speed} from '#/lib/sim.ts';

export const Route = createFileRoute('/settings')({ component: Settings })

const SPEEDS: Array<Speed> = [1, 10, 100]

function Row({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-6 px-4 py-3">
      <div className="min-w-0">
        <p className="text-[12.5px] text-ink">{label}</p>
        {hint && <p className="mt-0.5 max-w-[56ch] text-[11.5px] leading-snug text-ink-3">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Settings() {
  const state = useStore(simStore)
  const active = state.agents.filter((a) => a.active)
  const committed = active.reduce((s, a) => s + a.capitalShare, 0)

  return (
    <div className="grid min-h-[calc(100dvh-5.9rem)] gap-3 p-3 sm:p-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <div className="flex flex-col gap-3">
        <Plate label="Simulation" bodyClassName="divide-y divide-rule/60">
          <Row
            label="Transport"
            hint="Play, pause, and speed also live in the chassis header, on every screen."
          >
            <div className="well flex items-center gap-px rounded-[3px] p-px">
              <button
                type="button"
                onClick={() => setPlaying(!state.playing)}
                aria-label={state.playing ? 'Pause simulation' : 'Play simulation'}
                className={cn(
                  'flex h-7 w-9 items-center justify-center rounded-[2px] transition-colors',
                  state.playing
                    ? 'bg-signal/18 text-signal shadow-[inset_0_0_0_1px_rgba(255,107,26,0.35)]'
                    : 'text-ink-2 hover:bg-white/6 hover:text-ink',
                )}
              >
                {state.playing ? (
                  <Pause className="size-3 fill-current" />
                ) : (
                  <Play className="size-3 fill-current" />
                )}
              </button>
              <span className="score-x h-4 w-px" />
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  aria-pressed={state.speed === s}
                  className={cn(
                    'num h-7 rounded-[2px] px-2.5 text-[11.5px] transition-colors',
                    state.speed === s
                      ? 'bg-signal/18 text-signal shadow-[inset_0_0_0_1px_rgba(255,107,26,0.35)]'
                      : 'text-ink-3 hover:bg-white/6 hover:text-ink',
                  )}
                >
                  {s}×
                </button>
              ))}
            </div>
          </Row>

          <Row label="Sim clock" hint="Elapsed simulated time since the session opened at 09:30.">
            <span className="readout num text-[15px] leading-none">{clockLabel(state.clock)}</span>
          </Row>

          <Row
            label="Portfolio basis"
            hint="The starting value every return on the bench is measured against."
          >
            <span className="readout num text-[15px] leading-none">{usd(PORTFOLIO_BASIS, 0)}</span>
          </Row>

          <Row
            label="Trading mode"
            hint="Syndicate trades a simulated portfolio and holds no broker keys. Real trading is not built (ADR 0001)."
          >
            <div className="flex items-center gap-2">
              <Chip>Simulated</Chip>
              <span className="engraved dim">Fixed</span>
            </div>
          </Row>

          <Row
            label="Reasoning source"
            hint="Reasoning in the feed is mock text with a typewriter effect. No model is called (ADR 0004)."
          >
            <div className="flex items-center gap-2">
              <Chip>Mock stream</Chip>
              <span className="engraved dim">Fixed</span>
            </div>
          </Row>
        </Plate>

        <Plate label="Channels" className="flex-1" bodyClassName="divide-y divide-rule/60">
          {state.agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-3 px-4 py-2.5">
              <span className="num w-6 text-[10px] text-ink-3">
                {String(agent.channel).padStart(2, '0')}
              </span>
              <Led state={agent.active ? 'idle' : 'off'} />
              <span className={cn('text-[12.5px] text-ink', !agent.active && 'text-ink-3')}>
                {agent.name}
              </span>
              <Chip tone={agent.market} className="ml-1">
                {agent.market}
              </Chip>
              <span className="num ml-auto text-[12px] text-ink-2">{agent.capitalShare}%</span>
              <Switch
                checked={agent.active}
                onCheckedChange={() => toggleAgent(agent.id)}
                aria-label={`${agent.active ? 'Mute' : 'Arm'} ${agent.name}`}
              />
            </div>
          ))}
        </Plate>
      </div>

      <div className="flex flex-col gap-3">
        <Plate label="Capital">
          <div className="space-y-3 p-4">
            <div className="flex items-baseline justify-between">
              <span className="engraved">Committed</span>
              <span className="readout num text-[15px] leading-none">{committed}%</span>
            </div>
            <Meter pct={committed} />
            <p className="text-[11.5px] leading-snug text-ink-3">
              {100 - committed}% of the portfolio is uncommitted — {usd(
                (PORTFOLIO_BASIS * (100 - committed)) / 100,
                0,
              )}{' '}
              available to a new agent.
            </p>
          </div>
        </Plate>

        <Plate label="Models available" bodyClassName="divide-y divide-rule/60">
          {MODELS.map((m) => (
            <div key={m.id} className="flex items-baseline justify-between gap-3 px-4 py-2">
              <span className="text-[12.5px] text-ink">{m.name}</span>
              <span className="engraved dim">{m.lab}</span>
            </div>
          ))}
          <p className="px-4 py-2.5 text-[11.5px] leading-snug text-ink-3">
            Flagship model per lab, current as of August 2026. Selecting one sets an agent's voice in
            the feed; no request leaves the browser.
          </p>
        </Plate>

        <Plate label="Disclosure" className="flex-1">
          <p className="p-4 text-[11.5px] leading-relaxed text-ink-3">
            Every price, position, return, and line of reasoning in Syndicate is generated in the
            browser. There is no broker, no market data feed, and no model call. Nothing shown here
            is a real result, a forecast, or investment advice.
          </p>
        </Plate>
      </div>
    </div>
  )
}
