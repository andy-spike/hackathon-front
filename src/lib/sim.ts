/**
 * Syndicate simulation.
 *
 * Everything here is synthetic. No broker, no keys, no model calls (ADR 0001,
 * ADR 0004). Series are generated from a fixed seed so the server render and
 * the client hydration agree; only the tick loop mutates state after mount.
 */
import { Store } from '@tanstack/store'

export type Market = 'Stocks' | 'Bonds' | 'Crypto'
export type RiskProfile = 'Conservative' | 'Balanced' | 'Growth' | 'Aggressive'

export interface Model {
  id: string
  lab: string
  name: string
}

export interface Preset {
  id: string
  name: string
  attribution: string
  market: Market
  risk: RiskProfile
  philosophy: string
  tenets: Array<string>
}

export interface Position {
  symbol: string
  label: string
  qty: number
  entry: number
  last: number
}

export interface Constraint {
  maxCash: number
  stopLoss: number
}

export interface Agent {
  id: string
  channel: number
  name: string
  presetId: string | null
  philosophy: string
  modelId: string
  market: Market
  risk: RiskProfile
  capitalShare: number
  constraint: Constraint
  positions: Array<Position>
  series: Array<number>
  /** Percent of its book held uninvested. Always under its max-cash constraint. */
  cashPct: number
  active: boolean
}

export type EventKind = 'reasoning' | 'buy' | 'sell' | 'rebalance' | 'alert'

export interface FeedEvent {
  id: number
  agentId: string
  kind: EventKind
  /** Reasoning body, or the action's justification. */
  text: string
  /** Action events only. */
  symbol?: string
  qty?: number
  price?: number
  /** Simulation minute this landed on. */
  at: number
  /** Characters already typed out. Reasoning only. */
  revealed: number
}

// --- catalogue --------------------------------------------------------------

export const MODELS: Array<Model> = [
  { id: 'gpt-5.6-sol', lab: 'OpenAI', name: 'GPT-5.6 Sol' },
  { id: 'claude-opus-5', lab: 'Anthropic', name: 'Claude Opus 5' },
  { id: 'deepseek-v4-pro', lab: 'DeepSeek', name: 'DeepSeek-V4-Pro' },
  { id: 'glm-5.3', lab: 'Z.ai', name: 'GLM-5.3' },
  { id: 'kimi-k3', lab: 'Moonshot', name: 'Kimi K3' },
  { id: 'grok-4.6', lab: 'xAI', name: 'Grok 4.6' },
]

export const MARKETS: Array<Market> = ['Stocks', 'Bonds', 'Crypto']
export const RISK_PROFILES: Array<RiskProfile> = [
  'Conservative',
  'Balanced',
  'Growth',
  'Aggressive',
]

