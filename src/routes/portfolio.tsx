import { Link, createFileRoute } from '@tanstack/react-router'
import { useStore } from '@tanstack/react-store'

import { Cell, Chip, Delta, Led, Meter, Plate, Trace, Well } from '#/components/bench.tsx'
import { cn } from '#/lib/utils.ts'
import {
  MARKETS,
  PORTFOLIO_BASIS,
  agentBook,
  agentCash,
  agentPnlPct,
  allocationByMarket,
  portfolioChangePct,
  portfolioValue,
  positionBookValue,
  positionPnlPct,
  presetById,
  simStore,
  usd,
} from '#/lib/sim.ts'

export const Route = createFileRoute('/portfolio')({ component: Portfolio })

const MARKET_TONE = { Stocks: 'amber', Bonds: 'steel', Crypto: 'signal' } as const

function Portfolio() {
  const state = useStore(simStore)
  const value = portfolioValue(state)
  const changePct = portfolioChangePct(state)
  const active = state.agents.filter((a) => a.active)
  const totalShare = active.reduce((s, a) => s + a.capitalShare, 0)
  const byMarket = allocationByMarket(state.agents)
  const cash = active.reduce((sum, a) => sum + agentCash(a, state), 0)

  // Every position on the bench, rolled up by symbol.
  const rows = Object.values(
    active
      .flatMap((agent) => agent.positions.map((p) => ({ agent, p })))
      .reduce<
        Record<
          string,
          {
            symbol: string
            label: string
            market: string
            qty: number
            value: number
            pnl: number
            holders: Array<string>
          }
        >
      >((acc, { agent, p }) => {
        const v = positionBookValue(p, agent, state)
        const cur = acc[p.symbol] ?? {
          symbol: p.symbol,
          label: p.label,
          market: agent.market,
          qty: 0,
          value: 0,
          pnl: 0,
          holders: [],
        }
        cur.qty += p.qty
        cur.value += v
        cur.pnl += positionPnlPct(p) * v
        cur.holders.push(agent.name)
        acc[p.symbol] = cur
        return acc
      }, {}),
  )
    .map((r) => ({ ...r, pnl: r.pnl / Math.max(1, r.value) }))
    .sort((a, b) => b.value - a.value)

  const gross = rows.reduce((s, r) => s + r.value, 0)

  return (
    <div className="flex min-h-[calc(100dvh-5.9rem)] flex-col gap-3 p-3 sm:p-4">
      <Plate className="overflow-hidden" bodyClassName="grid xl:grid-cols-[minmax(340px,1fr)_auto_minmax(0,1.4fr)]">
        <div className="flex flex-col justify-between gap-3 p-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-[13px] font-bold tracking-[0.17em] text-ink-2 uppercase">
              Portfolio
            </h1>
            <Chip>Simulated</Chip>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="readout readout-lg">{usd(value, 0)}</span>
            <Delta value={changePct} className="text-[15px]" />
            <span className="engraved">session</span>
          </div>
          <p className="max-w-[52ch] text-[11.5px] leading-snug text-ink-3">
            One portfolio, worked by {active.length} armed {active.length === 1 ? 'agent' : 'agents'}.
            Basis {usd(PORTFOLIO_BASIS, 0)}. Prices and returns are synthetic; nothing here reflects a
            real market or a real order.
          </p>
        </div>

        <span className="score-y hidden w-px xl:block" />

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule p-4 sm:grid-cols-4 xl:border-t-0">
          <Cell label="Gross exposure">{usd(gross, 0)}</Cell>
          <Cell label="Cash">
            {usd(cash, 0)}
            <Meter pct={(cash / value) * 100} tone="steel" className="mt-1.5" />
          </Cell>
          <Cell label="Distinct holdings">{rows.length}</Cell>
          <Cell label="Capital committed">
            {totalShare}
            <span className="text-ink-3">%</span>
            <Meter pct={totalShare} className="mt-1.5" />
          </Cell>
        </div>

        <Well className="col-span-full rounded-none border-x-0 border-b-0" etched="coarse">
          <Trace series={state.portfolioSeries} filled height={120} strokeWidth={1.6} />
          <span className="engraved dim pointer-events-none absolute bottom-1 left-1.5 hidden rounded-[2px] bg-recess/85 px-1.5 py-0.5  sm:block">
            Composite of every armed channel, weighted by capital share
          </span>
        </Well>
      </Plate>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <Plate label={`Positions · ${rows.length} symbols`} bodyClassName="overflow-x-auto">
          <table className="stack-table w-full text-[12.5px] sm:min-w-[720px]">
            <thead>
              <tr className="border-b border-rule">
                {['Symbol', 'Market', 'Held by', 'Qty', 'Value', 'Weight', 'Return'].map((h, i) => (
                  <th
                    key={h}
                    className={cn('engraved px-3 py-1.5', i < 3 ? 'text-left' : 'text-right')}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/50">
              {rows.map((r) => (
                <tr key={r.symbol} className="transition-colors hover:bg-white/[0.025]">
                  <td data-label="" className="px-3 py-2">
                    <span className="num font-semibold text-amber">{r.symbol}</span>
                    <span className="ml-2 text-[11.5px] text-ink-3">{r.label}</span>
                  </td>
                  <td data-label="Market" className="px-3 py-2">
                    <Chip tone={r.market as 'Stocks'}>{r.market}</Chip>
                  </td>
                  <td data-label="Held by" className="px-3 py-2 text-[11.5px] text-ink-3">{r.holders.join(', ')}</td>
                  <td data-label="Qty" className="num px-3 py-2 text-right text-ink-2">
                    {r.qty.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                  </td>
                  <td data-label="Value" className="num px-3 py-2 text-right text-ink">{usd(r.value, 0)}</td>
                  <td data-label="Weight" className="px-3 py-2 text-right">
                    <span className="num text-ink-2">
                      {((r.value / Math.max(1, gross)) * 100).toFixed(1)}%
                    </span>
                    <Meter
                      pct={(r.value / Math.max(1, gross)) * 100}
                      divisions={2}
                      className="mt-1 ml-auto w-full min-w-14"
                    />
                  </td>
                  <td data-label="Return" className="px-3 py-2 text-right">
                    <Delta value={r.pnl} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Plate>

        <div className="flex flex-col gap-3">
          <Plate label="Allocation by market">
            <div className="space-y-3 p-3">
              {MARKETS.map((market) => {
                const row = byMarket.find((b) => b.market === market)
                const pct = row ? (row.pct / totalShare) * 100 : 0
                return (
                  <div key={market}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[12px] text-ink">{market}</span>
                      <span className="num text-[12px] text-ink-2">{pct.toFixed(1)}%</span>
                    </div>
                    <Meter pct={pct} tone={MARKET_TONE[market]} scale="of committed" className="mt-1.5" />
                    <span className="engraved dim mt-1 block">
                      {pct === 0 ? 'No armed channel trades this market' : usd((value * pct) / 100, 0)}
                    </span>
                  </div>
                )
              })}
            </div>
          </Plate>

          <Plate
            label="Allocation by channel"
            className="flex-1"
            bodyClassName="divide-y divide-rule/60"
          >
            {state.agents.map((agent) => {
              const pnl = agentPnlPct(agent)
              const preset = presetById(agent.presetId)
              return (
                <Link
                  key={agent.id}
                  to="/agents/$agentId"
                  params={{ agentId: agent.id }}
                  className={cn(
                    'block px-3 py-2.5 transition-colors hover:bg-white/[0.03]',
                    !agent.active && 'opacity-45',
                  )}
                >
                  <div className="flex items-baseline gap-2">
                    <Led state={agent.active ? 'idle' : 'off'} />
                    <span className="text-[12.5px] font-semibold text-ink">{agent.name}</span>
                    <Delta value={pnl} className="ml-auto text-[12px]" />
                  </div>
                  <div className="mt-1 flex items-baseline justify-between pl-3.5">
                    <span className="engraved dim">
                      {preset ? preset.name : 'Custom'} · {agent.market}
                    </span>
                    <span className="num text-[11.5px] text-ink-2">
                      {agent.active ? usd(agentBook(agent, state), 0) : 'Muted'}
                    </span>
                  </div>
                  <Meter
                    pct={agent.active ? (agent.capitalShare / totalShare) * 100 : 0}
                    scale="of committed"
                    className="mt-1.5"
                  />
                </Link>
              )
            })}
          </Plate>
        </div>
      </div>
    </div>
  )
}
