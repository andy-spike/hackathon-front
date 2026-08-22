import { Link, createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'
import { Plus } from 'lucide-react'

import { Cell, Chip, Delta, Led, Meter, Plate, Trace, Well } from '#/components/bench.tsx'
import { Feed } from '#/components/feed.tsx'
import { cn } from '#/lib/utils.ts'
import {
  PORTFOLIO_BASIS,
  agentBook,
  agentCash,
  agentPnlPct,
  allocationByMarket,
  modelById,
  portfolioChangePct,
  portfolioValue,
  presetById,
  simStore,
  toggleAgent,
  usd,
} from '#/lib/sim.ts'

export const Route = createFileRoute('/')({ component: Bench })

/** The meter bridge: one continuous instrument strip, not a row of stat cards. */
function MeterBridge() {
  const state = useStore(simStore)
  const value = portfolioValue(state)
  const changePct = portfolioChangePct(state)
  const changeAbs = (value * changePct) / 100
  const active = state.agents.filter((a) => a.active)
  const cash = active.reduce((sum, a) => sum + agentCash(a, state), 0)
  const cashPct = (cash / value) * 100
  const invested = 100 - cashPct
  const window = 160 * state.speed
  const marks = state.feed
    .filter((e) => e.kind !== 'reasoning' && state.clock - e.at < window)
    .map((e) => ({ at: 1 - (state.clock - e.at) / window, kind: e.kind as 'buy' }))

  return (
    <Plate className="overflow-hidden" bodyClassName="grid xl:grid-cols-[minmax(300px,1fr)_auto_minmax(0,1.35fr)]">
      <div className="flex flex-col justify-between gap-3 p-4">
        <div className="flex items-baseline gap-3">
          <span className="engraved">Portfolio value</span>
          <Chip>Simulated</Chip>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="readout readout-lg">{usd(value, 0)}</span>
          <span className="flex items-baseline gap-2">
            <Delta value={changePct} className="text-[15px]" />
            <span
              className={cn(
                'num text-[12px]',
                changeAbs >= 0 ? 'text-signal-hot/70' : 'text-steel/70',
              )}
            >
              {changeAbs >= 0 ? '+' : '−'}
              {usd(Math.abs(changeAbs), 0)}
            </span>
            <span className="engraved">session</span>
          </span>
        </div>
        <p className="engraved dim">
          Basis {usd(PORTFOLIO_BASIS, 0)} · synthetic prices · no real orders
        </p>
      </div>

      <span className="score-y hidden w-px xl:block" />

      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule p-4 sm:grid-cols-4 xl:border-t-0">
        <Cell label="Invested">
          {invested.toFixed(1)}
          <span className="text-ink-3">%</span>
          <Meter pct={invested} className="mt-1.5" />
        </Cell>
        <Cell label="Cash">
          {usd(cash, 0)}
          <Meter pct={cashPct} tone="steel" className="mt-1.5" />
        </Cell>
        <Cell label="Channels live">
          {active.length}
          <span className="text-ink-3">/{state.agents.length}</span>
          <Meter
            pct={(active.length / Math.max(1, state.agents.length)) * 100}
            tone="amber"
            className="mt-1.5"
          />
        </Cell>
        <Cell label="Actions · buy / sell">
          {state.feed.filter((e) => e.kind === 'buy').length}
          <span className="text-ink-3"> / </span>
          {state.feed.filter((e) => e.kind === 'sell').length}
          <Meter
            pct={
              (state.feed.filter((e) => e.kind === 'buy').length /
                Math.max(1, state.feed.filter((e) => e.kind === 'buy' || e.kind === 'sell').length)) *
              100
            }
            className="mt-1.5"
          />
        </Cell>
      </div>

      <Well className="col-span-full rounded-none border-x-0 border-b-0" etched="coarse">
        <Trace series={state.portfolioSeries} filled height={92} marks={marks} strokeWidth={1.6} />
        <div className="pointer-events-none absolute inset-y-0 right-1.5 flex flex-col justify-between py-1 text-right">
          {[Math.max(...state.portfolioSeries), Math.min(...state.portfolioSeries)].map((v, i) => (
            <span
              key={i}
              className="num text-[9px] text-ink-3 [text-shadow:0_0_5px_var(--recess),0_0_5px_var(--recess)]"
            >
              {usd((v / 100) * PORTFOLIO_BASIS, 0)}
            </span>
          ))}
        </div>
        <span className="engraved dim pointer-events-none absolute bottom-1 left-1.5 hidden rounded-[2px] bg-recess/85 px-1.5 py-0.5  sm:block">
          Session trace · action stamps in amber
        </span>
      </Well>
    </Plate>
  )
}

/** One agent per channel. The rail is the roster and the mixer at once. */
function ChannelRail() {
  const agents = useStore(simStore, (s) => s.agents)
  const speakingId = useStore(simStore, (s) => s.speakingId)
  const maxShare = Math.max(...agents.map((a) => a.capitalShare))

  return (
    <Plate
      label={`Channels · ${agents.filter((a) => a.active).length} live`}
      aside={
        <Link
          to="/agents/new"
          className="engraved inline-flex items-center gap-1 !text-ink-2 hover:!text-signal-hot"
        >
          <Plus className="size-3" />
          New
        </Link>
      }
      className="min-h-0"
      bodyClassName="divide-y divide-rule/60 overflow-y-auto"
    >
      {agents.map((agent) => {
        const pnl = agentPnlPct(agent)
        const preset = presetById(agent.presetId)
        const model = modelById(agent.modelId)
        const live = agent.active
        return (
          <div
            key={agent.id}
            className={cn(
              'group relative grid grid-cols-[auto_1fr] gap-x-2.5 px-3 py-2.5 transition-colors hover:bg-white/[0.025]',
              !live && 'opacity-45',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-y-0 left-0 w-px transition-colors',
                speakingId === agent.id ? 'bg-signal shadow-[0_0_8px_var(--signal)]' : 'bg-transparent',
              )}
            />
            <div className="flex flex-col items-center gap-1.5 pt-0.5">
              <span className="num text-[10px] text-ink-3">
                {String(agent.channel).padStart(2, '0')}
              </span>
              <Led state={speakingId === agent.id ? 'live' : live ? 'idle' : 'off'} />
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <Link
                  to="/agents/$agentId"
                  params={{ agentId: agent.id }}
                  className="truncate text-[12.5px] font-semibold text-ink hover:text-signal-hot"
                >
                  {agent.name}
                </Link>
                <Delta value={pnl} className="ml-auto text-[12px]" />
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-1">
                <Chip tone={agent.market}>{agent.market}</Chip>
                <span className="engraved dim">
                  {preset ? `${preset.name} · ${preset.attribution}` : 'Custom'}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <Well className="h-7 flex-1">
                  <Trace
                    series={agent.series.slice(-60)}
                    tone={pnl >= 0 ? 'signal' : 'steel'}
                    height={26}
                    strokeWidth={1.2}
                  />
                </Well>
                <div className="w-[52px] shrink-0">
                  <span className="num block text-right text-[11px] text-ink-2">
                    {agent.capitalShare}%
                  </span>
                  <Meter pct={(agent.capitalShare / maxShare) * 100} divisions={2} className="mt-1" />
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="engraved dim truncate ">{model.name}</span>
                <button
                  type="button"
                  onClick={() => toggleAgent(agent.id)}
                  className="engraved dim shrink-0 rounded-[2px] border border-rule px-1.5 py-0.5  opacity-0 transition group-hover:opacity-100 hover:!text-ink focus-visible:opacity-100"
                >
                  {live ? 'Mute' : 'Arm'}
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </Plate>
  )
}

function AllocationPanel() {
  const agents = useStore(simStore, (s) => s.agents)
  const state = useStore(simStore)
  const value = portfolioValue(state)
  const byMarket = allocationByMarket(agents)
  const active = agents.filter((a) => a.active)
  const totalShare = active.reduce((s, a) => s + a.capitalShare, 0)

  return (
    <Plate label="Allocation" className="min-h-0" bodyClassName="overflow-y-auto">
      <div className="space-y-3 p-3">
        {byMarket.map((row) => (
          <div key={row.market}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] text-ink">{row.market}</span>
              <span className="num text-[12px] text-ink-2">
                {((row.pct / totalShare) * 100).toFixed(1)}%
              </span>
            </div>
            <Meter
              pct={(row.pct / totalShare) * 100}
              tone={row.market === 'Bonds' ? 'steel' : row.market === 'Stocks' ? 'amber' : 'signal'}
              scale="of committed"
              className="mt-1.5"
            />
            <span className="engraved dim mt-1 block">
              {usd((value * row.pct) / totalShare, 0)}
            </span>
          </div>
        ))}
      </div>

      <div className="score-x h-px" />

      <div className="p-3">
        <span className="engraved">By channel</span>
        <div className="mt-2.5 space-y-2">
          {active
            .slice()
            .sort((a, b) => b.capitalShare - a.capitalShare)
            .map((agent) => (
              <Link
                key={agent.id}
                to="/agents/$agentId"
                params={{ agentId: agent.id }}
                className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 rounded-[2px] px-1 py-1 transition-colors hover:bg-white/[0.03]"
              >
                <span className="truncate text-[12px] text-ink-2">{agent.name}</span>
                <span className="num text-[11.5px] text-ink">{usd(agentBook(agent, state), 0)}</span>
                <Meter
                  pct={(agent.capitalShare / totalShare) * 100}
                  scale="of committed"
                  className="col-span-2"
                />
              </Link>
            ))}
        </div>
      </div>
    </Plate>
  )
}

function Bench() {
  const speakingId = useStore(simStore, (s) => s.speakingId)
  const agents = useStore(simStore, (s) => s.agents)
  const speaking = agents.find((a) => a.id === speakingId)

  return (
    <div className="flex min-h-[calc(100dvh-5.9rem)] flex-col gap-3 p-3 sm:p-4">
      <MeterBridge />

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[300px_minmax(0,1fr)_290px]">
        <ChannelRail />

        <Plate
          label="Feed · reasoning and actions"
          aside={
            <span className="flex items-center gap-1.5">
              <Led state={speaking ? 'live' : 'idle'} />
              <span className="engraved !text-ink-2">
                {speaking ? `${speaking.name} on air` : 'Standby'}
              </span>
            </span>
          }
          className="order-first min-h-[560px] xl:order-none"
          bodyClassName="overflow-y-auto"
        >
          <Feed />
        </Plate>

        <AllocationPanel />
      </div>
    </div>
  )
}