export const PRESETS: Array<Preset> = [
  {
    id: 'value',
    name: 'Value',
    attribution: 'Buffett',
    market: 'Stocks',
    risk: 'Conservative',
    philosophy:
      'Buy a wonderful business at a fair price and hold it. I want a durable moat, an owner-operator who thinks in decades, and free cash flow I can count without adjustments. I pay for certainty, not for growth. If I cannot explain the business in a paragraph, I do not own it.',
    tenets: ['Moat over momentum', 'Owner earnings', 'Hold, do not trade', 'Margin of safety'],
  },
  {
    id: 'macro',
    name: 'Global Macro',
    attribution: 'Soros',
    market: 'Stocks',
    risk: 'Aggressive',
    philosophy:
      'Markets are wrong more often than they admit, and the crowd builds its own reality until it snaps. I look for the reflexive loop, size hard when it is confirmed, and cut without argument when the thesis breaks. Being right is not the point. Being right and large is.',
    tenets: ['Reflexivity', 'Size on conviction', 'Cut on thesis break', 'Policy is the driver'],
  },
  {
    id: 'index',
    name: 'Index',
    attribution: 'Bogle',
    market: 'Stocks',
    risk: 'Conservative',
    philosophy:
      'Do not look for the needle. Buy the haystack. Costs and turnover are the only variables I fully control, so I minimise both and let the market do the compounding. Every trade I skip is a trade that cannot hurt me.',
    tenets: ['Own the market', 'Costs are certain', 'Turnover is a tax', 'Stay the course'],
  },
  {
    id: 'momentum',
    name: 'Momentum',
    attribution: 'Trend following',
    market: 'Stocks',
    risk: 'Growth',
    philosophy:
      'Price is the only honest opinion. What has been going up tends to keep going up until it does not, so I ride the strong and starve the weak. I do not forecast; I follow, and I let the stop decide when I was wrong.',
    tenets: ['Follow price', 'Cut losers fast', 'Let winners run', 'Rank, do not predict'],
  },
  {
    id: 'growth',
    name: 'Growth',
    attribution: 'Lynch',
    market: 'Stocks',
    risk: 'Growth',
    philosophy:
      'Invest in what you can see working before Wall Street writes it up. I want a company still early in its store count, its seat count, or its category, priced below the growth it is actually delivering. Know the story, and know when the story has changed.',
    tenets: ['Buy what you know', 'PEG under one', 'Early innings', 'Watch the story'],
  },
  {
    id: 'all-weather',
    name: 'All Weather',
    attribution: 'Dalio',
    market: 'Bonds',
    risk: 'Balanced',
    philosophy:
      'I do not know which economic season is next, so I refuse to bet on one. Balance risk, not dollars, across growth up, growth down, inflation up, inflation down. The goal is a portfolio that survives every quadrant rather than one that wins a single one.',
    tenets: ['Risk parity', 'Four quadrants', 'Diversify the drivers', 'Survive first'],
  },
  {
    id: 'crypto-native',
    name: 'Crypto Native',
    attribution: 'On-chain',
    market: 'Crypto',
    risk: 'Aggressive',
    philosophy:
      'Liquidity, narrative, and the halving clock set the tape long before fundamentals do. I read flows on-chain, watch stablecoin supply as the fuel gauge, and accept drawdowns that would end a stock book. Volatility is the cost of the seat.',
    tenets: ['Flows over fundamentals', 'Narrative cycles', 'On-chain truth', 'Survive drawdowns'],
  },
]

export const presetById = (id: string | null) => PRESETS.find((p) => p.id === id) ?? null
export const modelById = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[0]

// --- deterministic generators ----------------------------------------------

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function walk(seed: number, length: number, start: number, drift: number, vol: number) {
  const rnd = mulberry32(seed)
  const out: Array<number> = [start]
  for (let i = 1; i < length; i++) {
    const shock = (rnd() - 0.5) * 2 * vol
    out.push(Math.max(0.05, out[i - 1] * (1 + drift + shock)))
  }
  return out
}

const SERIES_LEN = 160

const RISK_VOL: Record<RiskProfile, number> = {
  Conservative: 0.004,
  Balanced: 0.008,
  Growth: 0.014,
  Aggressive: 0.024,
}

/** A price walk shaped by a risk profile, for previewing an agent before it exists. */
export const syntheticWalk = (risk: RiskProfile, seed: number) =>
  walk(3300 + seed * 17, 60, 100, 0.0004, RISK_VOL[risk])

// --- instruments ------------------------------------------------------------

export interface Instrument {
  symbol: string
  label: string
  market: Market
  price: number
  changePct: number
  series: Array<number>
}

/** symbol, label, market, opening price, per-tick drift, per-tick volatility. */
const INSTRUMENT_SEED: Array<[string, string, Market, number, number, number]> = [
  ['NVDA', 'Nvidia', 'Stocks', 184.22, 0.0002, 0.0042],
  ['AAPL', 'Apple', 'Stocks', 241.9, 0.0001, 0.0026],
  ['BRK.B', 'Berkshire Hathaway B', 'Stocks', 512.4, 0.00006, 0.0017],
  ['KO', 'Coca-Cola', 'Stocks', 71.15, 0.00003, 0.0014],
  ['COST', 'Costco', 'Stocks', 948.7, 0.0001, 0.0023],
  ['VTI', 'Total Market ETF', 'Stocks', 318.05, 0.00008, 0.0018],
  ['CELH', 'Celsius Holdings', 'Stocks', 44.6, 0.00016, 0.006],
  ['ASML', 'ASML Holding', 'Stocks', 1042.3, 0.00012, 0.0039],
  ['US10Y', '10-Year Treasury', 'Bonds', 98.44, -0.00002, 0.0007],
  ['TIPS5', '5-Year TIPS', 'Bonds', 101.72, 0.00002, 0.0006],
  ['LQD', 'Investment Grade Credit', 'Bonds', 109.3, 0.00001, 0.0009],
  ['EDV', 'Extended Duration', 'Bonds', 76.9, -0.00005, 0.0021],
  ['BTC', 'Bitcoin', 'Crypto', 118420, 0.00028, 0.0072],
  ['ETH', 'Ethereum', 'Crypto', 4380.5, 0.00022, 0.0084],
  ['SOL', 'Solana', 'Crypto', 241.8, 0.00034, 0.0112],
  ['LINK', 'Chainlink', 'Crypto', 28.44, 0.00018, 0.0098],
]

function buildInstruments(): Array<Instrument> {
  return INSTRUMENT_SEED.map(([symbol, label, market, price, drift, vol], i) => {
    const series = walk(9001 + i * 37, SERIES_LEN, price, drift, vol)
    const last = series[series.length - 1]
    const prev = series[series.length - 25]
    return { symbol, label, market, price: last, changePct: (last / prev - 1) * 100, series }
  })
}

/** Opening tape, before the first tick. Live prices come off the store. */
export const INSTRUMENTS: Array<Instrument> = buildInstruments()

export const instrumentBySymbol = (symbol: string, tape = INSTRUMENTS) =>
  tape.find((i) => i.symbol === symbol)

// --- agents -----------------------------------------------------------------

interface AgentSeed {
  id: string
  name: string
  presetId: string
  modelId: string
  capitalShare: number
  maxCash: number
  stopLoss: number
  holdings: Array<[string, number]>
  drift: number
  vol: number
  active: boolean
}

const AGENT_SEEDS: Array<AgentSeed> = [
  {
    id: 'cornerstone',
    name: 'Cornerstone',
    presetId: 'value',
    modelId: 'claude-opus-5',
    capitalShare: 28,
    maxCash: 15,
    stopLoss: 12,
    holdings: [
      ['BRK.B', 92],
      ['KO', 1840],
      ['COST', 41],
    ],
    drift: 0.0004,
    vol: 0.006,
    active: true,
  },
  {
    id: 'quicksilver',
    name: 'Quicksilver',
    presetId: 'macro',
    modelId: 'gpt-5.6-sol',
    capitalShare: 18,
    maxCash: 40,
    stopLoss: 8,
    holdings: [
      ['ASML', 34],
      ['NVDA', 210],
    ],
    drift: 0.0007,
    vol: 0.021,
    active: true,
  },
  {
    id: 'ballast',
    name: 'Ballast',
    presetId: 'all-weather',
    modelId: 'deepseek-v4-pro',
    capitalShare: 22,
    maxCash: 10,
    stopLoss: 6,
    holdings: [
      ['US10Y', 1420],
      ['TIPS5', 980],
      ['LQD', 610],
    ],
    drift: 0.0002,
    vol: 0.0035,
    active: true,
  },
  {
    id: 'nightshift',
    name: 'Nightshift',
    presetId: 'crypto-native',
    modelId: 'grok-4.6',
    capitalShare: 14,
    maxCash: 25,
    stopLoss: 22,
    holdings: [
      ['BTC', 1.42],
      ['SOL', 640],
      ['ETH', 22],
    ],
    drift: 0.0012,
    vol: 0.034,
    active: true,
  },
  {
    id: 'ledger',
    name: 'Ledger',
    presetId: 'index',
    modelId: 'glm-5.3',
    capitalShare: 12,
    maxCash: 5,
    stopLoss: 20,
    holdings: [['VTI', 380]],
    drift: 0.0003,
    vol: 0.0075,
    active: true,
  },
  {
    id: 'sprout',
    name: 'Sprout',
    presetId: 'growth',
    modelId: 'kimi-k3',
    capitalShare: 6,
    maxCash: 30,
    stopLoss: 15,
    holdings: [
      ['CELH', 1900],
      ['NVDA', 48],
    ],
    drift: 0.0006,
    vol: 0.024,
    active: false,
  },
]

function buildAgent(seed: AgentSeed, index: number): Agent {
  const preset = presetById(seed.presetId)!
  const series = walk(4200 + index * 91, SERIES_LEN, 100, seed.drift, seed.vol)
  return {
    id: seed.id,
    channel: index + 1,
    name: seed.name,
    presetId: seed.presetId,
    philosophy: preset.philosophy,
    modelId: seed.modelId,
    market: preset.market,
    risk: preset.risk,
    capitalShare: seed.capitalShare,
    constraint: { maxCash: seed.maxCash, stopLoss: seed.stopLoss },
    positions: seed.holdings.map(([symbol, qty]) => {
      const inst = instrumentBySymbol(symbol)!
      return {
        symbol,
        label: inst.label,
        qty,
        entry: inst.series[Math.floor(SERIES_LEN * 0.35)],
        last: inst.price,
      }
    }),
    series,
    cashPct: Math.round(seed.maxCash * 0.55 * 10) / 10,
    active: seed.active,
  }
}

export const positionValue = (p: Position) => p.qty * p.last
export const positionPnlPct = (p: Position) => (p.last / p.entry - 1) * 100
export const agentPnlPct = (a: Agent) => (a.series[a.series.length - 1] / a.series[0] - 1) * 100

/** An agent's book is its capital share of the portfolio. Positions are its detail. */
export const agentBook = (a: Agent, s: SimState) => {
  const total = s.agents.filter((x) => x.active).reduce((sum, x) => sum + x.capitalShare, 0)
  return (portfolioValue(s) * a.capitalShare) / (total || 1)
}

/** A position's weight inside its agent's invested capital. */
export const positionWeight = (p: Position, a: Agent) => {
  const gross = a.positions.reduce((sum, x) => sum + positionValue(x), 0)
  return gross === 0 ? 0 : positionValue(p) / gross
}

export const agentCash = (a: Agent, s: SimState) => (agentBook(a, s) * a.cashPct) / 100
export const agentInvested = (a: Agent, s: SimState) => agentBook(a, s) - agentCash(a, s)

/** What the position is worth in the portfolio, scaled to the agent's book. */
export const positionBookValue = (p: Position, a: Agent, s: SimState) =>
  agentInvested(a, s) * positionWeight(p, a)

// --- reasoning scripts ------------------------------------------------------

/** Mock reasoning, keyed by philosophy. Structured so a real stream drops in. */
const REASONING: Record<string, Array<string>> = {
  value: [
    'Costco same-store numbers came in ahead again and membership renewal is holding above 92%. That renewal line is the moat, not the margin. Adding on any weakness under 940.',
    'Berkshire is trading at 1.42x book. I have paid more for less. The cash pile is optionality I am not being charged for, so I am leaving the position alone.',
    'Coca-Cola volume is flat but pricing is doing the work and the dividend has 63 years behind it. Flat volume in a business this old is not a thesis break. Holding.',
    'I looked at the semiconductor names again and I still cannot write the paragraph. If I cannot say what the business earns in ten years, it is not a value position, it is a bet. Passing.',
  ],
  macro: [
    'Two-year yields moved 14bp on the wage print while equities did not blink. That gap is the reflexive loop starting. I want exposure before the crowd re-prices the front end.',
    'The dollar is bid on a day risk assets are also bid. One of those is wrong. I am sizing into the divergence and I will know within two sessions.',
    'ASML order book is a policy instrument now, not an industrial one. Export-control headlines set the price. Trimming into strength because the next headline is not mine to see.',
    'My thesis was a steepener into the funding squeeze. The squeeze resolved without a steepener. Thesis broken, and I do not argue with a broken thesis. Cutting.',
  ],
  index: [
    'Nothing to do. VTI tracks, costs 3bp, and the only decision available to me today is whether to add. Contributions go in, turnover stays at zero.',
    'Drift has pushed equity weight 1.6pp above target. That is inside the 2pp band, so the correct action is no action. Rebalancing early is just paying spread for tidiness.',
    'Two of my sibling channels traded eleven times this week. Every one of those trades has a cost that is certain and an edge that is not. I am compounding the difference.',
  ],
  momentum: [
    'Ranking by 12-1 return, the top decile is still semis and power infrastructure. The tape has not changed its mind, so neither have I. Rotating the bottom two names out.',
    'Trailing stop hit on the industrials name at -8%. No opinion required. Out, and the capital goes to the strongest name in the ranking.',
  ],
  growth: [
    'Celsius shelf space in the convenience channel is up again and they are still under 12% of the energy category. This is early innings, and the PEG is 0.8. Adding.',
    'The story I bought was distribution expansion. Distribution expansion has now happened. If the next leg has to come from international, that is a different story than the one I own. Trimming half.',
  ],
  'all-weather': [
    'Growth-down quadrant is under-hedged after the equity rally. Long duration is cheap insurance here, so I am lifting EDV to bring the quadrant back to parity.',
    'Real yields at 2.1% pay me to hold the inflation hedge rather than charging me. Increasing TIPS toward target weight.',
    'I am not forecasting a recession. I am refusing to be positioned as if one cannot happen. Risk contribution across the four quadrants is back inside 4pp of equal.',
  ],
  'crypto-native': [
    'Stablecoin supply added $3.1B over seven days and it has not reached majors yet. Fuel is in the tank before the engine turns. Accumulating spot.',
    'SOL funding flipped positive and open interest is up 22% in two days. That is leverage, not conviction. Taking a third off into the crowded side.',
    'Exchange balances at a six-year low while the ETF desks keep buying. Supply is leaving the venue where it can be sold. I am fine holding through a 30% drawdown here.',
  ],
}

const ACTION_SCRIPTS: Record<
  string,
  Array<{ kind: Exclude<EventKind, 'reasoning'>; symbol: string; qty: number; text: string }>
> = {
  value: [
    { kind: 'buy', symbol: 'COST', qty: 4, text: 'Renewal rate holding; adding on weakness' },
    { kind: 'buy', symbol: 'KO', qty: 120, text: 'Pricing power intact, dividend covered' },
  ],
  macro: [
    { kind: 'sell', symbol: 'ASML', qty: 6, text: 'Trimming into a policy-driven print' },
    { kind: 'buy', symbol: 'NVDA', qty: 30, text: 'Front-end repricing, sizing the loop' },
    { kind: 'rebalance', symbol: 'NVDA', qty: 0, text: 'Cash to 34% pending the wage print' },
  ],
  index: [{ kind: 'rebalance', symbol: 'VTI', qty: 0, text: 'Contribution routed, zero turnover' }],
  growth: [
    { kind: 'buy', symbol: 'CELH', qty: 220, text: 'Category share still under 12%' },
    { kind: 'sell', symbol: 'CELH', qty: 180, text: 'Distribution story now priced in' },
  ],
  'all-weather': [
    { kind: 'buy', symbol: 'TIPS5', qty: 140, text: 'Real yields pay for the inflation hedge' },
    { kind: 'rebalance', symbol: 'US10Y', qty: 0, text: 'Quadrant risk back inside 4pp' },
  ],
  'crypto-native': [
    { kind: 'buy', symbol: 'BTC', qty: 0.12, text: 'Stablecoin supply front-running majors' },
    { kind: 'sell', symbol: 'SOL', qty: 180, text: 'Funding crowded, taking a third off' },
    { kind: 'alert', symbol: 'ETH', qty: 0, text: 'Drawdown 18% — stop-loss band at 22%' },
  ],
}

// --- store ------------------------------------------------------------------

export type Speed = 1 | 10 | 100

export interface SimState {
  playing: boolean
  speed: Speed
  /** Simulation minutes elapsed. */
  clock: number
  agents: Array<Agent>
  instruments: Array<Instrument>
  feed: Array<FeedEvent>
  portfolioSeries: Array<number>
  nextEventId: number
  /** Agent currently reasoning out loud, if any. */
  speakingId: string | null
}

const initialAgents = AGENT_SEEDS.map(buildAgent)

function compositeSeries(agents: Array<Agent>) {
  const active = agents.filter((a) => a.active)
  const weight = active.reduce((s, a) => s + a.capitalShare, 0)
  return Array.from({ length: SERIES_LEN }, (_, i) =>
    active.reduce((sum, a) => sum + (a.series[i] * a.capitalShare) / weight, 0),
  )
}

type SeedRow = [string, EventKind, string, string | undefined, number, number, number]

const SEED_FEED: Array<SeedRow> = [
  ['ballast', 'buy', 'Real yields pay for the inflation hedge', 'TIPS5', 140, 101.7, 14],
  [
    'ledger',
    'reasoning',
    REASONING.index[0],
    undefined,
    0,
    0,
    12,
  ],
  ['quicksilver', 'sell', 'Trimming into a policy-driven print', 'ASML', 6, 1042.3, 10],
  [
    'nightshift',
    'reasoning',
    REASONING['crypto-native'][0],
    undefined,
    0,
    0,
    8,
  ],
  ['nightshift', 'buy', 'Stablecoin supply front-running majors', 'BTC', 0.12, 118420, 7],
  [
    'cornerstone',
    'reasoning',
    REASONING.value[0],
    undefined,
    0,
    0,
    4,
  ],
  ['cornerstone', 'buy', 'Renewal rate holding; adding on weakness', 'COST', 4, 948.7, 3],
  [
    'ballast',
    'reasoning',
    REASONING['all-weather'][2],
    undefined,
    0,
    0,
    1,
  ],
]

export const PORTFOLIO_BASIS = 1_000_000
/** Simulation starts at 09:30 on day one. */
export const SESSION_OPEN = 570

export const simStore = new Store<SimState>({
  playing: true,
  speed: 1,
  clock: SESSION_OPEN,
  agents: initialAgents,
  instruments: INSTRUMENTS,
  feed: SEED_FEED.slice()
    .reverse()
    .map(([agentId, kind, text, symbol, qty, price, ago], i) => ({
      id: SEED_FEED.length - i,
      agentId,
      kind,
      text,
      symbol,
      qty,
      price,
      at: SESSION_OPEN - ago * 8,
      revealed: text.length,
    })),
  portfolioSeries: compositeSeries(initialAgents),
  nextEventId: SEED_FEED.length + 1,
  speakingId: null,
})

export const portfolioValue = (s: SimState) =>
  (s.portfolioSeries[s.portfolioSeries.length - 1] / 100) * PORTFOLIO_BASIS

export const portfolioChangePct = (s: SimState) => {
  const series = s.portfolioSeries
  return (series[series.length - 1] / series[series.length - 40] - 1) * 100
}

export const allocationByMarket = (agents: Array<Agent>) =>
  MARKETS.map((market) => ({
    market,
    pct: agents
      .filter((a) => a.active && a.market === market)
      .reduce((s, a) => s + a.capitalShare, 0),
  })).filter((row) => row.pct > 0)

// --- tick -------------------------------------------------------------------

const rnd = mulberry32(77)
const lastLine: Record<string, number> = {}

/** Advance one simulation step. Called only on the client. */
export function tick() {
  simStore.setState((s) => {
    if (!s.playing) return s

    const step = s.speed === 1 ? 1 : s.speed === 10 ? 4 : 12
    const clock = s.clock + s.speed

    const instruments = s.instruments.map((inst, i) => {
      const [, , , , drift, vol] = INSTRUMENT_SEED[i]
      const series = inst.series.slice(1)
      const prev = inst.series[inst.series.length - 1]
      const next = Math.max(
        0.01,
        prev * (1 + drift * step + (rnd() - 0.5) * 2 * vol * Math.sqrt(step)),
      )
      series.push(next)
      return {
        ...inst,
        series,
        price: next,
        changePct: (next / series[series.length - 25] - 1) * 100,
      }
    })

    const agents = s.agents.map((a) => {
      if (!a.active) return a
      const seed = AGENT_SEEDS.find((x) => x.id === a.id)!
      const series = a.series.slice(1)
      const prev = a.series[a.series.length - 1]
      series.push(
        Math.max(1, prev * (1 + seed.drift * step + (rnd() - 0.5) * 2 * seed.vol * Math.sqrt(step))),
      )
      const positions = a.positions.map((p) => ({
        ...p,
        last: instrumentBySymbol(p.symbol, instruments)?.price ?? p.last,
      }))
      return { ...a, series, positions }
    })

    // Type out the reasoning that is currently on air.
    let feed = s.feed
    const head = feed.at(0)
    if (head && head.kind === 'reasoning' && head.revealed < head.text.length) {
      const chars = 2 + Math.round(s.speed / 2)
      feed = [
        { ...head, revealed: Math.min(head.text.length, head.revealed + chars) },
        ...feed.slice(1),
      ]
      return { ...s, clock, agents, instruments, feed, portfolioSeries: compositeSeries(agents) }
    }

    let nextEventId = s.nextEventId
    let speakingId = s.speakingId

    // A finished reasoning line resolves into the action it argued for.
    if (head && head.kind === 'reasoning' && head.revealed >= head.text.length && speakingId) {
      const agent = agents.find((a) => a.id === speakingId)!
      const scripts = ACTION_SCRIPTS[agent.presetId ?? 'index'] ?? []
      if (scripts.length && rnd() < 0.55) {
        const script = scripts[Math.floor(rnd() * scripts.length)]
        const inst = instrumentBySymbol(script.symbol, instruments)
        feed = [
          {
            id: nextEventId++,
            agentId: agent.id,
            kind: script.kind,
            text: script.text,
            symbol: script.symbol,
            qty: script.qty,
            price: inst?.price ?? 0,
            at: clock,
            revealed: script.text.length,
          },
          ...feed,
        ]
      }
      speakingId = null
      return {
        ...s,
        clock,
        agents,
        instruments,
        feed: feed.slice(0, 60),
        portfolioSeries: compositeSeries(agents),
        nextEventId,
        speakingId,
      }
    }

    // Otherwise, put an agent on air.
    if (rnd() < 0.055 * Math.min(4, s.speed)) {
      const pool = agents.filter((a) => a.active)
      const agent = pool[Math.floor(rnd() * pool.length)]
      const lines = REASONING[agent.presetId ?? 'index'] ?? REASONING.index
      let idx = Math.floor(rnd() * lines.length)
      if (lines.length > 1 && idx === lastLine[agent.id]) idx = (idx + 1) % lines.length
      lastLine[agent.id] = idx
      const text = lines[idx]
      feed = [
        {
          id: nextEventId++,
          agentId: agent.id,
          kind: 'reasoning',
          text,
          at: clock,
          revealed: 0,
        },
        ...feed,
      ]
      speakingId = agent.id
    }

    return {
      ...s,
      clock,
      agents,
      instruments,
      feed: feed.slice(0, 60),
      portfolioSeries: compositeSeries(agents),
      nextEventId,
      speakingId,
    }
  })
}

export const setPlaying = (playing: boolean) =>
  simStore.setState((s) => ({ ...s, playing }))

export const setSpeed = (speed: Speed) => simStore.setState((s) => ({ ...s, speed }))

export const toggleAgent = (id: string) =>
  simStore.setState((s) => ({
    ...s,
    agents: s.agents.map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
  }))

export function addAgent(input: {
  name: string
  presetId: string | null
  philosophy: string
  modelId: string
  market: Market
  risk: RiskProfile
  capitalShare: number
  maxCash: number
  stopLoss: number
}) {
  const id = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `agent-${Date.now()}`
  simStore.setState((s) => {
    const series = walk(Date.now() % 100000, SERIES_LEN, 100, 0.0004, 0.012)
    const agent: Agent = {
      id,
      channel: s.agents.length + 1,
      name: input.name,
      presetId: input.presetId,
      philosophy: input.philosophy,
      modelId: input.modelId,
      market: input.market,
      risk: input.risk,
      capitalShare: input.capitalShare,
      constraint: { maxCash: input.maxCash, stopLoss: input.stopLoss },
      positions: [],
      series,
      cashPct: Math.min(input.maxCash, 100),
      active: true,
    }
    return { ...s, agents: [...s.agents, agent] }
  })
  return id
}

// --- formatting -------------------------------------------------------------

export const usd = (n: number, digits = 2) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })

export const compactUsd = (n: number) =>
  n >= 1000
    ? `$${(n / 1000).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}K`
    : usd(n)

export const signed = (n: number, digits = 2) =>
  `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(digits)}`

export const clockLabel = (minutes: number) => {
  const total = Math.max(0, Math.round(minutes))
  const d = Math.floor(total / 1440)
  const h = Math.floor((total % 1440) / 60)
  const m = total % 60
  return `${String(d).padStart(2, '0')}d ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
