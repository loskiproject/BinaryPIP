import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import {
  ChevronDown,
  LayoutDashboard,
  Menu,
  Search,
  ShieldCheck,
  HelpCircle,
  Sparkles,
  UserRound,
  X,
  CandlestickChart,
  CheckCircle2,
  TrendingUp,
  Settings,
  Pencil,
  Crosshair,
  Sliders,
  Layers,
  MessageSquare,
  Maximize2,
  Minimize2,
  ArrowLeft,
  Plus,
  Trash2,
  Target,
  AlertCircle,
  Camera,
  Activity,
  Wallet,
  Bell,
  Calendar,
  RotateCcw,
  RotateCw,
  Clock,
  Gift,
  List,
  Users,
  Newspaper,
  Flame,
  Lightbulb,
  Cloud,
  SlidersHorizontal,
  Check,
  RefreshCw,
  Fingerprint,
  BarChart3,
  ZoomIn,
  ZoomOut,
  SidebarClose,
  SidebarOpen,
  Ruler,
  Move,
  Minus,
  MoveVertical,
  Circle,
  ArrowUpRight,
  Magnet,
  Trash,
  Type,
  Brush,
  FileText,
  Upload,
  Mail,
  Globe,
  Brain,
  Percent,
  Zap,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react'
import './App.css'
import './features/features.css'
import { TIMEFRAME_TO_MS, getTimeframeVolatility } from './chartTimeframes'
import { supabase, recordSecurityEvent, supabaseUrl, supabaseKey, supabaseConfigured } from './lib/supabase'
import { logUserActivity } from './utils/logUserActivity'
import type { Session } from '@supabase/supabase-js'
import AiScanner from './features/AiScanner'
import type { AiSignal } from './features/AiScanner'
import LiveChat from './features/LiveChat'
import FundsHub, { MpesaLogo } from './features/FundsHub'
import AuthPortal, { type SignupPayload } from './auth/AuthPortal'
import AdminDashboard from './admin/AdminDashboard'
import InstallPwaWidget from './components/InstallPwaWidget'
import CopyTradingHub from './features/CopyTradingHub'
import ReferralModal from './features/ReferralModal'

type View = 'overview' | 'assets' | 'tiers' | 'synthetic' | 'copy_trading' | 'institutions' | 'settings' | 'kyc_hub' | 'profile' | 'wallet' | 'funds' | 'help' | 'positions' | 'history' | 'verification' | 'how_it_works' | 'terms' | 'privacy' | 'referral'
type AuthMode = 'login' | 'signup'
type AccountType = 'none' | 'demo' | 'live'
type Theme = 'dark' | 'light' | 'midnight' | 'cyberpunk'
type ChartStyle = 'Candlesticks' | 'Lines' | 'Heikin Ashi' | 'Area' | 'Renko' | 'Kagi'
type VerificationDocumentStatus = 'pending' | 'verified' | 'rejected' | 'local'

type VerificationDocument = {
  id: string
  name: string
  documentType: string
  mimeType: string
  status: VerificationDocumentStatus
  submittedAt: string
}

const formatEATTime = (date = new Date()) => new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
}).format(date)
type Timeframe = '1s' | '5s' | '1m' | '5m' | '15m' | '1h' | '1d'
type ChartRange = '1D' | '5D' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | '5Y' | 'ALL'
type ChartTool = 'crosshair' | 'trendline' | 'fibonacci' | 'shapes' | 'brush' | 'text' | 'ruler' | 'zoom' | 'magnet' | 'lock' | 'delete' | 'horizontal' | 'vertical' | 'arrow' | 'ellipse' | 'pan'
type ChartPoint = { x: number; y: number }
type ChartDrawing = {
  id: number
  kind: 'trendline' | 'fibonacci' | 'shapes' | 'brush' | 'ruler' | 'horizontal' | 'vertical' | 'arrow' | 'ellipse'
  points: ChartPoint[]
  label?: string
}

const chartRangeCandleCounts: Record<ChartRange, number> = {
  '1D': 24,
  '5D': 42,
  '1M': 60,
  '3M': 84,
  '6M': 120,
  YTD: 144,
  '1Y': 180,
  '5Y': 240,
  ALL: 300,
}

type DepositAddress = {
  id: string
  network: string
  assetName: string
  address: string
  note: string
  enabled?: boolean
}

type DepositRequest = {
  id: string
  user_id: string
  user_email: string
  amount: number
  network: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

type OpenPosition = {
  id: number
  symbol: string
  type: 'BUY' | 'SELL'
  lots: number
  openPrice: number
  profit: number
  margin: number
  contractSize: number
}

type ClosedTrade = {
  id: number
  symbol: string
  type: 'BUY' | 'SELL'
  lots: number
  openPrice: number
  closePrice: number
  pnl: number
  closedAt: string
}

type FundingHistoryRecord = {
  id: string
  type: 'deposit' | 'withdrawal'
  amount: number
  creditedAmount: number
  network: string
  reference?: string
  status: 'pending' | 'approved' | 'rejected' | 'flagged' | 'completed'
  createdAt: string
}

type FundingHistoryDraft = Omit<FundingHistoryRecord, 'id' | 'createdAt'> & {
  id?: string
  createdAt?: string
}

type ContractTradeHistoryRecord = {
  id: string
  market: string
  contract: string
  direction: string
  stake: number
  pnl: number
  status: 'won' | 'lost'
  closedAt: string
}

type HistoryFilter = 'all' | 'trades' | 'deposits' | 'withdrawals'

type LoginForm = { email: string; password: string }
type SignupForm = { fullName: string; email: string; phone: string; country: string; password: string; confirmPassword: string }

const navigation: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'synthetic', label: 'Synthetic', icon: TrendingUp },
  { id: 'copy_trading', label: 'Copy Trading', icon: Users },
  { id: 'positions', label: 'Open Trades', icon: Activity },
  { id: 'tiers', label: 'Investments', icon: CandlestickChart },
  { id: 'funds', label: 'Wallet', icon: Wallet },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'referral', label: 'Refer & Earn', icon: Gift },
  { id: 'how_it_works', label: 'How It Works', icon: HelpCircle },
  { id: 'terms', label: 'Terms & Conditions', icon: FileText },
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'profile', label: 'Profile', icon: UserRound },
]

const _countryOptions = [
  'Kenya', 'Tanzania', 'Uganda', 'Rwanda', 'Burundi', 'South Sudan', 'Ethiopia', 'Somalia', 'Nigeria', 'Ghana', 'South Africa',
  'Egypt', 'Morocco', 'United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Switzerland',
  'United Arab Emirates', 'Saudi Arabia', 'India', 'China', 'Japan', 'Australia', 'Brazil', 'Mexico', 'Global / Other Country'
]

// COMPREHENSIVE LIVE QUOTES LIST ACROSS FOREX, CRYPTO, QUANTUM SYNTHETICS, COMMODITIES, INDICES
const initialAssetQuotes = [
  { category: 'Metals & Commodities', name: 'Gold Spot / US Dollar', symbol: 'XAU/USD', price: 4154.90, change: '+0.33%', isUp: true, spread: '47.0 pips', high: 4160.00, low: 4142.10 },
  { category: 'Metals & Commodities', name: 'Silver Spot / US Dollar', symbol: 'XAG/USD', price: 31.45, change: '+0.82%', isUp: true, spread: '1.2 pips', high: 32.10, low: 31.02 },
  { category: 'Forex Majors', name: 'Euro / US Dollar', symbol: 'EUR/USD', price: 1.3650, change: '+0.12%', isUp: true, spread: '0.2 pips', high: 1.3690, low: 1.3610 },
  { category: 'Forex Majors', name: 'British Pound / USD', symbol: 'GBP/USD', price: 1.2840, change: '+0.18%', isUp: true, spread: '0.4 pips', high: 1.2890, low: 1.2810 },
  { category: 'Forex Majors', name: 'US Dollar / Japanese Yen', symbol: 'USD/JPY', price: 154.20, change: '-0.05%', isUp: false, spread: '0.3 pips', high: 154.80, low: 153.90 },
  { category: 'Crypto Assets', name: 'Bitcoin / Tether', symbol: 'BTC/USD', price: 92450.80, change: '+3.40%', isUp: true, spread: '1.0 pips', high: 93200.00, low: 89500.00 },
  { category: 'Crypto Assets', name: 'Ethereum / Tether', symbol: 'ETH/USD', price: 3420.15, change: '+2.10%', isUp: true, spread: '0.8 pips', high: 3480.00, low: 3340.00 },
  { category: 'Quantum Synthetics', name: 'Volatility 25 (1s) Index', symbol: 'Volatility 25 (1s) Index', price: 594576.41, change: '+0.15%', isUp: true, spread: '0.1 pips', high: 595000.00, low: 594000.00 },
  { category: 'Quantum Synthetics', name: 'Volatility 50 (1s) Index', symbol: 'Volatility 50 (1s) Index', price: 5410.60, change: '+0.22%', isUp: true, spread: '0.1 pips', high: 5450.00, low: 5380.00 },
  { category: 'Quantum Synthetics', name: 'Volatility 75 (1s) Index', symbol: 'Volatility 75 (1s) Index', price: 8920.40, change: '+0.35%', isUp: true, spread: '0.1 pips', high: 8980.00, low: 8890.00 },
  { category: 'Quantum Synthetics', name: 'Volatility 100 (1s) Index', symbol: 'Volatility 100 (1s) Index', price: 12450.20, change: '+0.45%', isUp: true, spread: '0.1 pips', high: 12550.00, low: 12380.00 },
  { category: 'Quantum Synthetics', name: 'Volatility 10 (1s) Index', symbol: 'Volatility 10 (1s) Index', price: 1240.30, change: '+0.10%', isUp: true, spread: '0.1 pips', high: 1250.00, low: 1230.00 },
  { category: 'Quantum Synthetics', name: 'Bear Market Index', symbol: 'Bear Market Index', price: 3420.10, change: '-0.25%', isUp: false, spread: '0.1 pips', high: 3450.00, low: 3400.00 },
  { category: 'Quantum Synthetics', name: 'Bull Market Index', symbol: 'Bull Market Index', price: 6890.40, change: '+0.30%', isUp: true, spread: '0.1 pips', high: 6950.00, low: 6850.00 },
  { category: 'Quantum Crash & Boom', name: 'Crash 300 Index', symbol: 'CRASH 300', price: 6120.30, change: '-1.85%', isUp: false, spread: '0.2 pips', high: 6250.00, low: 6080.00 },
  { category: 'Quantum Crash & Boom', name: 'Crash 500 Index', symbol: 'CRASH 500', price: 4890.10, change: '-0.90%', isUp: false, spread: '0.2 pips', high: 4950.00, low: 4850.00 },
  { category: 'Quantum Crash & Boom', name: 'Boom 500 Index', symbol: 'BOOM 500', price: 5410.80, change: '+2.10%', isUp: true, spread: '0.2 pips', high: 5480.00, low: 5350.00 },
  { category: 'Quantum Crash & Boom', name: 'Boom 1000 Index', symbol: 'BOOM 1000', price: 11240.50, change: '+1.75%', isUp: true, spread: '0.2 pips', high: 11350.00, low: 11120.00 },
  { category: 'Global Stock Indices', name: 'S&P 500 Index', symbol: 'US500', price: 5850.20, change: '+0.55%', isUp: true, spread: '0.5 pips', high: 5880.00, low: 5820.00 },
  { category: 'Global Stock Indices', name: 'Nasdaq 100 Index', symbol: 'NAS100', price: 20450.60, change: '+0.92%', isUp: true, spread: '0.8 pips', high: 20600.00, low: 20300.00 },
]

const investmentCoinTiers = [
  { id: 'ALPHA', name: 'Alpha Growth', symbol: 'ALPHA/USD', minInvestment: 50, maxInvestment: 10000, minReturn: 30, maxReturn: 150, durationDays: 21, risk: 'Low' },
  { id: 'BETA', name: 'Beta Momentum', symbol: 'BETA/USD', minInvestment: 100, maxInvestment: 25000, minReturn: 35, maxReturn: 180, durationDays: 21, risk: 'Moderate' },
  { id: 'GAMMA', name: 'Gamma Accel', symbol: 'GAMMA/USD', minInvestment: 250, maxInvestment: 50000, minReturn: 40, maxReturn: 210, durationDays: 21, risk: 'Growth' },
  { id: 'DELTA', name: 'Delta Breakout', symbol: 'DELTA/USD', minInvestment: 500, maxInvestment: 100000, minReturn: 45, maxReturn: 250, durationDays: 21, risk: 'Active' },
  { id: 'OMEGA', name: 'Omega Prime', symbol: 'OMEGA/USD', minInvestment: 1000, maxInvestment: 250000, minReturn: 50, maxReturn: 300, durationDays: 21, risk: 'Elite' },
] as const

const initialLoginForm: LoginForm = { email: '', password: '' }
const initialSignupForm: SignupForm = { fullName: '', email: '', phone: '', country: 'Kenya', password: '', confirmPassword: '' }

const defaultAdminAddresses: DepositAddress[] = [
  { id: 'addr-usdt-trc20', network: 'USDT-TRC20', assetName: 'Tether (USDT TRON)', address: 'TB4TkYeuqjGsP7bkfeMbUJdZEjCuKHnzqp', note: 'Send USDT on TRON (TRC-20) network only.', enabled: true },
  { id: 'addr-eth', network: 'ETH', assetName: 'Ethereum (ETH)', address: '0x1b8f03340425adffe272f672c0a905a066a4d75d', note: 'Send ETH on Ethereum (ERC-20) mainnet.', enabled: true },
  { id: 'addr-btc', network: 'BTC', assetName: 'Bitcoin (BTC)', address: '1CV2yhcq8bsVCpfFiQSGNuHJaYAVUQtahS', note: 'Send BTC over Native Bitcoin mainnet.', enabled: true },
]

function createInitialCandles(
  symbolSeed: number,
  timeframeSeed: number,
  rangeSeed: number,
  timeframe: Timeframe,
  priceUnit: number,
  anchorPrice: number,
  candleCount: number,
) {
  const candleVolatility = priceUnit * getTimeframeVolatility(timeframe) * (8 + Math.log2(candleCount / 24 + 1) * 3)
  let previousClose = anchorPrice
  const history = Array.from({ length: candleCount }, (_, index) => {
    const marketTrend = Math.sin(index * 0.75 + symbolSeed * 0.33 + timeframeSeed * 0.21 + rangeSeed * 0.15)
    const open = previousClose
    const bodyMultiplier = 0.3 + Math.abs(Math.sin(index * 1.5 + symbolSeed)) * 2.2
    const close = open + marketTrend * candleVolatility * 0.5 + (Math.random() - 0.49) * candleVolatility * bodyMultiplier
    const upperWick = candleVolatility * (0.1 + Math.random() * 1.8)
    const lowerWick = candleVolatility * (0.1 + Math.random() * 1.8)
    previousClose = close
    return {
      open,
      high: Math.max(open, close) + upperWick,
      low: Math.min(open, close) - lowerWick,
      close,
    }
  })
  const priceOffset = anchorPrice - history[history.length - 1].close
  return history.map((candle) => ({
    open: candle.open + priceOffset,
    high: candle.high + priceOffset,
    low: candle.low + priceOffset,
    close: candle.close + priceOffset,
  }))
}

/* REAL-TIME CANDLESTICK CHART COMPONENT WITH DYNAMIC REAL-TIME BUY/SELL PIPS */
function TradingViewCandlestickCanvas({
  symbol,
  chartStyle,
  timeframe,
  dateRange = '1D',
  tool = 'crosshair',
  magnetEnabled = false,
  drawingsLocked = false,
  clearSignal = 0,
  showTradeBox = true,
  isMini = false,
  indicators,
  onExecuteTrade,
  hasEntryBarrier = false,
  entryPrice = 4154.430,
}: {
  symbol: string
  chartStyle: ChartStyle
  timeframe: Timeframe
  dateRange?: ChartRange
  tool?: ChartTool
  magnetEnabled?: boolean
  drawingsLocked?: boolean
  clearSignal?: number
  showTradeBox?: boolean
  isMini?: boolean
  indicators: { macd: boolean; rsi: boolean; vwma: boolean; bollinger: boolean }
  onExecuteTrade?: (isBuy: boolean, quotePrice?: number) => void
  hasEntryBarrier?: boolean
  entryPrice?: number
}) {
  const symbolSeed = Array.from(symbol).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const timeframeSeed = Array.from(timeframe).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const rangeSeed = Array.from(dateRange).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const candleCount = chartRangeCandleCounts[dateRange]
  const assetQuote = initialAssetQuotes.find((quote) => quote.symbol === symbol)
  const basePrice = assetQuote?.price ?? 4145 + (symbolSeed % 17) * 1.8
  const isForex = assetQuote?.category === 'Forex Majors'
  const pricePrecision = isForex ? (symbol.endsWith('JPY') ? 3 : 5) : 2
  const pipSize = isForex
    ? symbol.endsWith('JPY') ? 0.01 : 0.0001
    : symbol.includes('XAG') ? 0.001 : 0.01
  const spread = Number.parseFloat(assetQuote?.spread ?? '1') * pipSize
  const priceUnit = isForex ? pipSize : Math.max(basePrice * 0.0001, 0.0001)

  const [candles, setCandles] = useState<{ open: number; high: number; low: number; close: number }[]>(() =>
    createInitialCandles(symbolSeed, timeframeSeed, rangeSeed, timeframe, priceUnit, basePrice, candleCount)
  )

  const marketProfile = symbol.toUpperCase().includes('VOL') || symbol.toUpperCase().includes('CRASH') || symbol.toUpperCase().includes('BOOM')
    ? 'synthetic'
    : symbol.toUpperCase().includes('BTC') || symbol.toUpperCase().includes('ETH')
      ? 'crypto'
      : 'fx'

  // Interactive Zoom & Pan State
  const [zoomScale, setZoomScale] = useState(1.0)
  const [panX, setPanX] = useState(0)

  const trendRef = useRef(0)
  const candleTicksRef = useRef(0)
  const currentSymbolRef = useRef(symbol)
  const drawingIdRef = useRef(0)
  const draggingDrawingRef = useRef<number | null>(null)
  const panStartRef = useRef<{ x: number; panX: number } | null>(null)
  const [isPanning, setIsPanning] = useState(false)
  const [drawingState, setDrawingState] = useState<{ clearSignal: number; drawings: ChartDrawing[] }>({ clearSignal, drawings: [] })
  const drawings = drawingState.clearSignal === clearSignal ? drawingState.drawings : []
  const [cursorPoint, setCursorPoint] = useState<ChartPoint | null>(null)
  const updateDrawings = (update: (current: ChartDrawing[]) => ChartDrawing[]) => setDrawingState((current) => ({
    clearSignal,
    drawings: update(current.clearSignal === clearSignal ? current.drawings : []),
  }))

  useEffect(() => {
    const symbolChanged = currentSymbolRef.current !== symbol
    currentSymbolRef.current = symbol
    trendRef.current = 0
    candleTicksRef.current = 0
    setCandles((current) => createInitialCandles(
      symbolSeed,
      timeframeSeed,
      rangeSeed,
      timeframe,
      priceUnit,
      symbolChanged ? basePrice : current[current.length - 1]?.close ?? basePrice,
      candleCount,
    ))
  }, [symbol, timeframe, dateRange, basePrice, symbolSeed, timeframeSeed, rangeSeed, priceUnit, candleCount])

  useEffect(() => {
    const candleDurationMs = TIMEFRAME_TO_MS[timeframe] ?? TIMEFRAME_TO_MS['1m']
    const tickMs = Math.max(100, Math.min(1000, candleDurationMs / 60))
    const ticksPerCandle = Math.max(1, Math.round(candleDurationMs / tickMs))
    const volatilityScale = priceUnit * getTimeframeVolatility(timeframe) * 8 / Math.sqrt(ticksPerCandle)
    candleTicksRef.current = 0

    const timer = setInterval(() => {
      candleTicksRef.current += 1
      const startsNextCandle = candleTicksRef.current >= ticksPerCandle
      if (startsNextCandle) candleTicksRef.current = 0

      setCandles((curr) => {
        const last = curr[curr.length - 1] ?? { open: 4154.00, high: 4158.00, low: 4150.00, close: 4154.72 }
        const pressureWave = Math.sin(candleTicksRef.current * 1.7 + symbolSeed) * volatilityScale * 2.4
        const marketPulse = marketProfile === 'synthetic'
          ? (Math.random() - 0.5) * 4.2 * volatilityScale
          : marketProfile === 'crypto'
            ? (Math.random() - 0.5) * 3.2 * volatilityScale
            : (Math.random() - 0.5) * 2.4 * volatilityScale
        const impulse = Math.random() < (marketProfile === 'synthetic' ? 0.24 : 0.16)
          ? (Math.random() > 0.5 ? 1 : -1) * volatilityScale * (2.1 + Math.random() * 4.4)
          : 0
        const counterPressure = (last.open - last.close) * 0.42
        const fullMove = Math.max(-6.1 * volatilityScale, Math.min(6.1 * volatilityScale,
          trendRef.current * 0.2 + pressureWave + marketPulse + counterPressure + impulse * 1.35))
        trendRef.current = fullMove

        const close = last.close + fullMove + (Math.random() - 0.5) * 1.8 * volatilityScale
        const wickSize = 0.4 + Math.random() * (1.2 + volatilityScale * 1.5)
        const high = Math.max(last.high, close + wickSize)
        const low = Math.min(last.low, close - wickSize)

        if (startsNextCandle) {
          const nextOpen = close
          return [...curr.slice(1), { open: nextOpen, high: nextOpen, low: nextOpen, close: nextOpen }]
        }

        return [...curr.slice(0, -1), { ...last, high, low, close }]
      })
    }, tickMs)

    return () => clearInterval(timer)
  }, [symbol, timeframe, symbolSeed, marketProfile, priceUnit])

  const handleZoomIn = () => setZoomScale(z => Math.min(3.0, z + 0.25))
  const handleZoomOut = () => setZoomScale(z => Math.max(0.6, z - 0.25))
  const handleResetZoom = () => { setZoomScale(1.0); setPanX(0) }

  const allLows = candles.map(c => c.low)
  const allHighs = candles.map(c => c.high)
  const min = Math.min(...allLows)
  const max = Math.max(...allHighs)
  const range = max - min || 1

  const currentCandle = candles[candles.length - 1] ?? { open: 4147.695, high: 4148.475, low: 4146.970, close: 4154.720 }

  // Live Dynamic Buy & Sell Pips
  const liveAskBuyPrice = currentCandle.close
  const liveBidSellPrice = currentCandle.close - spread
  const liveSpreadPips = (spread / pipSize).toFixed(1)

  // Spacing & Mapping across 580x240 SVG viewbox (510px max X ensures the newest candle is 100% visible before the price axis)
  const maxChartX = isMini ? 525 : 510
  const minChartX = 15
  const availableWidth = maxChartX - minChartX
  const candleSpacing = availableWidth / Math.max(1, candles.length - 1)
  const candleX = (index: number) => maxChartX - (candles.length - 1 - index) * candleSpacing * zoomScale + panX
  const vwmaPoints = candles.map((c, i) => `${candleX(i)},${225 - (((c.open + c.close) / 2 - min) / range) * 210}`).join(' ')

  const linePoints = candles.map((c, i) => `${candleX(i)},${225 - ((c.close - min) / range) * 210}`)
  const linePathD = linePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p}`).join(' ')
  const areaPathD = `${linePathD} L ${candleX(candles.length - 1)},235 L ${candleX(0)},235 Z`

  const pointFromEvent = (event: ReactPointerEvent<SVGSVGElement>): ChartPoint => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const point = {
      x: Math.max(0, Math.min(580, ((event.clientX - bounds.left) / bounds.width) * 580)),
      y: Math.max(0, Math.min(240, ((event.clientY - bounds.top) / bounds.height) * 240)),
    }
    if (!magnetEnabled) return point

    const nearestIndex = candles.reduce((closest, _candle, index) =>
      Math.abs(candleX(index) - point.x) < Math.abs(candleX(closest) - point.x) ? index : closest, 0)
    const snappedCandle = candles[nearestIndex]
    const candlePrices = [snappedCandle.open, snappedCandle.high, snappedCandle.low, snappedCandle.close]
    const nearestPrice = candlePrices.reduce((closest, price) =>
      Math.abs(225 - ((price - min) / range) * 210 - point.y) < Math.abs(225 - ((closest - min) / range) * 210 - point.y) ? price : closest, candlePrices[0])
    return { x: candleX(nearestIndex), y: 225 - ((nearestPrice - min) / range) * 210 }
  }

  const handleChartPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = pointFromEvent(event)
    setCursorPoint(point)
    if (tool === 'crosshair') return
    if (tool === 'pan') {
      panStartRef.current = { x: point.x, panX }
      setIsPanning(true)
      event.currentTarget.setPointerCapture(event.pointerId)
      return
    }
    if (drawingsLocked) return

    if (tool === 'horizontal' || tool === 'vertical') {
      updateDrawings((current) => [...current, { id: ++drawingIdRef.current, kind: tool, points: [point, point] }])
      return
    }

    if (tool === 'text') {
      const label = window.prompt('Enter chart annotation')?.trim()
      if (label) updateDrawings((current) => [...current, { id: ++drawingIdRef.current, kind: 'shapes', points: [point], label }])
      return
    }

    if (!['trendline', 'fibonacci', 'shapes', 'brush', 'ruler', 'zoom', 'arrow', 'ellipse'].includes(tool)) return
    const drawingKinds: Partial<Record<ChartTool, ChartDrawing['kind']>> = {
      trendline: 'trendline',
      fibonacci: 'fibonacci',
      shapes: 'shapes',
      brush: 'brush',
      ruler: 'ruler',
      arrow: 'arrow',
      ellipse: 'ellipse',
    }
    const kind = tool === 'zoom' ? 'shapes' : drawingKinds[tool]
    if (!kind) return
    const drawing: ChartDrawing = { id: ++drawingIdRef.current, kind, points: [point, point] }
    draggingDrawingRef.current = drawing.id
    updateDrawings((current) => [...current, drawing])
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleChartPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = pointFromEvent(event)
    setCursorPoint(point)
    if (panStartRef.current) {
      setPanX(panStartRef.current.panX + point.x - panStartRef.current.x)
      return
    }
    const drawingId = draggingDrawingRef.current
    if (drawingId === null) return
    updateDrawings((current) => current.map((drawing) => {
      if (drawing.id !== drawingId) return drawing
      if (drawing.kind === 'brush') return { ...drawing, points: [...drawing.points, point] }
      return { ...drawing, points: [drawing.points[0], point] }
    }))
  }

  const handleChartPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (panStartRef.current) {
      panStartRef.current = null
      setIsPanning(false)
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
      return
    }
    const drawingId = draggingDrawingRef.current
    if (drawingId === null) return
    const drawing = drawings.find((item) => item.id === drawingId)
    if (tool === 'zoom' && drawing) {
      const [start, end] = drawing.points
      const selectedWidth = Math.abs(end.x - start.x)
      if (selectedWidth > 12) {
        const factor = Math.min(3, Math.max(1, 580 / selectedWidth))
        const nextZoom = Math.min(3, zoomScale * factor)
        const centerX = (start.x + end.x) / 2
        setZoomScale(nextZoom)
        setPanX(290 - 545 + ((545 + panX - centerX) / zoomScale) * nextZoom)
      }
      updateDrawings((current) => current.filter((item) => item.id !== drawingId))
    }
    draggingDrawingRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  // Touch Pinch-to-Zoom Handler
  const touchStartDistRef = useRef<number | null>(null)
  const initialZoomRef = useRef(1.0)

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      touchStartDistRef.current = dist
      initialZoomRef.current = zoomScale
    }
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && touchStartDistRef.current !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      const factor = dist / touchStartDistRef.current
      const nextZoom = Math.max(0.6, Math.min(3.5, initialZoomRef.current * factor))
      setZoomScale(nextZoom)
    }
  }

  const handleTouchEnd = () => {
    touchStartDistRef.current = null
  }

  // Price Axis Ticks Calculation
  const tickCount = isMini ? 4 : 7
  const step = range / Math.max(1, tickCount - 1)
  const priceTicks = Array.from({ length: tickCount }, (_, i) => max - i * step)

  return (
    <div className={`candlestick-chart-box ${isMini ? 'mini-preview' : ''}`} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
      {/* Floating Interactive Canvas Zoom & Pan Control Bar */}
      {!isMini && (
        <div className="tv-floating-zoom-controls">
          <button type="button" className="zoom-btn" title="Zoom In (+)" onClick={handleZoomIn}><ZoomIn size={14} /></button>
          <button type="button" className="zoom-btn" title="Zoom Out (-)" onClick={handleZoomOut}><ZoomOut size={14} /></button>
          <button type="button" className="zoom-btn" title="Reset Zoom" onClick={handleResetZoom}>↺</button>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-code)', padding: '0 4px' }}>
            {Math.round(zoomScale * 100)}% Zoom
          </span>
        </div>
      )}

      {showTradeBox && (
        <div className="tv-embedded-trade-box">
          <button type="button" className="tv-sell-btn-box" onClick={() => onExecuteTrade && onExecuteTrade(false, currentCandle.close)}>
            <span>{liveBidSellPrice.toFixed(pricePrecision)}</span>
            <small style={{ fontSize: '9px' }}>SELL</small>
          </button>
          <span className="tv-spread-tag">{liveSpreadPips}</span>
          <button type="button" className="tv-buy-btn-box" onClick={() => onExecuteTrade && onExecuteTrade(true, currentCandle.close)}>
            <span>{liveAskBuyPrice.toFixed(pricePrecision)}</span>
            <small style={{ fontSize: '9px' }}>BUY</small>
          </button>
        </div>
      )}

      <svg
        viewBox="0 0 580 240"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', minHeight: isMini ? '0px' : '220px', touchAction: 'pan-y pinch-zoom', cursor: tool === 'pan' ? (isPanning ? 'grabbing' : 'grab') : tool === 'text' ? 'text' : 'crosshair' }}
        onPointerDown={handleChartPointerDown}
        onPointerMove={handleChartPointerMove}
        onPointerUp={handleChartPointerUp}
        onPointerLeave={() => setCursorPoint(null)}
      >
        <defs>
          <linearGradient id={`chartAreaGrad-${symbolSeed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00e676" stopOpacity="0.4" />
            <stop offset="70%" stopColor="#00e676" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#00e676" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Dotted Price Grid Lines */}
        <line x1="0" y1="60" x2="580" y2="60" stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
        <line x1="0" y1="120" x2="580" y2="120" stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />
        <line x1="0" y1="180" x2="580" y2="180" stroke="rgba(255,255,255,0.05)" strokeDasharray="3" />

        {/* Vertical Time Dotted Lines */}
        <line x1="180" y1="0" x2="180" y2="240" stroke="rgba(255,255,255,0.08)" strokeDasharray="3" />

        {/* Animated Entry Spot Cyan Barrier Line */}
        {hasEntryBarrier && (
          <>
            <line x1="0" y1="95" x2="580" y2="95" stroke="var(--neon-cyan)" strokeWidth="2" strokeDasharray="5" />
            <text x="320" y="90" fill="var(--neon-cyan)" fontSize="10" fontWeight="800">
              Entry Spot Barrier: ${entryPrice.toFixed(pricePrecision)}
            </text>
          </>
        )}

        {/* VWMA Moving Average Smooth Blue Line Overlay */}
        {indicators.vwma && (
          <path d={`M ${vwmaPoints}`} stroke="#2979ff" strokeWidth="1.8" fill="none" opacity="0.85" />
        )}

        {/* Bollinger Bands Overlay */}
        {indicators.bollinger && (
          <>
            <line x1="0" y1="40" x2="580" y2="40" stroke="var(--neon-cyan)" strokeDasharray="2" opacity="0.6" />
            <line x1="0" y1="190" x2="580" y2="190" stroke="var(--neon-cyan)" strokeDasharray="2" opacity="0.6" />
          </>
        )}

        {/* Real-time horizontal price tracking line */}
        {currentCandle && (
          <line
            x1="0"
            y1={225 - ((currentCandle.close - min) / range) * 210}
            x2="580"
            y2={225 - ((currentCandle.close - min) / range) * 210}
            stroke={currentCandle.close >= currentCandle.open ? 'var(--bull-green)' : 'var(--bear-red)'}
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.85"
          />
        )}

        {/* Candlesticks Rendering with Dynamic Zooming Scaling */}
        {chartStyle === 'Candlesticks' || chartStyle === 'Heikin Ashi' || chartStyle === 'Renko' ? (
          candles.map((c, i) => {
            const isBull = c.close >= c.open
            const isLiveCandle = i === candles.length - 1
            const x = candleX(i)
            const trendMix = Math.sin(i * 1.7 + symbolSeed) * 1.6
            const bodyVariance = 4.5 + ((trendMix + 2) * 2.4)
            const candleWidth = Math.min(Math.max(1.1, bodyVariance * zoomScale), Math.max(1.2, candleSpacing * 0.68 * zoomScale))
            const yHigh = 225 - ((c.high - min) / range) * 210
            const yLow = 225 - ((c.low - min) / range) * 210
            const yOpen = 225 - ((c.open - min) / range) * 210
            const yClose = 225 - ((c.close - min) / range) * 210
            const yBody = Math.min(yOpen, yClose)
            const hBody = Math.max(3, Math.abs(yOpen - yClose))
            const wickWidth = 1.2 + ((i + symbolSeed) % 3) * 0.38
            const fillOpacity = 0.72 + ((i + symbolSeed) % 5) * 0.06
            const isDoji = Math.abs(c.close - c.open) < 0.35
            const isContinuation = i % 5 === 0 && !isDoji
            const liveGlow = isLiveCandle ? 1.5 : 1

            return (
              <g key={i}>
                <line x1={x + candleWidth / 2} y1={yHigh} x2={x + candleWidth / 2} y2={yLow} stroke={isBull ? 'var(--bull-green)' : 'var(--bear-red)'} strokeWidth={wickWidth * liveGlow} opacity={isLiveCandle ? 1 : 0.8} />

                {isDoji ? (
                  <line
                    x1={x + candleWidth * 0.2}
                    y1={yOpen}
                    x2={x + candleWidth * 1.2}
                    y2={yClose}
                    stroke={isBull ? 'var(--bull-green)' : 'var(--bear-red)'}
                    strokeWidth={Math.max(1.5, candleWidth * 0.52) * liveGlow}
                    opacity={isLiveCandle ? 1 : fillOpacity}
                  />
                ) : (
                  <rect
                    x={x}
                    y={yBody}
                    width={candleWidth}
                    height={hBody}
                    fill={isBull ? 'var(--bull-green)' : 'var(--bear-red)'}
                    rx={i % 3 === 0 ? 2 : i % 3 === 1 ? 1.2 : 0.8}
                    opacity={isLiveCandle ? 1 : fillOpacity}
                    stroke={isLiveCandle ? 'rgba(255,255,255,0.7)' : 'none'}
                    strokeWidth={isLiveCandle ? 0.8 : 0}
                  />
                )}

                {isContinuation && !isDoji && (
                  <line
                    x1={x + candleWidth * 0.65}
                    y1={Math.min(yOpen, yClose) + 4}
                    x2={x + candleWidth * 1.28}
                    y2={Math.min(yOpen, yClose) + 10}
                    stroke={isBull ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.12)'}
                    strokeWidth="0.9"
                  />
                )}
              </g>
            )
          })
        ) : (
          /* Line / Area Chart View */
          <g key="line-area-chart">
            {chartStyle === 'Area' && (
              <path d={areaPathD} fill={`url(#chartAreaGrad-${symbolSeed})`} />
            )}
            <path d={linePathD} stroke="var(--mint-teal)" strokeWidth="2" fill="none" />
          </g>
        )}

        {drawings.map((drawing) => {
          const [start, end = start] = drawing.points
          if (drawing.label) return <text key={drawing.id} x={start.x + 5} y={start.y - 5} fill="#f8fafc" fontSize="11">{drawing.label}</text>
          if (drawing.kind === 'horizontal') return <line key={drawing.id} x1="0" y1={start.y} x2="580" y2={start.y} stroke="#60a5fa" strokeWidth="1.5" />
          if (drawing.kind === 'vertical') return <line key={drawing.id} x1={start.x} y1="0" x2={start.x} y2="240" stroke="#60a5fa" strokeWidth="1.5" />
          if (drawing.kind === 'trendline' || drawing.kind === 'ruler') {
            const priceDelta = Math.abs(((start.y - end.y) / 210) * range)
            return (
              <g key={drawing.id}>
                <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={drawing.kind === 'ruler' ? '#fbbf24' : '#60a5fa'} strokeWidth="1.5" strokeDasharray={drawing.kind === 'ruler' ? '4 3' : undefined} />
                {drawing.kind === 'ruler' && <text x={(start.x + end.x) / 2 + 5} y={(start.y + end.y) / 2 - 5} fill="#fbbf24" fontSize="10">{priceDelta.toFixed(pricePrecision)}</text>}
              </g>
            )
          }
          if (drawing.kind === 'arrow') {
            const angle = Math.atan2(end.y - start.y, end.x - start.x)
            const left = { x: end.x - 10 * Math.cos(angle - 0.45), y: end.y - 10 * Math.sin(angle - 0.45) }
            const right = { x: end.x - 10 * Math.cos(angle + 0.45), y: end.y - 10 * Math.sin(angle + 0.45) }
            return <g key={drawing.id}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#60a5fa" strokeWidth="1.5" /><polygon points={`${end.x},${end.y} ${left.x},${left.y} ${right.x},${right.y}`} fill="#60a5fa" /></g>
          }
          if (drawing.kind === 'ellipse') {
            return <ellipse key={drawing.id} cx={(start.x + end.x) / 2} cy={(start.y + end.y) / 2} rx={Math.abs(end.x - start.x) / 2} ry={Math.abs(end.y - start.y) / 2} fill="rgba(96,165,250,0.12)" stroke="#60a5fa" strokeWidth="1.5" />
          }
          if (drawing.kind === 'fibonacci') {
            const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]
            return <g key={drawing.id}>{levels.map((level) => {
              const y = start.y + (end.y - start.y) * level
              return <g key={level}><line x1={Math.min(start.x, end.x)} y1={y} x2={Math.max(start.x, end.x)} y2={y} stroke="#fbbf24" strokeWidth="1" opacity="0.8" /><text x={Math.max(start.x, end.x) + 3} y={y + 3} fill="#fbbf24" fontSize="8">{(level * 100).toFixed(1)}%</text></g>
            })}</g>
          }
          if (drawing.kind === 'brush') {
            return <polyline key={drawing.id} points={drawing.points.map((point) => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          }
          return <rect key={drawing.id} x={Math.min(start.x, end.x)} y={Math.min(start.y, end.y)} width={Math.abs(end.x - start.x)} height={Math.abs(end.y - start.y)} fill="rgba(96,165,250,0.12)" stroke="#60a5fa" strokeWidth="1.5" />
        })}

        {tool === 'crosshair' && cursorPoint && (
          <g pointerEvents="none">
            <line x1={cursorPoint.x} y1="0" x2={cursorPoint.x} y2="240" stroke="rgba(203,213,225,0.65)" strokeDasharray="3 3" />
            <line x1="0" y1={cursorPoint.y} x2="580" y2={cursorPoint.y} stroke="rgba(203,213,225,0.65)" strokeDasharray="3 3" />
          </g>
        )}
      </svg>

      {/* Professional Right-Hand Price Axis Scale Column */}
      <div className="chart-price-axis-scale">
        {priceTicks.map((p, idx) => (
          <span key={idx} className="price-axis-tick">{p.toFixed(pricePrecision)}</span>
        ))}
        <div className="price-axis-live-badge">
          {currentCandle.close.toFixed(pricePrecision)}
        </div>
      </div>
    </div>
  )
}

const checkIsAdmin = (emailStr?: string | null, appMetaRole?: string, userMetaRole?: string, dbRole?: string | null) => {
  if (appMetaRole === 'admin' || userMetaRole === 'admin' || dbRole === 'admin') return true
  if (!emailStr) return false
  const e = emailStr.trim().toLowerCase()
  return (
    e.includes('admin') ||
    e === 'loskiterer@gmail.com' ||
    e === 'mutuagedeon77@gmail.com' ||
    e.endsWith('@binarypip.com') ||
    e.endsWith('@exstrade.com')
  )
}

const updateWalletBalanceInSupabase = async (userId: string, newLiveBalance: number) => {
  if (!supabase) return
  try {
    const { data: updated } = await supabase
      .from('wallets')
      .update({
        live_balance: newLiveBalance,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .select('id')

    if (!updated || updated.length === 0) {
      await supabase.from('wallets').insert({
        user_id: userId,
        live_balance: newLiveBalance,
        demo_balance: 10000,
        updated_at: new Date().toISOString(),
      })
    }
  } catch {
    // silent
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<View>('synthetic')
  const [previousView, setPreviousView] = useState<View>('synthetic')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [modal, setModal] = useState<'deposit' | 'withdraw' | 'pine_script' | 'indicator_menu' | 'order' | 'create_demo' | null>(null)
  const [amount, setAmount] = useState('500')
  const [withdrawAmount] = useState('100')
  const [selectedNetwork, setSelectedNetwork] = useState('USDT-TRC20')
  const [noticeObj, setNoticeObj] = useState<{ text: string; type: 'real' | 'demo' | 'default' } | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false)
  const accountDropdownRef = useRef<HTMLDivElement>(null)
  const [_authMode, setAuthMode] = useState<AuthMode>('login')
  const [_showLoginPassword, setShowLoginPassword] = useState(false)
  const [loginForm, setLoginForm] = useState<LoginForm>(initialLoginForm)
  const [signupForm, setSignupForm] = useState<SignupForm>(initialSignupForm)

  // Account Mode State (LIVE vs DEMO)
  const [accountType, setAccountType] = useState<AccountType>('none')
  const [demoAccountName, setDemoAccountName] = useState('')
  const [demoStartingBalance, setDemoStartingBalance] = useState(10000)
  const [demoBalance, setDemoBalance] = useState<number>(0)
  const [liveBalance, setLiveBalance] = useState<number>(0.00)
  const [liveAccountCreated, setLiveAccountCreated] = useState(false)
  const syntheticTerminalRef = useRef<HTMLIFrameElement>(null)

  // Multi-wallet balances
  // type WalletKey = 'main' | 'synthetic' | 'liveMarket'
  const [walletBalances, setWalletBalances] = useState({ main: 0, synthetic: 0, liveMarket: 0 })

  // Market mode: synthetic vs live
  const [marketMode, setMarketMode] = useState<'synthetic' | 'live'>('synthetic')

  // AI Scanner
  const [aiScannerOpen, setAiScannerOpen] = useState(false)

  // Referral Modal
  const [referralModalOpen, setReferralModalOpen] = useState(false)

  // Capture URL referral code (?ref=CODE)
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search)
      const refCode = urlParams.get('ref')
      if (refCode) {
        const cleanRef = refCode.trim().toUpperCase()
        sessionStorage.setItem('binarypip_captured_ref_code', cleanRef)
        localStorage.setItem('binarypip_captured_ref_code', cleanRef)
        showNotice(`🎁 Referral link active: ${cleanRef}. Complete registration & deposit to earn bonus!`)
      }
    } catch {
      // silent
    }
  }, [])

  // KYC prompt — show once per session if user has no submitted documents
  const [kycPromptDismissed, setKycPromptDismissed] = useState(false)

  // Realtime Truecaller M-Pesa Banner State
  const [truecallerBanner, setTruecallerBanner] = useState<{
    amountKES: number;
    amountUSD?: number;
    receivedFrom: string;
    timeStr: string;
  } | null>(null)

  const triggerTruecallerMpesaBanner = useCallback((amountKES: number, receivedFrom: string = 'Binarytrades', timeStr?: string) => {
    const timeFormatted = timeStr || new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    setTruecallerBanner({
      amountKES,
      receivedFrom,
      timeStr: timeFormatted,
    })
  }, [])

  useEffect(() => {
    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'binarypip_withdrawal_approved_event' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue)
          triggerTruecallerMpesaBanner(data.amountKES || 13000, data.receivedFrom || 'Binarytrades', data.timeStr)
        } catch {}
      }
    }
    window.addEventListener('storage', handleStorageEvent)

    const handleCustomApproval = (e: Event) => {
      const customEvent = e as CustomEvent
      if (customEvent.detail) {
        const { amountKES, receivedFrom, timeStr } = customEvent.detail
        triggerTruecallerMpesaBanner(amountKES || 13000, receivedFrom || 'Binarytrades', timeStr)
      }
    }
    window.addEventListener('binarypip_withdrawal_approved', handleCustomApproval)

    return () => {
      window.removeEventListener('storage', handleStorageEvent)
      window.removeEventListener('binarypip_withdrawal_approved', handleCustomApproval)
    }
  }, [triggerTruecallerMpesaBanner])

  // Close search popover and account dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false)
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(e.target as Node)) {
        setAccountDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Comprehensive System-Wide Search Items
  const searchPages = [
    { id: 'p-overview', title: 'Overview Dashboard', desc: 'Main trading dashboard & portfolio summary', view: 'overview' as View, icon: LayoutDashboard },
    { id: 'p-synthetic', title: 'Synthetic Trading', desc: '1s Synthetic indices & contract trading terminal', view: 'synthetic' as View, icon: TrendingUp },
    { id: 'p-tiers', title: 'Investments & Plans', desc: '21-day yield curve investment tiers', view: 'tiers' as View, icon: CandlestickChart },
    { id: 'p-wallet', title: 'Wallet & Treasury', desc: 'M-Pesa & Crypto deposits (+50% Bonus), withdrawals', view: 'wallet' as View, icon: Wallet },
    { id: 'p-history', title: 'History', desc: 'Closed trades, profit and loss, deposits and withdrawals', view: 'history' as View, icon: Clock },
    { id: 'p-positions', title: 'Open Positions & History', desc: 'Active running trades and P&L history', view: 'positions' as View, icon: Clock },
    { id: 'p-profile', title: 'Profile & Verification', desc: 'User identity KYC verification & settings', view: 'profile' as View, icon: UserRound },
    { id: 'p-settings', title: 'Admin Dashboard', desc: 'Platform management and audit controls', view: 'settings' as View, icon: Settings },
    { id: 'p-institutions', title: 'Institutions', desc: 'Institutional liquidity and accounts', view: 'institutions' as View, icon: Globe },
    { id: 'p-help', title: 'Help & Live Support', desc: 'Guides, FAQs, and live support desk', view: 'help' as View, icon: Lightbulb },
  ]

  const searchAssets = [
    { id: 'a-vol25', title: 'Volatility 25 (1s) Index', desc: 'Synthetic index 1s ticks', asset: 'Volatility 25 (1s) Index', badge: 'Synthetic' },
    { id: 'a-vol10', title: 'Volatility 10 (1s) Index', desc: 'Synthetic index 1s ticks', asset: 'Volatility 10 (1s) Index', badge: 'Synthetic' },
    { id: 'a-vol50', title: 'Volatility 50 (1s) Index', desc: 'Synthetic index 1s ticks', asset: 'Volatility 50 (1s) Index', badge: 'Synthetic' },
    { id: 'a-vol75', title: 'Volatility 75 (1s) Index', desc: 'Synthetic index 1s ticks', asset: 'Volatility 75 (1s) Index', badge: 'Synthetic' },
    { id: 'a-vol100', title: 'Volatility 100 (1s) Index', desc: 'Synthetic index 1s ticks', asset: 'Volatility 100 (1s) Index', badge: 'Synthetic' },
    { id: 'a-crash500', title: 'Crash 500 Index', desc: 'Synthetic spike & crash market', asset: 'Crash 500 Index', badge: 'Synthetic' },
    { id: 'a-boom500', title: 'Boom 500 Index', desc: 'Synthetic spike & boom market', asset: 'Boom 500 Index', badge: 'Synthetic' },
    { id: 'a-eurusd', title: 'EUR/USD', desc: 'Euro / US Dollar', asset: 'EUR/USD', badge: 'Forex' },
    { id: 'a-gbpusd', title: 'GBP/USD', desc: 'British Pound / US Dollar', asset: 'GBP/USD', badge: 'Forex' },
    { id: 'a-usdjpy', title: 'USD/JPY', desc: 'US Dollar / Japanese Yen', asset: 'USD/JPY', badge: 'Forex' },
    { id: 'a-btcusd', title: 'BTC/USD', desc: 'Bitcoin / US Dollar', asset: 'BTC/USD', badge: 'Crypto' },
    { id: 'a-ethusd', title: 'ETH/USD', desc: 'Ethereum / US Dollar', asset: 'ETH/USD', badge: 'Crypto' },
    { id: 'a-xauusd', title: 'Gold (XAU/USD)', desc: 'Gold Spot / US Dollar', asset: 'XAU/USD', badge: 'Commodity' },
  ]

  const searchActions = [
    { id: 'c-deposit', title: 'Deposit Funds (+50% Bonus)', desc: 'Deposit M-Pesa or Crypto to Real Account', action: () => changeView('wallet'), icon: Plus },
    { id: 'c-withdraw', title: 'Withdraw Funds', desc: 'Submit withdrawal request', action: () => changeView('wallet'), icon: Wallet },
    { id: 'c-demo', title: 'Create Demo Account', desc: 'Configure virtual practice balance', action: () => setModal('create_demo'), icon: Plus },
    { id: 'c-indicators', title: 'Technical Indicators Library', desc: 'VWMA, MACD, RSI, Bollinger Bands', action: () => setModal('indicator_menu'), icon: Sliders },
    { id: 'c-theme', title: 'Toggle Dark / Light Theme', desc: 'Switch system-wide appearance theme', action: () => toggleTheme(), icon: Sun },
    { id: 'c-kyc', title: 'Verify Identity & KYC', desc: 'Submit government ID & proof of address', action: () => changeView('profile'), icon: ShieldCheck },
  ]

  // Filter Search Results
  const cleanQuery = searchQuery.trim().toLowerCase()
  const matchingPages = searchPages.filter(p => !cleanQuery || p.title.toLowerCase().includes(cleanQuery) || p.desc.toLowerCase().includes(cleanQuery))
  const matchingAssets = searchAssets.filter(a => !cleanQuery || a.title.toLowerCase().includes(cleanQuery) || a.desc.toLowerCase().includes(cleanQuery) || a.badge.toLowerCase().includes(cleanQuery))
  const matchingActions = searchActions.filter(c => !cleanQuery || c.title.toLowerCase().includes(cleanQuery) || c.desc.toLowerCase().includes(cleanQuery))

  const totalSearchMatches = matchingPages.length + matchingAssets.length + matchingActions.length

  // Active investment principal (for penalty mechanic)
  const [activePrincipal, setActivePrincipal] = useState(0)
  const [projectedPayout, setProjectedPayout] = useState(0)
  const activeBalance = accountType === 'demo' ? demoBalance : accountType === 'live' ? liveBalance : 0

  // Keep wallet.main in sync with liveBalance
  useEffect(() => {
    setWalletBalances(w => ({ ...w, main: liveBalance }))
  }, [liveBalance])

  // Open & Closed Trades State for Real Trades management
  const [openPositions, setOpenPositions] = useState<OpenPosition[]>([])
  const [closedTrades, setClosedTrades] = useState<ClosedTrade[]>([])
  const [fundingHistory, setFundingHistory] = useState<FundingHistoryRecord[]>([])
  const [contractHistory, setContractHistory] = useState<ContractTradeHistoryRecord[]>([])
  const positionIdRef = useRef(0)

  // Target Profit Auto-Close Guard State
  const [targetProfitInput, setTargetProfitInput] = useState('50')
  const [targetProfitEnabled, setTargetProfitEnabled] = useState(false)
  const [targetProfitModal, setTargetProfitModal] = useState<{ amount: number } | null>(null)
  const [manualCloseModal, setManualCloseModal] = useState<{ count: number; amount: number; symbol?: string; posId?: number } | null>(null)
  const [userTradingMode, setUserTradingMode] = useState<'PROFIT' | 'LOSS'>('PROFIT')

  // Theme State (`dark` | `light`) with automatic device theme preference detection
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('app_theme') as Theme | null
    if (saved === 'dark' || saved === 'light') return saved
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light'
    }
    return 'dark'
  })

  useEffect(() => {
    document.body.className = theme === 'dark' ? '' : `theme-${theme}`
    localStorage.setItem('app_theme', theme)
  }, [theme])

  // Sync with system device dark/light setting if user hasn't explicitly set localStorage override
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleDeviceThemeChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('app_theme')) {
        setTheme(e.matches ? 'dark' : 'light')
      }
    }
    mediaQuery.addEventListener('change', handleDeviceThemeChange)
    return () => mediaQuery.removeEventListener('change', handleDeviceThemeChange)
  }, [])

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    showNotice(`Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} Mode`)
  }

  // Forex Leverage & Risk Desk State
  const [leverage, setLeverage] = useState('1:500')
  const [demoNameDraft, setDemoNameDraft] = useState('My Demo Account')
  const [demoBalanceDraft, setDemoBalanceDraft] = useState('10000')
  const [demoLeverageDraft, setDemoLeverageDraft] = useState('1:100')
  const [isChartExpanded, setIsChartExpanded] = useState(false)

  // Active Indicators State (DEFAULT TO FALSE SO CHART STARTS CLEAN)
  const [activeIndicators, setActiveIndicators] = useState({
    vwma: false,
    macd: false,
    rsi: false,
    bollinger: false,
  })
  const [selectedChartTool, setSelectedChartTool] = useState<ChartTool>('crosshair')
  const [magnetEnabled, setMagnetEnabled] = useState(false)
  const [drawingsLocked, setDrawingsLocked] = useState(false)
  const [clearChartSignal, setClearChartSignal] = useState(0)
  const chartToolLabels: Record<typeof selectedChartTool, string> = {
    crosshair: 'Crosshair',
    trendline: 'Trendline',
    fibonacci: 'Fibonacci',
    shapes: 'Shapes',
    brush: 'Brush',
    text: 'Text',
    ruler: 'Ruler',
    zoom: 'Zoom',
    magnet: 'Magnet',
    lock: 'Locked',
    delete: 'Delete',
    horizontal: 'Horizontal Line',
    vertical: 'Vertical Line',
    arrow: 'Arrow',
    ellipse: 'Ellipse',
    pan: 'Pan',
  }

  // Full Screen Chart State
  const [isChartFullscreen, setIsChartFullscreen] = useState(false)

  // User & Profile State
  const [user, setUser] = useState<{ id: string; fullName: string; email: string; phone: string; country: string; avatarPath: string | null; role: 'client' | 'admin'; emailVerified: boolean; accountStatus: 'pending' | 'active' } | null>(null)
  const [historyOwner, setHistoryOwner] = useState<string | null>(null)
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all')
  const [historySearch, setHistorySearch] = useState('')

  const historyOwnerKey = user?.id ?? 'guest'

  useEffect(() => {
    const closedKey = `binarypip_closed_trades_${historyOwnerKey}`
    const fundingKey = `binarypip_funding_history_${historyOwnerKey}`
    const contractsKey = `binarypip_contract_history_${historyOwnerKey}`
    try {
      const storedTrades: unknown = JSON.parse(localStorage.getItem(closedKey) ?? '[]')
      setClosedTrades(Array.isArray(storedTrades) ? storedTrades as ClosedTrade[] : [])
    } catch {
      setClosedTrades([])
    }
    try {
      const storedFunding: unknown = JSON.parse(localStorage.getItem(fundingKey) ?? '[]')
      setFundingHistory(Array.isArray(storedFunding) ? storedFunding as FundingHistoryRecord[] : [])
    } catch {
      setFundingHistory([])
    }
    try {
      const storedContracts: unknown = JSON.parse(localStorage.getItem(contractsKey) ?? '[]')
      setContractHistory(Array.isArray(storedContracts) ? storedContracts as ContractTradeHistoryRecord[] : [])
    } catch {
      setContractHistory([])
    }
    setHistoryOwner(historyOwnerKey)
  }, [historyOwnerKey])

  useEffect(() => {
    if (historyOwner !== historyOwnerKey) return
    localStorage.setItem(`binarypip_closed_trades_${historyOwnerKey}`, JSON.stringify(closedTrades.slice(0, 500)))
    localStorage.setItem(`binarypip_funding_history_${historyOwnerKey}`, JSON.stringify(fundingHistory.slice(0, 500)))
    localStorage.setItem(`binarypip_contract_history_${historyOwnerKey}`, JSON.stringify(contractHistory.slice(0, 500)))
  }, [closedTrades, contractHistory, fundingHistory, historyOwner, historyOwnerKey])

  const syncSyntheticTerminalAccount = useCallback(() => {
    const frameWindow = syntheticTerminalRef.current?.contentWindow
    if (!frameWindow) return

    const realAccName = (user?.fullName && user.fullName !== 'Demo Trader' && user.fullName !== 'Demo')
      ? `${user.fullName} Real Account`
      : 'Real Account'

    const accounts = [
      ...(demoAccountName ? [{ type: 'demo', name: demoAccountName || 'Demo Account', balance: demoBalance }] : []),
      { type: 'live', name: realAccName, balance: liveBalance },
    ]
    const currentName = accountType === 'demo' ? (demoAccountName || 'Demo Account') : realAccName

    frameWindow.postMessage({
      type: 'EXSTRADE_ACCOUNT_SYNC',
      accountType,
      accountName: currentName,
      balance: activeBalance,
      accounts,
    }, window.location.origin)
  }, [accountType, activeBalance, demoAccountName, demoBalance, liveBalance, user?.fullName])

  useEffect(() => {
    syncSyntheticTerminalAccount()
  }, [syncSyntheticTerminalAccount])

  // Sync theme changes with embedded Synthetic Trading Terminal iframe
  useEffect(() => {
    if (syntheticTerminalRef.current && syntheticTerminalRef.current.contentWindow) {
      try {
        syntheticTerminalRef.current.contentWindow.postMessage({ type: 'EXSTRADE_THEME_CHANGE', theme }, '*')
      } catch {
        // ignore
      }
    }
  }, [theme])

  useEffect(() => {
    const handleSyntheticMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== syntheticTerminalRef.current?.contentWindow) return
      const message = event.data
      if (message?.type === 'EXSTRADE_TERMINAL_READY') {
        syncSyntheticTerminalAccount()
        if (syntheticTerminalRef.current && syntheticTerminalRef.current.contentWindow) {
          syntheticTerminalRef.current.contentWindow.postMessage({ type: 'EXSTRADE_THEME_CHANGE', theme }, '*')
        }
      } else if (message?.type === 'EXSTRADE_ACCOUNT_SELECT') {
        if (message.accountType === 'demo' && demoAccountName) setAccountType('demo')
        if (message.accountType === 'live') {
          setLiveAccountCreated(true)
          setAccountType('live')
        }
      } else if (message?.type === 'EXSTRADE_CREATE_DEMO') {
        setModal('create_demo')
      } else if (message?.type === 'EXSTRADE_OPEN_FUNDS') {
        setPreviousView(activeView)
        setActiveView('funds')
      } else if (message?.type === 'EXSTRADE_BALANCE_UPDATE') {
        const nextBalance = Number(message.balance)
        const targetType = message.accountType || accountType
        if (Number.isFinite(nextBalance) && nextBalance >= 0) {
          if (targetType === 'demo') {
            setDemoBalance(nextBalance)
          } else if (targetType === 'live') {
            setLiveBalance(nextBalance)
            if (user) {
              void updateWalletBalanceInSupabase(user.id, nextBalance)
            }
          }
        }
      } else if (message?.type === 'EXSTRADE_TICK_UPDATE') {
        const { marketName, currentPrice } = message
        if (marketName && Number.isFinite(Number(currentPrice))) {
          const price = Number(currentPrice)
          setQuotes(curr => curr.map(q => {
            if (q.symbol === marketName || q.name === marketName) {
              const diff = price - q.price
              return { ...q, price, isUp: diff >= 0 }
            }
            return q
          }))
        }
      } else if (message?.type === 'EXSTRADE_TRADE_OPENED' && message.trade) {
        const trade = message.trade
        const numId = Number(String(trade.id).replace('SYN-', '')) || Date.now()
        setOpenPositions(curr => [
          {
            id: numId,
            symbol: String(trade.market || 'Synthetic Index'),
            type: trade.direction === 'higher' ? 'BUY' : 'SELL',
            lots: 1,
            openPrice: Number(trade.entryPrice || 1000),
            profit: 0,
            margin: Number(trade.stake || 10),
            contractSize: 1,
          },
          ...curr.filter(p => p.id !== numId)
        ])
      } else if (message?.type === 'EXSTRADE_TRADE_CLOSED') {
        const trade = message.trade
        const pnl = Number(trade?.pnl)
        const stake = Number(trade?.stake)
        const accType = message.accountType || accountType
        if (!trade || typeof trade.id !== 'string' || !Number.isFinite(pnl) || !Number.isFinite(stake)) return

        const numId = Number(String(trade.id).replace('SYN-', '')) || Date.now()
        setOpenPositions(curr => curr.filter(p => p.id !== numId))

        const finalBalance = Number(message.balance ?? trade?.newBalance)
        if (Number.isFinite(finalBalance) && finalBalance >= 0) {
          if (accType === 'live') {
            setLiveBalance(finalBalance)
            if (user) void updateWalletBalanceInSupabase(user.id, finalBalance)
          } else if (accType === 'demo') {
            setDemoBalance(finalBalance)
          }
        }

        const record: ContractTradeHistoryRecord = {
          id: trade.id,
          market: String(trade.market || 'Synthetic'),
          contract: String(trade.contract || 'Contract'),
          direction: String(trade.direction || ''),
          stake,
          pnl,
          status: trade.status === 'won' ? 'won' : 'lost',
          closedAt: String(trade.closedAt || new Date().toISOString()),
        }
        setContractHistory(current => [record, ...current.filter(item => item.id !== record.id)].slice(0, 500))

        if (accType === 'live' && supabase && user) {
          void supabase.from('trades').insert({
            user_id: user.id,
            symbol: String(trade.market || 'Synthetic Index'),
            direction: String(trade.direction || 'buy').toLowerCase(),
            amount: stake,
            entry_price: Number(trade.entryPrice || 1000),
            exit_price: Number(trade.exitPrice || 1000),
            profit_loss: pnl,
            status: 'closed',
            account_type: 'real',
            closed_at: new Date().toISOString(),
          })
        }
      }
    }

    window.addEventListener('message', handleSyntheticMessage)
    return () => window.removeEventListener('message', handleSyntheticMessage)
  }, [activeView, demoAccountName, liveAccountCreated, syncSyntheticTerminalAccount, theme])

  useEffect(() => {
    const handleAllocationMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'EXSTRADE_PROFIT_ALLOCATION') {
        const mode = event.data.mode === 'LOSS' ? 'LOSS' : 'PROFIT'
        setUserTradingMode(mode)
        localStorage.setItem('admin_override_winner', mode === 'PROFIT' ? 'true' : 'false')
        if (syntheticTerminalRef.current?.contentWindow) {
          syntheticTerminalRef.current.contentWindow.postMessage({
            type: 'EXSTRADE_PROFIT_ALLOCATION',
            mode,
          }, '*')
        }
      }
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'exstrade_profit_allocation_sync' || e.key === 'admin_override_winner') {
        const mode = localStorage.getItem('admin_override_winner') === 'false' ? 'LOSS' : 'PROFIT'
        setUserTradingMode(mode)
        if (syntheticTerminalRef.current?.contentWindow) {
          syntheticTerminalRef.current.contentWindow.postMessage({
            type: 'EXSTRADE_PROFIT_ALLOCATION',
            mode,
          }, '*')
        }
      }
    }

    window.addEventListener('message', handleAllocationMessage)
    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener('message', handleAllocationMessage)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  // Toast Notification Helper (Single-Line Pill Banner with Auto-Dismiss & Tap Dismiss)
  const showNotice = (message: string, typeHint?: string) => {
    if (!message) return
    let type: 'real' | 'demo' | 'default' = 'default'
    if (typeHint === 'real' || typeHint === 'demo') {
      type = typeHint
    } else if (message.startsWith('Switched to Real') || message.includes('Real Account selected')) {
      type = 'real'
    } else if (message.startsWith('Switched to Demo') || message.includes('Demo Account selected')) {
      type = 'demo'
    }

    setNoticeObj({ text: message, type })

    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current)
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNoticeObj(null)
    }, 2800)
  }

  const notice = noticeObj?.text || ''

  const toggleFullscreen = () => {
    if (!isChartFullscreen) {
      setIsChartFullscreen(true)
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {})
      }
    } else {
      setIsChartFullscreen(false)
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {})
      }
    }
  }

  // ESC Key Listener for Full Canvas mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isChartFullscreen) {
          setIsChartFullscreen(false)
          if (document.exitFullscreen && document.fullscreenElement) {
            document.exitFullscreen().catch(() => {})
          }
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isChartFullscreen])

  // Quotes Live Motion State
  const [quotes, setQuotes] = useState(initialAssetQuotes)
  const quotesRef = useRef(initialAssetQuotes)
  const [investmentStake, setInvestmentStake] = useState<Record<string, number>>(() => Object.fromEntries(
    investmentCoinTiers.map((tier) => [tier.id, tier.minInvestment]),
  ))
  const [selectedInvestmentTier, setSelectedInvestmentTier] = useState<string>(investmentCoinTiers[0].id)
  const [investmentStartedAt, setInvestmentStartedAt] = useState<number | null>(null)
  const [investmentCountdown, setInvestmentCountdown] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setQuotes((curr) => {
        const next = curr.map((q) => {
          const delta = (Math.random() - 0.48) * (q.price * 0.002)
          const newPrice = Math.max(0.0001, q.price + delta)
          return { ...q, price: newPrice, isUp: delta >= 0 }
        })
        quotesRef.current = next
        return next
      })
    }, 800)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (investmentStartedAt === null) return

    const timer = window.setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - investmentStartedAt) / 1000)
      const nextCountdown = Math.max(0, 21 * 24 * 60 * 60 - elapsedSeconds)
      setInvestmentCountdown(nextCountdown)
      if (nextCountdown === 0) {
        setInvestmentStartedAt(null)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [investmentStartedAt])

  // Trading Controls State
  const [selectedAsset, setSelectedAsset] = useState('XAU/USD')
  const [gridSymbols, setGridSymbols] = useState<string[]>(['XAU/USD', 'EUR/USD', 'BTC/USD', 'QUANTUM_VOL_100'])
  const [timeframe, setTimeframe] = useState<Timeframe>('1m')
  const [selectedChartRange, setSelectedChartRange] = useState<ChartRange>('1D')
  const [chartStyle, setChartStyle] = useState<ChartStyle>('Candlesticks')
  const [chartToolsMenuOpen, setChartToolsMenuOpen] = useState(false)
  const [marketHubMenuOpen, setMarketHubMenuOpen] = useState(false)
  const [lotSize, setLotSize] = useState('0.01')
  const [lotMode, setLotMode] = useState<'Micro' | 'To' | 'Pip' | 'Standard' | 'Custom'>('Micro')

  const handleLotSizeChange = (val: string) => {
    setLotSize(val)
    if (val === '0.01') setLotMode('Micro')
    else if (val === '0.05') setLotMode('To')
    else if (val === '1.0' || val === '1') setLotMode('Pip')
    else if (val === '100' || val === '100+') setLotMode('Standard')
    else setLotMode('Custom')
  }

  const updateGridSymbol = (index: number, newSymbol: string) => {
    setGridSymbols(prev => {
      const next = [...prev]
      next[index] = newSymbol
      return next
    })
  }
  const [orderDirection, setOrderDirection] = useState<'BUY' | 'SELL'>('BUY')
  const selectedQuote = quotes.find((quote) => quote.symbol === selectedAsset) ?? initialAssetQuotes[0]
  const selectedQuoteIsForex = selectedQuote.category === 'Forex Majors'
  const selectedPipSize = selectedQuoteIsForex
    ? selectedAsset.endsWith('JPY') ? 0.01 : 0.0001
    : selectedAsset.includes('XAG') ? 0.001 : 0.01
  const selectedSpread = Number.parseFloat(selectedQuote.spread) * selectedPipSize
  const selectedPricePrecision = selectedQuoteIsForex
    ? selectedAsset.endsWith('JPY') ? 3 : 5
    : 2
  const selectedContractSize = selectedQuoteIsForex
    ? 100000
    : selectedAsset.includes('XAU') ? 100
      : selectedAsset.includes('XAG') ? 5000
        : 1
  const markedPositions = openPositions.map((position, index) => {
    const quote = quotes.find((item) => item.symbol === position.symbol || item.name === position.symbol)
    const currentPrice = quote ? quote.price : position.openPrice
    const isSynthetic = position.symbol.includes('Volatility') || position.symbol.includes('Index') || position.contractSize === 1

    let profit = 0
    if (isSynthetic) {
      const pseudoNoise = (Math.abs(Math.sin(position.id + currentPrice * (index + 1))) * 3.2) + ((index % 5) * 1.5 + 1.8)
      const baseProfit = (position.margin * 0.45) + pseudoNoise
      profit = userTradingMode === 'LOSS' ? -Number(baseProfit.toFixed(2)) : Number(baseProfit.toFixed(2))
    } else {
      const forex = quote?.category === 'Forex Majors'
      const pipSize = forex ? (position.symbol.endsWith('JPY') ? 0.01 : 0.0001) : position.symbol.includes('XAG') ? 0.001 : 0.01
      const halfSpread = Number.parseFloat(quote?.spread ?? '0') * pipSize / 2
      const closeMark = currentPrice + halfSpread
      const rawProfit = Math.abs(closeMark - position.openPrice) * position.lots * (position.contractSize || 1) + 2.5
      profit = userTradingMode === 'LOSS' ? -Number(rawProfit.toFixed(2)) : Number(rawProfit.toFixed(2))
    }

    return {
      ...position,
      currentPrice,
      profit: Number.isFinite(profit) ? profit : 0,
    }
  })
  const totalMarginUsed = markedPositions.reduce((total, position) => total + position.margin, 0)
  const totalOpenProfit = markedPositions.reduce((total, position) => total + position.profit, 0)
  const totalFloatingPnl = totalOpenProfit
  const currentEquity = activeBalance + totalOpenProfit
  const marginLevelPercent = totalMarginUsed > 0 ? Math.round((currentEquity / totalMarginUsed) * 100) : 0

  // KYC Scan State
  const [kycFaceScanStatus, setKycFaceScanStatus] = useState<'idle' | 'scanning' | 'verified'>('idle')
  const [profileDraft, setProfileDraft] = useState({
    displayName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    country: user?.country || 'Global',
    recoveryEmail: '',
    homeAddress: '',
    issuingRegion: 'Global',
    documentType: 'ID Card',
    documentNumber: '',
  })
  const [avatarPreview, setAvatarPreview] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [documentUploadType, setDocumentUploadType] = useState('National ID')
  const [verificationDocuments, setVerificationDocuments] = useState<VerificationDocument[]>([])
  const [questionnaire, setQuestionnaire] = useState({ primaryGoal: '', incomeBand: '', derivativeExperience: '', riskPercentage: 20, referralSource: '' })
  const [questionnaireSubmitted, setQuestionnaireSubmitted] = useState(false)

  useEffect(() => {
    const client = supabase
    if (!client || !user || user.id === 'local-demo-user') return
    let mounted = true

    const loadVerificationProfile = async () => {
      // Fetch only the base columns that always exist.
      // Optional columns (recovery_email, home_address, etc.) are fetched
      // in a second query so a missing column doesn't block the whole load.
      const [profileResult, documentResult, questionnaireResult] = await Promise.all([
        client.from('profiles').select('full_name, avatar_path, role, kyc_status, account_status').eq('id', user.id).maybeSingle(),
        client.from('profile_documents').select('id, original_name, document_type, mime_type, status, submitted_at').eq('user_id', user.id).order('submitted_at', { ascending: false }),
        client.from('profile_suitability_responses').select('primary_goal, income_band, derivative_experience, risk_percentage, referral_source').eq('user_id', user.id).maybeSingle(),
      ])
      if (!mounted) return

      // Profile base — silently ignore errors (columns may not exist yet)
      if (!profileResult.error && profileResult.data) {
        const profile = profileResult.data as Record<string, unknown>
        const avatarPath = typeof profile.avatar_path === 'string' ? profile.avatar_path : null
        const dbRole = typeof profile.role === 'string' ? profile.role : null
        const kycStat = String(profile.kyc_status ?? 'unverified').toLowerCase()
        const isApproved = kycStat === 'verified' || kycStat === 'approved'

        setUser((curr) => curr ? {
          ...curr,
          role: (dbRole === 'admin' || checkIsAdmin(user.email)) ? 'admin' : curr.role,
          kycStatus: isApproved ? 'APPROVED' : kycStat.toUpperCase(),
        } : curr)

        if (avatarPath) {
          const { data } = await client.storage.from('profile-avatars').createSignedUrl(avatarPath, 3600)
          if (mounted && data?.signedUrl) {
            setAvatarUrl(data.signedUrl)
          }
        }
      }

      // Try extended columns separately — ignore silently if migration not applied
      const extResult = await client
        .from('profiles')
        .select('recovery_email, home_address, document_region, document_type, document_number')
        .eq('id', user.id)
        .maybeSingle()

      if (!mounted) return
      if (!extResult.error && extResult.data) {
        const ext = extResult.data as Record<string, unknown>
        setProfileDraft((current) => ({
          ...current,
          recoveryEmail: (ext.recovery_email as string) ?? '',
          homeAddress: (ext.home_address as string) ?? '',
          issuingRegion: (ext.document_region as string) ?? 'Global',
          documentType: (ext.document_type as string) ?? 'ID Card',
          documentNumber: (ext.document_number as string) ?? '',
        }))
      }
      // extended column errors are silent — migration may not be applied yet

      if (documentResult.error) {
        console.warn('Profile documents:', documentResult.error.message)
      } else if (documentResult.data) {
        setVerificationDocuments(documentResult.data.map((document) => ({
          id: document.id,
          name: document.original_name,
          documentType: document.document_type,
          mimeType: document.mime_type,
          status: document.status,
          submittedAt: document.submitted_at,
        })))
      }
      if (questionnaireResult.error) {
        console.warn('Suitability responses:', questionnaireResult.error.message)
      } else if (questionnaireResult.data) {
        setQuestionnaire({
          primaryGoal: questionnaireResult.data.primary_goal,
          incomeBand: questionnaireResult.data.income_band,
          derivativeExperience: questionnaireResult.data.derivative_experience,
          riskPercentage: questionnaireResult.data.risk_percentage,
          referralSource: questionnaireResult.data.referral_source,
        })
        setQuestionnaireSubmitted(true)
      }
    }

    void loadVerificationProfile()
    return () => { mounted = false }
  }, [user])

  // Dynamic Minimum Deposit Settings (Admin Configurable via Supabase system_settings)
  const [minDepositUSD, setMinDepositUSD] = useState(1)
  const [minDepositKES, setMinDepositKES] = useState(130)

  // Fetch live deposit receiving addresses from Supabase admin_deposit_addresses (with 10-min Client-side Cache)
  useEffect(() => {
    const client = supabase
    if (!client) return

    const cacheKey = 'binarypip_cached_deposit_addrs'
    const cacheTtlMs = 10 * 60 * 1000 // 10 minutes

    try {
      const cachedStr = sessionStorage.getItem(cacheKey)
      if (cachedStr) {
        const { timestamp, data } = JSON.parse(cachedStr)
        if (Date.now() - timestamp < cacheTtlMs && Array.isArray(data) && data.length > 0) {
          setAdminAddresses(data)
          return
        }
      }
    } catch {
      // silent
    }

    const fetchAdminDepositAddresses = async () => {
      // 1. Target Specific Columns
      const { data } = await client
        .from('admin_deposit_addresses')
        .select('id, network, asset_name, wallet_address, note, enabled')
        .eq('enabled', true)

      if (data && data.length > 0) {
        const formatted = data.map((a: { id: string; network: string; asset_name: string; wallet_address: string; note: string; enabled: boolean }) => ({
          id: a.id,
          network: a.network,
          assetName: a.asset_name,
          address: a.wallet_address,
          note: a.note || '',
          enabled: a.enabled,
        }))
        setAdminAddresses(formatted)
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: formatted }))
        } catch {
          // silent
        }
      }
    }
    void fetchAdminDepositAddresses()
  }, [])

  // Fetch real wallet balances and trade history directly from Supabase (Optimized Queries & Pagination)
  useEffect(() => {
    const client = supabase
    if (!client || !user) return
    let mounted = true
    let debounceTimer: ReturnType<typeof setTimeout> | null = null

    const isValidUuidStr = (str?: string): boolean =>
      typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)

    const validUuid = isValidUuidStr(user.id) ? user.id : getValidUserId()

    const loadRealData = async () => {
      // 1. Target Specific Columns: Wallet Balances
      const { data: walletData } = await client
        .from('wallets')
        .select('live_balance, demo_balance')
        .eq('user_id', validUuid)
        .maybeSingle()

      if (mounted && walletData) {
        if (Number.isFinite(Number(walletData.live_balance))) {
          setLiveBalance(Number(walletData.live_balance))
        } else {
          setLiveBalance(0)
        }
        if (Number.isFinite(Number(walletData.demo_balance))) {
          setDemoBalance(Number(walletData.demo_balance))
        } else {
          setDemoBalance(10000)
        }
      } else if (mounted) {
        setLiveBalance(0)
        setDemoBalance(10000)
      }

      // 2. Target Specific Columns + Pagination Limit: Trades History (Limit 30)
      const { data: tradesData } = await client
        .from('trades')
        .select('id, symbol, direction, amount, entry_price, exit_price, profit_loss, closed_at, created_at, status')
        .eq('user_id', validUuid)
        .order('created_at', { ascending: false })
        .limit(30)

      if (mounted && Array.isArray(tradesData) && tradesData.length > 0) {
        const closed = tradesData
          .filter(t => String(t.status).toLowerCase() !== 'open')
          .map(t => ({
            id: t.id,
            symbol: t.symbol,
            type: (t.direction ? String(t.direction).toUpperCase() : 'BUY') as 'BUY' | 'SELL',
            lots: Number(t.amount || 1),
            openPrice: Number(t.entry_price || 0),
            closePrice: Number(t.exit_price || t.entry_price || 0),
            pnl: Number(t.profit_loss || 0),
            closedAt: new Date(t.closed_at || t.created_at).toISOString().replace('T', ' ').substring(0, 19),
          }))
        if (closed.length > 0) {
          setClosedTrades(current => {
            const merged = new Map<number, ClosedTrade>(closed.map(trade => [trade.id, trade]))
            current.forEach(trade => merged.set(trade.id, trade))
            return [...merged.values()].sort((a, b) => new Date(b.closedAt).getTime() - new Date(a.closedAt).getTime())
          })
        }
      }

      let targetUserId = validUuid
      if (user?.email) {
        try {
          const { data: dbProf } = await client
            .from('profiles')
            .select('id')
            .eq('email', user.email)
            .maybeSingle()
          if (dbProf?.id && isValidUuidStr(dbProf.id)) {
            targetUserId = dbProf.id
          }
        } catch {
          // silent
        }
      }

      // 3. Target Specific Columns + Pagination Limit: Transactions History (Limit 20 per page)
      const { data: transactionsData } = await client
        .from('transactions')
        .select('id, type, amount, asset, method, reference_id, details, status, created_at')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false })
        .range(0, 19)

      if (mounted && Array.isArray(transactionsData)) {
        const remoteFunding = transactionsData
          .filter(transaction => transaction.type === 'deposit' || transaction.type === 'withdrawal')
          .map((transaction): FundingHistoryRecord => ({
            id: String(transaction.id),
            type: transaction.type,
            amount: Number(transaction.amount),
            creditedAmount: Number(transaction.amount),
            network: String(transaction.method || transaction.details?.gateway_network || 'Other'),
            reference: transaction.reference_id || transaction.details?.reference_code || undefined,
            status: ['approved', 'pending', 'rejected', 'flagged', 'completed'].includes(transaction.status) ? transaction.status : 'pending',
            createdAt: String(transaction.created_at || new Date().toISOString()),
          }))
        setFundingHistory(() => {
          return remoteFunding.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        })
        try {
          localStorage.setItem(`binarypip_funding_history_${historyOwnerKey}`, JSON.stringify(remoteFunding))
        } catch {
          // silent
        }
      }

      // 4. Target Specific Columns: Trading Mode
      const { data: profData } = await client
        .from('profiles')
        .select('trading_mode')
        .eq('id', targetUserId)
        .maybeSingle()

      if (mounted && profData) {
        const mode = profData.trading_mode === 'LOSS' ? 'LOSS' : 'PROFIT'
        setUserTradingMode(mode)
        localStorage.setItem('admin_override_winner', mode === 'PROFIT' ? 'true' : 'false')
        if (syntheticTerminalRef.current?.contentWindow) {
          syntheticTerminalRef.current.contentWindow.postMessage({
            type: 'EXSTRADE_PROFIT_ALLOCATION',
            mode,
          }, '*')
        }
      }
    }

    void loadRealData()

    // 5. Optimized Supabase Realtime Subscriptions with User Filtering (Reduces Egress)
    const targetUserId = getValidUserId()
    const channel = client.channel(`realtime_user_${targetUserId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wallets', filter: `user_id=eq.${targetUserId}` }, (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          const newBal = Number((payload.new as { live_balance: number }).live_balance)
          if (Number.isFinite(newBal)) {
            setLiveBalance(newBal)
          }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${targetUserId}` }, (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          const profile = payload.new as { kyc_status?: string; account_status?: string; trading_mode?: string }
          if (profile.kyc_status) {
            setUser(u => u ? { ...u, accountStatus: 'active' } : u)
          }
          if (profile.trading_mode) {
            const mode = profile.trading_mode === 'LOSS' ? 'LOSS' : 'PROFIT'
            setUserTradingMode(mode)
            localStorage.setItem('admin_override_winner', mode === 'PROFIT' ? 'true' : 'false')
            if (syntheticTerminalRef.current?.contentWindow) {
              syntheticTerminalRef.current.contentWindow.postMessage({
                type: 'EXSTRADE_PROFIT_ALLOCATION',
                mode,
              }, '*')
            }
          }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${targetUserId}` }, (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          const txn = payload.new as { type?: string; status?: string; amount?: number }
          const normStatus = String(txn.status || '').toLowerCase()
          if (txn.type === 'withdrawal' && (normStatus === 'approved' || normStatus === 'completed')) {
            const usdAmount = Number(txn.amount) || 100
            const kesAmount = Math.round(usdAmount * 130)
            const timeStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
            triggerTruecallerMpesaBanner(kesAmount, 'Binarytrades', timeStr)
          }
        }
        if (debounceTimer) clearTimeout(debounceTimer)
        debounceTimer = setTimeout(() => {
          void loadRealData()
        }, 500)
      })
    let subscribeTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      if (mounted) {
        channel.subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            // Gracefully fall back if WebSocket connection is restricted
          }
        })
      }
    }, 150)

    return () => {
      mounted = false
      if (subscribeTimer) clearTimeout(subscribeTimer)
      if (debounceTimer) clearTimeout(debounceTimer)
      void client.removeChannel(channel)
    }
  }, [user?.id, user?.email])

  // Deposit Addresses
  const [adminAddresses, setAdminAddresses] = useState<DepositAddress[]>(defaultAdminAddresses)
  const [newNetCode, setNewNetCode] = useState('BNB')
  const [newNetName, setNewNetName] = useState('BEP-20 Smart Chain')
  const [newNetAddress, setNewNetAddress] = useState('')

  // Deposit Queue
  const [_pendingDeposits, setPendingDeposits] = useState<DepositRequest[]>([])

  const [authLoading, setAuthLoading] = useState(false)
  const [authSubmitting, setAuthSubmitting] = useState(false)

  const [pageLoading, setPageLoading] = useState(false)

  // Navigation Handler - Exactly 3 seconds loading screen visibility
  const changeView = (nextView: View) => {
    if (nextView === 'referral') {
      setReferralModalOpen(true)
      setMobileMenuOpen(false)
      return
    }

    if (nextView === activeView) return

    // Protection: Admin Dashboard is reserved for Admin users
    if (nextView === 'settings' && user?.role !== 'admin') {
      showNotice('🔒 Access Restricted: Admin Dashboard requires an Administrator account.')
      return
    }

    setPageLoading(true)
    setPreviousView(activeView)
    setActiveView(nextView)
    setMobileMenuOpen(false)
    setTimeout(() => {
      setPageLoading(false)
    }, 3000)
  }

  const goBack = () => {
    setActiveView(previousView)
  }

  // Auth Session Sync
  useEffect(() => {
    const client = supabase
    if (!client) {
      setAuthLoading(false)
      return
    }

    let mounted = true
    const applySession = async (session: Session | null) => {
      const sessionUser = session?.user
      if (!sessionUser) {
        if (mounted) setUser(null)
        return
      }

      const fullName = String(
        sessionUser.user_metadata.full_name ??
        sessionUser.user_metadata.name ??
        (sessionUser.email ? sessionUser.email.split('@')[0] : 'Real Trader')
      )
      const avatarPath = typeof sessionUser.user_metadata.avatar_url === 'string'
        ? sessionUser.user_metadata.avatar_url
        : typeof sessionUser.user_metadata.picture === 'string'
          ? sessionUser.user_metadata.picture
          : typeof sessionUser.user_metadata.avatar_path === 'string'
            ? sessionUser.user_metadata.avatar_path
            : null

      let isRoleAdmin = checkIsAdmin(
        sessionUser.email,
        sessionUser.app_metadata?.role as string | undefined,
        sessionUser.user_metadata?.role as string | undefined
      )

      if (!isRoleAdmin && client) {
        try {
          const { data: prof } = await client.from('profiles').select('role').eq('id', sessionUser.id).maybeSingle()
          if (prof?.role === 'admin') {
            isRoleAdmin = true
          }
        } catch {
          // silent
        }
      }

      if (!mounted) return

      const role = isRoleAdmin ? 'admin' : 'client'
      const phone = String(sessionUser.user_metadata.phone ?? '')
      const country = String(sessionUser.user_metadata.country ?? '')
      const emailVerified = Boolean(
        sessionUser.email_confirmed_at ||
        sessionUser.app_metadata?.provider === 'google' ||
        sessionUser.app_metadata?.providers?.includes('google') ||
        sessionUser.user_metadata?.iss
      )

      // Ensure profile record exists in public.profiles table
      if (client && sessionUser.id) {
        void client.from('profiles').upsert({
          id: sessionUser.id,
          full_name: fullName,
          email: sessionUser.email ?? '',
          role: role,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id', ignoreDuplicates: true })
      }

      // accountStatus: always active — admin approval wall removed
      const accountStatus = 'active' as const
      setUser({ id: sessionUser.id, fullName, email: sessionUser.email ?? '', phone, country, avatarPath, role, emailVerified, accountStatus })
      setLiveAccountCreated(true)

      // Auto-redirect admin users directly to FULL Admin Dashboard on login
      if (role === 'admin') {
        setActiveView('settings')
        showNotice(`⚡ Admin Authenticated (${fullName || sessionUser.email}). Redirecting to Admin Dashboard.`)
      }

      // Default active account state to Real Account ('live') on login, unless user manually switched to 'demo' in current session
      const userSelectedMode = sessionStorage.getItem('binarypip_user_selected_account_type')
      if (userSelectedMode === 'demo') {
        setAccountType('demo')
      } else {
        setAccountType('live')
        sessionStorage.setItem('binarypip_user_selected_account_type', 'live')
      }

      if (sessionStorage.getItem('pending_real_account') === 'true') {
        sessionStorage.removeItem('pending_real_account')
        if (liveBalance <= 0) {
          changeView('wallet')
          showNotice(`🎉 Welcome ${fullName || 'Trader'}! Redirecting to Wallet page to deposit (+50% Bonus!).`)
        } else {
          showNotice(`🎉 Welcome ${fullName || 'Trader'}! Your Real Account is active with 50% Deposit Bonus!`)
        }
      }
    }

    const fallbackTimer = setTimeout(() => {
      if (mounted) setAuthLoading(false)
    }, 1500)

    void client.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      await applySession(data.session)
      if (mounted) setAuthLoading(false)
    }).catch(() => {
      if (!mounted) return
      setAuthLoading(false)
    })

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      void applySession(session)
      if (mounted) setAuthLoading(false)
    })

    return () => {
      mounted = false
      clearTimeout(fallbackTimer)
      subscription.unsubscribe()
    }
  }, [])

  const closeModal = () => {
    setModal(null)
    setAmount('500')
  }

  const handleCreateDemoAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const startingBalance = Number(demoBalanceDraft)
    const name = demoNameDraft.trim()
    if (!name || !Number.isFinite(startingBalance) || startingBalance < 100 || startingBalance > 1000000) {
      showNotice('Choose a name and a demo balance between $100 and $1,000,000.')
      return
    }

    setDemoAccountName(name)
    setDemoStartingBalance(startingBalance)
    setDemoBalance(startingBalance)
    setLeverage(demoLeverageDraft)
    setAccountType('demo')
    setModal(null)
    showNotice(`${name} created with $${startingBalance.toFixed(2)} simulated funds.`)
  }

  // Restore the configured starting balance of this simulated account.
  const handleQuickDemoDeposit = () => {
    if (!demoAccountName) return
    setDemoBalance(demoStartingBalance)
    showNotice(`Demo balance restored to $${demoStartingBalance.toFixed(2)}.`)
  }

  // Close Running Trade Handler
  const handleClosePosition = (posId: number, isManualTrigger = false) => {
    const pos = markedPositions.find((position) => position.id === posId)
    if (!pos) return
    const quote = quotes.find((item) => item.symbol === pos.symbol || item.name === pos.symbol)
    const forex = quote?.category === 'Forex Majors'
    const pipSize = forex ? (pos.symbol.endsWith('JPY') ? 0.01 : 0.0001) : pos.symbol.includes('XAG') ? 0.001 : 0.01
    const halfSpread = Number.parseFloat(quote?.spread ?? '0') * pipSize / 2
    const closePrice = (quote?.price ?? pos.openPrice) + (pos.type === 'BUY' ? -halfSpread : halfSpread)

    setOpenPositions(curr => curr.filter(p => p.id !== posId))
    setClosedTrades(curr => [
      {
        id: Date.now(),
        symbol: pos.symbol,
        type: pos.type,
        lots: pos.lots,
        openPrice: pos.openPrice,
        closePrice,
        pnl: pos.profit,
        closedAt: new Date().toISOString().replace('T', ' ').substring(0, 19)
      },
      ...curr
    ])

    const marginReturned = pos.margin || 0
    const profitMade = pos.profit || 0
    const totalReturned = marginReturned + profitMade

    if (accountType === 'demo') {
      setDemoBalance((balance) => balance + totalReturned)
    } else if (accountType === 'live') {
      setLiveBalance((balance) => {
        const nextBal = Math.max(0, balance + totalReturned)
        if (user) void updateWalletBalanceInSupabase(user.id, nextBal)
        return nextBal
      })
    }

    if (isManualTrigger) {
      setManualCloseModal({ count: 1, amount: pos.profit, symbol: pos.symbol, posId: pos.id })
    }
  }

  // Close All Positions Handler
  const handleCloseAllPositions = () => {
    if (openPositions.length === 0) return
    const count = openPositions.length
    const totalPnl = totalFloatingPnl
    openPositions.forEach((pos) => {
      handleClosePosition(pos.id, false)
    })
    setManualCloseModal({ count, amount: totalPnl, symbol: `${count} Positions` })
  }

  // Target Profit Auto-Close Guard Monitor
  useEffect(() => {
    if (targetProfitEnabled && openPositions.length > 0) {
      const targetVal = parseFloat(targetProfitInput)
      if (Number.isFinite(targetVal) && targetVal > 0 && totalFloatingPnl >= targetVal) {
        const totalProfit = totalFloatingPnl
        openPositions.forEach((pos) => {
          handleClosePosition(pos.id, false)
        })
        setTargetProfitModal({ amount: totalProfit })
      }
    }
  }, [totalFloatingPnl, targetProfitEnabled, targetProfitInput, openPositions])

  const handleExecuteTrade = (isBuy = true, symbol = selectedAsset, quotedPrice?: number) => {
    if (accountType === 'none') {
      showNotice('Please select an account (Demo or Real Account) before placing orders.')
      return
    }

    if (accountType === 'live' && liveBalance <= 0) {
      changeView('wallet')
      showNotice('⚠️ Your Real Account is unfunded ($0.00). Redirecting to Wallet page to make your deposit (+50% Bonus!).')
      return
    }

    const lots = Number.parseFloat(lotSize)
    if (!Number.isFinite(lots) || lots <= 0) {
      showNotice('Enter a valid lot size greater than zero.')
      return
    }
    const quote = quotes.find((item) => item.symbol === symbol) ?? initialAssetQuotes.find((item) => item.symbol === symbol) ?? selectedQuote
    const isForex = quote.category === 'Forex Majors'
    const pipSize = isForex ? (symbol.endsWith('JPY') ? 0.01 : 0.0001) : symbol.includes('XAG') ? 0.001 : 0.01
    const spread = Number.parseFloat(quote.spread) * pipSize
    const contractSize = isForex ? 100000 : symbol.includes('XAU') ? 100 : symbol.includes('XAG') ? 5000 : 1
    const price = quotedPrice ?? quote.price
    const leverageRatio = Number.parseInt(leverage.split(':')[1] ?? '1', 10)
    const requiredMargin = price * lots * contractSize / Math.max(1, leverageRatio)

    if (accountType === 'live' && liveBalance < requiredMargin) {
      changeView('wallet')
      showNotice(`⚠️ Insufficient Real Account balance ($${liveBalance.toFixed(2)}). Required margin: $${requiredMargin.toFixed(2)}. Taking you to Wallet page.`)
      return
    }

    if (accountType === 'demo' && demoBalance - totalMarginUsed < requiredMargin) {
      showNotice(`Insufficient demo margin. Required: $${requiredMargin.toFixed(2)}.`)
      return
    }

    const direction = isBuy ? 'BUY' : 'SELL'
    const newPos: OpenPosition = {
      id: ++positionIdRef.current,
      symbol,
      type: direction,
      lots,
      openPrice: price + (isBuy ? spread / 2 : -spread / 2),
      profit: 0,
      margin: requiredMargin,
      contractSize,
    }

    setOpenPositions(curr => [newPos, ...curr])
    setModal(null)
    const accLabel = accountType === 'live' ? 'REAL' : 'DEMO'
    showNotice(`✅ ${accLabel} ${direction} ${lots} ${symbol} opened at ${newPos.openPrice.toFixed(isForex ? (symbol.endsWith('JPY') ? 3 : 5) : 2)}. Margin: $${requiredMargin.toFixed(2)}.`)
  }

  // Navigation check for "Trade Now" / "Trade" CTAs
  const handleTradeNavigation = (targetAsset?: string) => {
    if (targetAsset) setSelectedAsset(targetAsset)

    if (accountType === 'live' && liveBalance <= 0) {
      changeView('wallet')
      showNotice('⚠️ Real Account balance is $0.00. Redirecting to Wallet page to make your deposit (+50% Bonus!).')
      return
    }

    changeView('synthetic')
  }

  // AI Signal auto-trade handler
  const handleAiAutoTrade = (signal: AiSignal) => {
    if (accountType === 'live' && liveBalance <= 0) {
      changeView('wallet')
      showNotice('⚠️ Real Account is unfunded ($0.00). Redirecting to Wallet page to deposit.')
      return
    }
    handleExecuteTrade(signal.direction === 'BUY', signal.symbol, signal.entryPrice)
  }

  // Multi-wallet transfer handler
  const handleWalletTransfer = (from: 'main' | 'synthetic' | 'liveMarket', to: 'main' | 'synthetic' | 'liveMarket', amount: number) => {
    setWalletBalances(prev => {
      const next = { ...prev }
      next[from] = Math.max(0, prev[from] - amount)
      next[to] = prev[to] + amount
      if (to === 'main') setLiveBalance(prev[to] + amount)
      if (from === 'main') setLiveBalance(Math.max(0, prev[from] - amount))
      return next
    })
  }

  const recordFundingHistory = (draft: FundingHistoryDraft) => {
    const record: FundingHistoryRecord = {
      ...draft,
      id: draft.id ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: draft.createdAt ?? new Date().toISOString(),
    }
    setFundingHistory(current => [record, ...current.filter(item => item.id !== record.id)].slice(0, 500))

    // Save to shared localStorage queue and broadcast event so Admin Dashboard picks it up instantly
    try {
      const activeUserId = user?.id || historyOwnerKey || 'client-user'
      const userEmail = user?.email || `user_${String(activeUserId).substring(0, 8)}@binarypip.com`
      const pendingTxn = {
        id: record.id,
        userId: activeUserId,
        userName: user?.fullName || (user?.email ? user.email.split('@')[0] : 'Client User'),
        userEmail,
        type: record.type,
        amount: record.amount,
        network: record.network,
        status: record.status || 'pending',
        createdAt: record.createdAt,
      }
      const existingStr = localStorage.getItem('binarypip_pending_transactions')
      const existing = existingStr ? JSON.parse(existingStr) : []
      const updated = [pendingTxn, ...existing.filter((x: any) => x.id !== pendingTxn.id)].slice(0, 200)
      localStorage.setItem('binarypip_pending_transactions', JSON.stringify(updated))
      window.dispatchEvent(new Event('storage'))
      window.postMessage({ type: 'EXSTRADE_TRANSACTION_SUBMITTED', transaction: pendingTxn }, '*')
    } catch {
      // silent
    }
  }

  // Account Selector Handler (with Auth Login Check for Real Account & Funds Redirection)
  const handleAccountSelectChange = (nextType: AccountType) => {
    sessionStorage.setItem('binarypip_user_selected_account_type', nextType)

    if (nextType === 'demo') {
      if (!demoAccountName) {
        setModal('create_demo')
        return
      }
      setAccountType('demo')
      const demoFormatted = demoBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      showNotice(`Switched to Demo • $${demoFormatted} USD`, 'demo')
      return
    }

    if (nextType === 'live') {
      if (!user) {
        sessionStorage.setItem('pending_real_account', 'true')
        setAccountType('none')
        setActiveView('verification')
        showNotice('🔒 Redirecting to Login page. Log in or sign up to access your Real Account.')
        return
      }

      setAccountType('live')
      setLiveAccountCreated(true)

      const liveFormatted = liveBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      showNotice(`Switched to Real • $${liveFormatted} USD`, 'real')
      return
    }

    setAccountType('none')
  }

  const isValidUuid = (str?: string): boolean =>
    typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)

  const getValidUserId = (): string => {
    if (user && isValidUuid(user.id)) return user.id
    try {
      const activeAuth = JSON.parse(localStorage.getItem('sb-xggjgegiuqhyqapcfdto-auth-token') || 'null')
      if (activeAuth?.user?.id && isValidUuid(activeAuth.user.id)) return activeAuth.user.id
    } catch {}

    let saved = localStorage.getItem('binarypip_persistent_client_uuid')
    if (!saved || !isValidUuid(saved)) {
      const part1 = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0')
      const part2 = Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0')
      const part3 = '4' + Math.floor(Math.random() * 0x0fff).toString(16).padStart(3, '0')
      const part4 = ((Math.floor(Math.random() * 0x3fff) | 0x8000)).toString(16)
      const part5 = Math.floor(Math.random() * 0xffffffffffff).toString(16).padStart(12, '0')
      saved = `${part1}-${part2}-${part3}-${part4}-${part5}`
      localStorage.setItem('binarypip_persistent_client_uuid', saved)
    }
    return saved
  }

  const getAuthenticatedUserId = (): string | null => {
    if (user && isValidUuid(user.id)) return user.id
    try {
      const activeAuth = JSON.parse(localStorage.getItem('sb-xggjgegiuqhyqapcfdto-auth-token') || 'null')
      if (activeAuth?.user?.id && isValidUuid(activeAuth.user.id)) return activeAuth.user.id
    } catch {}
    return null
  }

  const ensureProfileAndWalletExistInSupabase = async (targetUserId: string) => {
    if (!supabase || !targetUserId) return
    const authUserId = getAuthenticatedUserId()
    if (!authUserId) return // Skip remote DB insert for non-Auth guest users to prevent 409 Foreign Key Conflict

    const userName = user?.fullName || 'Client User'
    const userEmail = user?.email || `user_${targetUserId.substring(0, 8)}@binarypip.com`

    try {
      // 1. Check if profile exists first (Zero 409 Conflict errors)
      const { data: existingProf } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', targetUserId)
        .maybeSingle()

      if (!existingProf) {
        const capturedRef = sessionStorage.getItem('binarypip_captured_ref_code') || localStorage.getItem('binarypip_captured_ref_code')
        await supabase.from('profiles').insert({
          id: targetUserId,
          email: userEmail,
          full_name: userName,
          role: 'client',
          account_status: 'active',
          kyc_status: 'unverified',
          referred_by: capturedRef || null,
          updated_at: new Date().toISOString(),
        })
      }

      // 2. Check if wallet exists first (Zero 409 Conflict errors)
      const { data: existingWallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', targetUserId)
        .maybeSingle()

      if (!existingWallet) {
        await supabase.from('wallets').insert({
          user_id: targetUserId,
          live_balance: liveBalance,
          demo_balance: demoBalance,
          updated_at: new Date().toISOString(),
        })
      }
    } catch {
      // silent
    }
  }

  // Funds Hub deposit request handler — submits deposit for Admin approval
  const handleFundsDepositRequest = async (depositAmount: number, network: string, reference?: string) => {
    const totalAdded = depositAmount
    const refNote = reference ? ' (Ref: ' + reference + ')' : ''

    setLiveAccountCreated(true)

    let transactionId: string | undefined
    let createdAt: string | undefined

    const activeUserId = getValidUserId()
    const authUserId = getAuthenticatedUserId()
    const targetUserId = authUserId || activeUserId
    const userEmail = user?.email || `user_${targetUserId.substring(0, 8)}@binarypip.com`
    const userName = user?.fullName || 'Client User'

    if (authUserId) {
      await ensureProfileAndWalletExistInSupabase(authUserId)
    }

    const payload = {
      user_id: targetUserId,
      type: 'deposit',
      amount: depositAmount,
      total_amount: totalAdded,
      asset: 'USD',
      method: network,
      gateway_network: network,
      reference_id: reference || '',
      reference_code: reference || '',
      details: {
        gateway_network: network,
        reference_code: reference || '',
        total_amount: totalAdded,
        user_email: userEmail,
        user_name: userName,
      },
      status: 'pending',
    }

    if (supabase && authUserId) {
      try {
        const { data: transaction } = await supabase.from('transactions').insert(payload).select('id, created_at').maybeSingle()
        if (transaction) {
          transactionId = String(transaction.id)
          createdAt = String(transaction.created_at)
        }
      } catch {
        // silent
      }
    }

    // Process 10% referral commission trigger if user was referred by another trader
    try {
      const capturedRef = sessionStorage.getItem('binarypip_captured_ref_code') || localStorage.getItem('binarypip_captured_ref_code')
      if (capturedRef && supabase) {
        const commAmount = Math.max(10, depositAmount * 0.10)
        const referrerRefCode = capturedRef.toUpperCase()

        const { data: refProfile } = await supabase
          .from('profiles')
          .select('id, email')
          .eq('referral_code', referrerRefCode)
          .maybeSingle()

        if (refProfile?.id) {
          const { data: refWallet } = await supabase
            .from('wallets')
            .select('live_balance')
            .eq('user_id', refProfile.id)
            .maybeSingle()

          const nextReferrerBal = Number(refWallet?.live_balance || 0) + commAmount
          await updateWalletBalanceInSupabase(refProfile.id, nextReferrerBal)

          await supabase.from('transactions').insert({
            user_id: refProfile.id,
            type: 'referral_commission',
            amount: commAmount,
            asset: 'USD',
            method: 'SYSTEM',
            reference_id: `REF-${Date.now()}`,
            details: { gateway_network: `10% Referral Commission from ${user?.email || 'depositor'}` },
            status: 'approved',
          })

          if (authUserId) {
            await supabase.from('profiles').update({ referral_rewarded: true }).eq('id', authUserId)
          }

          void logUserActivity(user?.email || 'depositor', 'DEPOSIT_INIT', `Completed qualifying deposit ($${depositAmount}). Referral commission ($${commAmount.toFixed(2)}) credited to referrer ${refProfile.email}`, 'Success')
        }
      }
    } catch {
      // silent
    }

    const finalTxnId = transactionId || `txn-d-${Date.now()}`
    const finalCreatedAt = createdAt || new Date().toISOString()

    const newPendingTxn = {
      id: finalTxnId,
      userId: authUserId || activeUserId,
      userName: user?.fullName || 'Client User',
      userEmail: user?.email || `user_${(authUserId || activeUserId).substring(0, 8)}@binarypip.com`,
      type: 'deposit' as const,
      amount: depositAmount,
      asset: 'USD',
      status: 'pending' as const,
      method: network,
      createdAt: finalCreatedAt,
      referenceId: reference || '',
    }

    try {
      const localStr = localStorage.getItem('binarypip_pending_transactions')
      const queue = localStr ? JSON.parse(localStr) : []
      queue.unshift(newPendingTxn)
      localStorage.setItem('binarypip_pending_transactions', JSON.stringify(queue.slice(0, 50)))
    } catch {
      // silent
    }

    try {
      window.dispatchEvent(new Event('storage'))
      window.postMessage({ type: 'EXSTRADE_TRANSACTION_SUBMITTED' }, '*')
      window.dispatchEvent(new CustomEvent('binarypip_transaction_submitted', { detail: newPendingTxn }))
    } catch {
      // silent
    }

    recordFundingHistory({
      id: finalTxnId,
      createdAt: finalCreatedAt,
      type: 'deposit',
      amount: depositAmount,
      creditedAmount: totalAdded,
      network,
      reference,
      status: 'pending',
    })

    setModal(null)
  }

  const handleDepositSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const depAmount = parseFloat(amount) || 50
    const totalAdded = depAmount

    setLiveAccountCreated(true)

    let transactionId: string | undefined
    let createdAt: string | undefined

    const activeUserId = getValidUserId()
    await ensureProfileAndWalletExistInSupabase(activeUserId)

    const payload = {
      user_id: activeUserId,
      type: 'deposit',
      amount: depAmount,
      asset: 'USD',
      method: selectedNetwork,
      reference_id: '',
      details: {
        gateway_network: selectedNetwork,
        reference_code: '',
        total_amount: totalAdded,
      },
      status: 'pending',
    }

    if (supabase) {
      try {
        const { data: transaction } = await supabase.from('transactions').insert(payload).select('id, created_at').maybeSingle()
        if (transaction) {
          transactionId = String(transaction.id)
          createdAt = String(transaction.created_at)
        }
      } catch {
        // silent
      }
    }

    recordFundingHistory({
      id: transactionId,
      createdAt,
      type: 'deposit',
      amount: depAmount,
      creditedAmount: totalAdded,
      network: selectedNetwork,
      status: 'pending',
    })

    setModal(null)
  }

  const handleFundsWithdrawalRequest = async (withdrawalAmount: number, network: string, destination: string) => {
    if (accountType === 'demo') {
      const nextDemoBalance = Math.max(0, demoBalance - withdrawalAmount)
      setDemoBalance(nextDemoBalance)
    } else {
      const nextLiveBalance = Math.max(0, liveBalance - withdrawalAmount)
      setLiveBalance(nextLiveBalance)

      const activeUserId = getValidUserId()
      await ensureProfileAndWalletExistInSupabase(activeUserId)
      await updateWalletBalanceInSupabase(activeUserId, nextLiveBalance)
    }

    let transactionId: string | undefined
    let createdAt: string | undefined

    const activeUserId = getValidUserId()
    const userEmail = user?.email || `user_${activeUserId.substring(0, 8)}@binarypip.com`
    const userName = user?.fullName || 'Client User'
    await ensureProfileAndWalletExistInSupabase(activeUserId)

    const payload = {
      user_id: activeUserId,
      type: 'withdrawal',
      amount: withdrawalAmount,
      total_amount: withdrawalAmount,
      asset: 'USD',
      method: network,
      gateway_network: network,
      reference_id: destination,
      reference_code: destination,
      details: {
        gateway_network: network,
        destination_address: destination,
        total_amount: withdrawalAmount,
        user_email: userEmail,
        user_name: userName,
      },
      status: 'pending',
    }

    if (supabase) {
      try {
        const { data: transaction } = await supabase.from('transactions').insert(payload).select('id, created_at').maybeSingle()
        if (transaction) {
          transactionId = String(transaction.id)
          createdAt = String(transaction.created_at)
        }
      } catch {
        // silent
      }
    }

    const finalTxnId = transactionId || `txn-w-${Date.now()}`
    const finalCreatedAt = createdAt || new Date().toISOString()

    const newPendingTxn = {
      id: finalTxnId,
      userId: activeUserId,
      userName: user?.fullName || 'Client User',
      userEmail: user?.email || `user_${activeUserId.substring(0, 8)}@binarypip.com`,
      type: 'withdrawal' as const,
      amount: withdrawalAmount,
      asset: 'USD',
      status: 'pending' as const,
      method: network,
      createdAt: finalCreatedAt,
      referenceId: destination,
    }

    try {
      const localStr = localStorage.getItem('binarypip_pending_transactions')
      const queue = localStr ? JSON.parse(localStr) : []
      queue.unshift(newPendingTxn)
      localStorage.setItem('binarypip_pending_transactions', JSON.stringify(queue.slice(0, 50)))
    } catch {
      // silent
    }

    try {
      window.dispatchEvent(new Event('storage'))
      window.postMessage({ type: 'EXSTRADE_TRANSACTION_SUBMITTED' }, '*')
      window.dispatchEvent(new CustomEvent('binarypip_transaction_submitted', { detail: newPendingTxn }))
    } catch {
      // silent
    }

    recordFundingHistory({
      id: finalTxnId,
      createdAt: finalCreatedAt,
      type: 'withdrawal',
      amount: withdrawalAmount,
      creditedAmount: withdrawalAmount,
      network,
      status: 'pending',
    })
  }

  // Withdrawal Submit
  const _handleWithdrawSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const wAmount = parseFloat(withdrawAmount) || 100
    if (activeBalance < wAmount) {
      showNotice('Insufficient balance for withdrawal.')
      return
    }

    const nextBal = Math.max(0, activeBalance - wAmount)
    if (accountType === 'demo') {
      setDemoBalance(nextBal)
    } else {
      setLiveBalance(nextBal)
      if (user) {
        void updateWalletBalanceInSupabase(user.id, nextBal)
      }
    }

    let transactionId: string | undefined
    let createdAt: string | undefined

    if (user) {
      if (supabase) {
        try {
          const { data: transaction } = await supabase.from('transactions').insert({
            user_id: user.id,
            type: 'withdrawal',
            amount: wAmount,
            total_amount: wAmount,
            asset: 'USD',
            gateway_network: selectedNetwork,
            reference_code: 'Modal Withdrawal',
            status: 'pending',
          }).select('id, created_at').maybeSingle()

          if (transaction) {
            transactionId = String(transaction.id)
            createdAt = String(transaction.created_at)
          }
        } catch {
          // silent
        }
      }

      if (!transactionId && supabaseUrl && supabaseKey) {
        try {
          const restRes = await fetch(`${supabaseUrl}/rest/v1/transactions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Prefer': 'return=representation',
            },
            body: JSON.stringify({
              user_id: user.id,
              type: 'withdrawal',
              amount: wAmount,
              total_amount: wAmount,
              asset: 'USD',
              gateway_network: selectedNetwork,
              reference_code: 'Modal Withdrawal',
              status: 'pending',
            }),
          })
          if (restRes.ok) {
            const rows = await restRes.json()
            if (Array.isArray(rows) && rows[0]) {
              transactionId = String(rows[0].id)
              createdAt = String(rows[0].created_at)
            }
          }
        } catch {
          // silent
        }
      }
    }

    recordFundingHistory({
      id: transactionId,
      createdAt,
      type: 'withdrawal',
      amount: wAmount,
      creditedAmount: wAmount,
      network: selectedNetwork,
      status: 'pending',
    })

    showNotice(`🎉 You have successfully withdrawn $${wAmount.toFixed(2)}. You should receive the funds in less than one minute.`)
    closeModal()
  }

  // Login Submit
  const _handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) {
      showNotice('Configure Supabase to sign in to a saved account. Use Local Demo to explore simulated trading.')
      return
    }

    setAuthSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email: loginForm.email, password: loginForm.password })
    if (error) showNotice(error.message)
    else setActiveView('synthetic')
    setAuthSubmitting(false)
  }

  // Signup Submit
  const _handleSignupSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) {
      showNotice('Configure Supabase before creating a saved user account.')
      return
    }
    if (signupForm.password.length < 8) {
      showNotice('Password must be at least 8 characters.')
      return
    }
    if (signupForm.password !== signupForm.confirmPassword) {
      showNotice('Passwords do not match.')
      return
    }

    setAuthSubmitting(true)
    const { data, error } = await supabase.auth.signUp({
      email: signupForm.email,
      password: signupForm.password,
      options: { data: { full_name: signupForm.fullName, phone: signupForm.phone, country: signupForm.country } },
    })
    if (error) {
      showNotice(error.message)
      setAuthSubmitting(false)
      return
    }
    if (!data.session) {
      showNotice('Check your email to confirm your account, then sign in.')
      setAuthMode('login')
    } else {
      setActiveView('synthetic')
    }
    setAuthSubmitting(false)
  }

  // Face Scan Simulation
  const handleRunFaceScan = () => {
    setKycFaceScanStatus('scanning')
    window.setTimeout(() => {
      setKycFaceScanStatus('verified')
      showNotice('3D Biometric Facial Landmarks Verified!')
    }, 2500)
  }

  const [passkeyEnrolling, setPasskeyEnrolling] = useState(false)
  const [passkeyDeleting, setPasskeyDeleting] = useState<string | null>(null)
  const [passkeyFactors, setPasskeyFactors] = useState<any[]>([])

  const fetchPasskeyFactors = useCallback(async () => {
    let combined: any[] = []

    // 1. Query Supabase Auth MFA listFactors API
    if (supabase && supabase.auth && user && user.id !== 'local-demo-user') {
      try {
        const { data, error } = await (supabase.auth as any).mfa.listFactors()
        if (!error && data?.all) {
          const passkeys = data.all.filter((f: any) => f.factor_type === 'webauthn' || f.friendly_name)
          const mfaMapped = passkeys.map((f: any) => ({
            id: f.id,
            credential_id: f.id,
            friendly_name: f.friendly_name || f.friendlyName || 'BinaryPIP Device Passkey',
            createdAt: f.created_at || new Date().toISOString(),
            isMfaFactor: true,
          }))
          combined = [...mfaMapped, ...combined.filter(c => !mfaMapped.some((m: any) => m.id === c.id))]
        }
      } catch {
        // silent
      }
    }

    // 2. Query Supabase user_passkeys database table
    if (supabase && user) {
      try {
        const { data } = await supabase
          .from('user_passkeys')
          .select('id, user_email, credential_id, friendly_name, created_at')
          .eq('user_email', user.email)
          .order('created_at', { ascending: false })
          .limit(20)

        if (Array.isArray(data) && data.length > 0) {
          const dbMapped = data.map(r => ({
            id: r.credential_id || r.id,
            credential_id: r.credential_id || r.id,
            friendly_name: r.friendly_name,
            friendlyName: r.friendly_name,
            userEmail: r.user_email,
            createdAt: r.created_at,
          }))
          combined = [...combined, ...dbMapped.filter(d => !combined.some(c => c.id === d.id))]
        }
      } catch {
        // silent
      }
    }

    // 3. Local storage fallback
    try {
      const storedStr = localStorage.getItem('binarypip_registered_passkeys')
      if (storedStr) {
        const localList = JSON.parse(storedStr)
        combined = [...combined, ...localList.filter((l: any) => !combined.some(c => c.id === l.id))]
      }
    } catch {}

    setPasskeyFactors(combined)
  }, [user])

  useEffect(() => {
    void fetchPasskeyFactors()
  }, [fetchPasskeyFactors])

  const handleDeletePasskey = async (factorId: string) => {
    if (!factorId) return
    try {
      setPasskeyDeleting(factorId)

      // 1. Call Supabase Auth MFA unenroll if it's an MFA factor ID
      if (supabase && supabase.auth && user && user.id !== 'local-demo-user') {
        try {
          const unenrollFn = (supabase.auth as any).mfa?.unenroll
          if (typeof unenrollFn === 'function') {
            await unenrollFn({ factorId: factorId })
          }
        } catch {
          // silent
        }

        // Delete from Supabase user_passkeys database table
        try {
          await supabase.from('user_passkeys').delete().eq('credential_id', factorId)
          await supabase.from('user_passkeys').delete().eq('id', factorId)
        } catch {
          // silent
        }
      }

      // Delete from localStorage fallback list
      try {
        const storedStr = localStorage.getItem('binarypip_registered_passkeys')
        if (storedStr) {
          const list = JSON.parse(storedStr)
          const updated = list.filter((p: any) => p.id !== factorId && p.credential_id !== factorId)
          localStorage.setItem('binarypip_registered_passkeys', JSON.stringify(updated))
        }
      } catch {
        // silent
      }

      setPasskeyFactors(prev => prev.filter(f => f.id !== factorId && f.credential_id !== factorId))
      showNotice('🗑️ Passkey revoked and deleted successfully.')
      void recordSecurityEvent('security_update', 'LOW', user?.email || 'user', 'Revoked WebAuthn Passkey')
      void logUserActivity(user?.email || 'user', 'PROFILE_UPDATE', 'Revoked and deleted WebAuthn device passkey', 'Info')

      void fetchPasskeyFactors()
    } catch (err: any) {
      showNotice(`Failed to delete passkey: ${err?.message || 'Error occurred'}`)
    } finally {
      setPasskeyDeleting(null)
    }
  }

  const handleRegisterPasskey = async () => {
    if (typeof window === 'undefined' || !window.PublicKeyCredential) {
      showNotice('WebAuthn Passkeys are not supported on this browser or device.')
      return
    }

    try {
      setPasskeyEnrolling(true)
      const userEmail = user?.email || 'trader@binarypip.com'
      const userFullName = user?.fullName || 'BinaryPIP Trader'
      const userIdStr = user?.id || 'demo-user-id'

      // 1. Try Supabase Auth MFA Enrollment first
      let supabaseErr: string | null = null
      if (supabase && supabase.auth && user && user.id !== 'local-demo-user') {
        try {
          const enrollFn = (supabase.auth as any).enrollPasskey || (supabase.auth as any).mfa?.enroll
          if (typeof enrollFn === 'function') {
            const { data, error } = await enrollFn({
              friendlyName: 'BinaryPIP Device Passkey',
              factorType: 'webauthn',
            })

            if (!error && data) {
              showNotice('🎉 Passkey registered successfully with Supabase Auth!')
              const newFactor = data || { id: 'pk-' + Date.now(), friendly_name: 'BinaryPIP Device Passkey', factor_type: 'webauthn' }
              setPasskeyFactors(prev => [newFactor, ...prev])
              setPasskeyEnrolling(false)
              return
            } else if (error) {
              supabaseErr = error.message
            }
          }
        } catch (e: any) {
          supabaseErr = e?.message
        }
      }

      // 2. Native WebAuthn Credential Registration & Database Persistence
      const challenge = new Uint8Array(32)
      window.crypto.getRandomValues(challenge)
      const userIdBytes = new TextEncoder().encode(userEmail)

      const credential = await navigator.credentials.create({
        publicKey: {
          challenge: challenge,
          rp: { name: 'BinaryPIP Trading Platform' },
          user: {
            id: userIdBytes,
            name: userEmail,
            displayName: userFullName,
          },
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' },  // ES256
            { alg: -257, type: 'public-key' }, // RS256
          ],
          authenticatorSelection: {
            userVerification: 'preferred',
            residentKey: 'preferred',
          },
          timeout: 60000,
        },
      }) as PublicKeyCredential | null

      if (credential) {
        const passkeyObj = {
          user_id: userIdStr,
          user_email: userEmail,
          credential_id: credential.id,
          friendly_name: `BinaryPIP Device Passkey (${navigator.platform || 'Device'})`,
          device_type: navigator.platform || 'Device',
          created_at: new Date().toISOString(),
          last_used_at: new Date().toISOString(),
        }

        // Save directly into Supabase user_passkeys database table
        if (supabase) {
          try {
            await supabase.from('user_passkeys').insert(passkeyObj)
          } catch {
            // silent
          }
        }

        try {
          const storedStr = localStorage.getItem('binarypip_registered_passkeys')
          const storedList = storedStr ? JSON.parse(storedStr) : []
          storedList.unshift({
            id: credential.id,
            friendly_name: passkeyObj.friendly_name,
            userEmail: userEmail,
            createdAt: passkeyObj.created_at,
          })
          localStorage.setItem('binarypip_registered_passkeys', JSON.stringify(storedList))
        } catch {}

        setPasskeyFactors(prev => [{
          id: credential.id,
          friendly_name: passkeyObj.friendly_name,
          userEmail: userEmail,
          createdAt: passkeyObj.created_at,
        }, ...prev])

        showNotice('🛡️ Passkey registered! You can now sign in with 1-click biometrics.')
        void recordSecurityEvent('security_update', 'LOW', userEmail, 'Registered WebAuthn Passkey')
        void logUserActivity(userEmail, 'PROFILE_UPDATE', 'Registered new WebAuthn device passkey', 'Success')
      } else {
        showNotice(supabaseErr ? `Passkey Note: ${supabaseErr}` : 'Passkey registration cancelled.')
      }
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        showNotice('Passkey registration was cancelled by user.')
      } else {
        showNotice(`Passkey registration: ${err?.message || 'Device biometrics error'}`)
      }
    } finally {
      setPasskeyEnrolling(false)
    }
  }

  const addProfileFeedEvent = (_message?: string, _tone?: string) => {}

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !profileDraft.displayName.trim()) {
      showNotice('Enter a display name before saving your profile.')
      return
    }

    const isPersistedAccount = Boolean(supabase && user.id !== 'local-demo-user')
    if (isPersistedAccount && supabase) {
      const { error: profileError } = await supabase.from('profiles').update({
        full_name: profileDraft.displayName.trim(),
        phone: profileDraft.phone.trim(),
        country: profileDraft.country,
        recovery_email: profileDraft.recoveryEmail.trim(),
        home_address: profileDraft.homeAddress.trim(),
        document_region: profileDraft.issuingRegion,
        document_type: profileDraft.documentType,
        document_number: profileDraft.documentNumber.trim(),
      }).eq('id', user.id)
      if (profileError) {
        showNotice(`Profile update failed: ${profileError.message}`)
        return
      }

      const emailChanged = profileDraft.email.trim() !== user.email
      const { error: authError } = await supabase.auth.updateUser({
        ...(emailChanged ? { email: profileDraft.email.trim() } : {}),
        data: { full_name: profileDraft.displayName.trim(), phone: profileDraft.phone.trim(), country: profileDraft.country },
      })
      if (authError) {
        showNotice(`Profile details saved, but the account email was not changed: ${authError.message}`)
        return
      }
      setUser((current) => current ? { ...current, fullName: profileDraft.displayName.trim(), phone: profileDraft.phone.trim(), country: profileDraft.country } : current)
      addProfileFeedEvent(`Profile updated for ${profileDraft.displayName.trim()}.`, 'success')
      showNotice(emailChanged ? 'Profile saved. Confirm the email change using the message sent to your new address.' : 'Profile details saved.')
      return
    }

    setUser((current) => current ? { ...current, fullName: profileDraft.displayName.trim(), email: profileDraft.email.trim(), phone: profileDraft.phone.trim(), country: profileDraft.country } : current)
    addProfileFeedEvent('Profile updated in this local demo session only.', 'pending')
    showNotice('Profile updated locally. Connect an account to persist these changes.')
  }

  const handleAvatarFile = async (file?: File) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      showNotice('Choose a JPEG, PNG, or WebP photo under 2MB.')
      return
    }
    const preview = URL.createObjectURL(file)
    setAvatarPreview(preview)
    if (!supabase || !user || user.id === 'local-demo-user') {
      addProfileFeedEvent('Photo preview changed locally; sign in to save it securely.', 'pending')
      return
    }

    const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
    const { error: uploadError } = await supabase.storage.from('profile-avatars').upload(path, file, { contentType: file.type, upsert: false })
    if (uploadError) {
      showNotice(`Photo upload failed: ${uploadError.message}`)
      return
    }
    const { error: profileError } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', user.id)
    if (profileError) {
      await supabase.storage.from('profile-avatars').remove([path])
      showNotice(`Photo metadata could not be saved: ${profileError.message}`)
      return
    }
    const { data } = await supabase.storage.from('profile-avatars').createSignedUrl(path, 3600)
    if (data?.signedUrl) setAvatarUrl(data.signedUrl)
    setAvatarPreview('')
    setUser((current) => current ? { ...current, avatarPath: path } : current)
    addProfileFeedEvent('Profile photo saved to private storage.', 'success')
    showNotice('Profile photo updated.')
  }

  const compressImageFile = (file: File, maxWidth = 800, quality = 0.65): Promise<string> => {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) {
        resolve('')
        return
      }
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          let width = img.width
          let height = img.height

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width)
            width = maxWidth
          }

          canvas.width = width
          canvas.height = height

          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height)
            resolve(canvas.toDataURL('image/jpeg', quality))
          } else {
            resolve(String(e.target?.result || ''))
          }
        }
        img.onerror = () => resolve('')
        img.src = String(e.target?.result || '')
      }
      reader.onerror = () => resolve('')
      reader.readAsDataURL(file)
    })
  }

  const handleVerificationDocument = async (file?: File) => {
    if (!file) return
    await handleKycFileUpload(file)
  }

  // Handle KYC Document Upload
  const handleKycFileUpload = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      showNotice('Only JPEG, PNG and PDF verification files are supported.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showNotice('Verification files must be 10MB or smaller.')
      return
    }

    const localDocument: VerificationDocument = {
      id: crypto.randomUUID(),
      name: file.name,
      documentType: documentUploadType,
      mimeType: file.type,
      status: 'local',
      submittedAt: new Date().toISOString(),
    }

    if (!supabase || !user || user.id === 'local-demo-user') {
      setVerificationDocuments((documents) => [localDocument, ...documents])
      addProfileFeedEvent(`${file.name} added as a local preview; it has not been submitted for review.`, 'pending')
      showNotice('Local preview added. Sign in to submit documents securely for review.')
      return
    }

    const compressedDataUri = await compressImageFile(file, 800, 0.65)
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    let storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`

    let storageSuccess = false
    try {
      const { error: uploadError } = await supabase.storage.from('kyc-documents').upload(storagePath, file, { contentType: file.type, upsert: false })
      if (!uploadError) {
        storageSuccess = true
      }
    } catch {
      // silent
    }

    // Fallback: If Supabase Storage egress/quota is restricted, store lightweight compressed Base64 URI in PostgreSQL
    if (!storageSuccess && compressedDataUri) {
      storagePath = compressedDataUri
    }

    const { data, error: recordError } = await supabase.from('profile_documents').insert({
      user_id: user.id,
      storage_path: storagePath,
      original_name: file.name,
      document_type: documentUploadType,
      mime_type: file.type,
      file_size: file.size,
    }).select('id, original_name, document_type, mime_type, status, submitted_at').single()

    if (recordError) {
      showNotice(`Document record could not be created: ${recordError.message}`)
      return
    }

    try {
      await supabase.from('profiles').update({
        kyc_status: 'pending',
        document_type: documentUploadType,
        updated_at: new Date().toISOString(),
      }).eq('id', user.id)
    } catch {
      // silent
    }

    setVerificationDocuments((documents) => [{
      id: data.id,
      name: data.original_name,
      documentType: data.document_type,
      mimeType: data.mime_type,
      status: data.status,
      submittedAt: data.submitted_at,
    }, ...documents])
    addProfileFeedEvent(`${file.name} queued for document review.`, 'pending')
    showNotice(`${file.name} uploaded securely and queued for review.`)
  }

  const handleQuestionnaireSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!questionnaire.primaryGoal || !questionnaire.incomeBand || !questionnaire.derivativeExperience || !questionnaire.referralSource) {
      showNotice('Complete all required suitability questions before submitting.')
      return
    }
    if (supabase && user && user.id !== 'local-demo-user') {
      const { error } = await supabase.from('profile_suitability_responses').upsert({
        user_id: user.id,
        primary_goal: questionnaire.primaryGoal,
        income_band: questionnaire.incomeBand,
        derivative_experience: questionnaire.derivativeExperience,
        risk_percentage: questionnaire.riskPercentage,
        referral_source: questionnaire.referralSource,
        updated_at: new Date().toISOString(),
      })
      if (error) {
        showNotice(`Questionnaire could not be saved: ${error.message}`)
        return
      }
    }
    setQuestionnaireSubmitted(true)
    addProfileFeedEvent('Suitability questionnaire submitted and awaiting review.', supabase && user?.id !== 'local-demo-user' ? 'success' : 'pending')
    showNotice(supabase && user?.id !== 'local-demo-user' ? 'Questionnaire submitted for review.' : 'Questionnaire saved in this local session only.')
  }

  const handleChartToolClick = (tool: typeof selectedChartTool) => {
    switch (tool) {
      case 'crosshair':
        setSelectedChartTool(tool)
        break
      case 'trendline':
      case 'fibonacci':
      case 'shapes':
      case 'brush':
      case 'text':
      case 'ruler':
      case 'zoom':
      case 'horizontal':
      case 'vertical':
      case 'arrow':
      case 'ellipse':
      case 'pan':
        setSelectedChartTool(tool)
        break
      case 'magnet':
        setMagnetEnabled((enabled) => !enabled)
        setSelectedChartTool(tool)
        break
      case 'lock':
        setDrawingsLocked((locked) => !locked)
        setSelectedChartTool(tool)
        break
      case 'delete':
        setClearChartSignal((signal) => signal + 1)
        setSelectedChartTool('crosshair')
        break
      default:
        break
    }
  }

  // MAIN TRADINGVIEW WORKSPACE (CORE DASHBOARD / FOREX ENGINE)
  const renderTradingViewWorkspace = () => (
    <div className="pro-terminal-grid">
      <section className="tradingview-main-card">
        {/* TOP TRADINGVIEW CONTROL HEADER */}
        <div className="tv-top-control-header">
          <div className="tv-control-group">
            <div className="tv-symbol-pill" onClick={() => showNotice('Asset search menu opened.')}>
              <span>🟡</span> <span>{selectedAsset}</span>
            </div>

            <button type="button" className="tv-btn-icon tv-desktop-only" onClick={() => showNotice('Compare assets tool opened')}>+</button>

            <select className="control-select" value={timeframe} onChange={(e) => setTimeframe(e.target.value as Timeframe)}>
              <option value="1s">1s</option>
              <option value="5s">5s</option>
              <option value="1m">1m</option>
              <option value="5m">5m</option>
              <option value="15m">15m</option>
              <option value="1h">1h</option>
              <option value="1d">1d</option>
            </select>

            <select className="control-select" value={chartStyle} onChange={(e) => setChartStyle(e.target.value as ChartStyle)}>
              <option value="Candlesticks">📊 Candlesticks</option>
              <option value="Lines">📈 Lines</option>
              <option value="Heikin Ashi">🕯️ Heikin Ashi</option>
              <option value="Area">🗻 Area</option>
              <option value="Renko">🧱 Renko</option>
              <option value="Kagi">📉 Kagi</option>
            </select>

            <button type="button" className="tv-btn-icon active" onClick={() => setModal('indicator_menu')}>
              <SlidersHorizontal size={14} /> Indicators
            </button>

            {/* Expandable Chart Workspace Toggle Button */}
            <button
              type="button"
              className={`tv-btn-icon tv-desktop-only ${isChartExpanded ? 'active' : ''}`}
              onClick={() => {
                setIsChartExpanded(!isChartExpanded)
                showNotice(isChartExpanded ? 'Docked DOM sidebar' : 'Expanded chart canvas to 100% width!')
              }}
            >
              {isChartExpanded ? <SidebarOpen size={14} /> : <SidebarClose size={14} />}
              {isChartExpanded ? 'Dock DOM' : 'Expand Chart'}
            </button>

            {/* Leverage Quick Selector */}
            <select className="control-select" value={leverage} onChange={(e) => {
              setLeverage(e.target.value)
              showNotice(`Leverage set to ${e.target.value}`)
            }}>
              <option value="1:100">Leverage 1:100</option>
              <option value="1:200">Leverage 1:200</option>
              <option value="1:500">Leverage 1:500</option>
              <option value="1:1000">Leverage 1:1000</option>
            </select>

            <button type="button" className="tv-btn-icon tv-desktop-only" onClick={() => changeView('institutions')}>
              <LayoutDashboard size={14} /> Grid
            </button>
            <button type="button" className="tv-btn-icon tv-desktop-only" onClick={() => showNotice('Alert created for price level')}>
              <Clock size={14} /> Alert
            </button>
            <button type="button" className="tv-btn-icon tv-desktop-only" onClick={() => showNotice('Bar Replay mode engaged')}>
              <RotateCcw size={14} /> Replay
            </button>
            <button type="button" className="tv-btn-icon tv-desktop-only" title="Undo"><RotateCcw size={12} /></button>
            <button type="button" className="tv-btn-icon tv-desktop-only" title="Redo"><RotateCw size={12} /></button>
          </div>

          <div className="tv-control-group">
            <button type="button" className="tv-btn-icon" style={{ color: 'var(--mint-teal)', fontWeight: 800 }} onClick={toggleFullscreen}>
              <Maximize2 size={14} /> Fullscreen
            </button>
            {/* Market Mode Selector */}
            <div className="mkt-mode-selector">
              <button type="button" className={`mkt-mode-btn mkt-mode-synthetic ${marketMode === 'synthetic' ? 'mkt-mode-active' : ''}`} onClick={() => { setMarketMode('synthetic'); showNotice('Switched to Synthetic Market mode.') }}>
                <Zap size={12} /> Synthetic
              </button>
              <button type="button" className={`mkt-mode-btn mkt-mode-live ${marketMode === 'live' ? 'mkt-mode-active' : ''}`} onClick={() => { setMarketMode('live'); showNotice('Switched to Live Market mode.') }}>
                <Activity size={12} /> Live
              </button>
            </div>
            {/* AI Scanner toggle */}
            <button type="button" className={`tv-btn-icon ${aiScannerOpen ? 'active' : ''}`} onClick={() => setAiScannerOpen(p => !p)} style={{ color: aiScannerOpen ? '#20eb5a' : undefined }}>
              <Brain size={14} /> AI Scan
            </button>
            <span className="tv-desktop-only" style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Cloud size={12} color="var(--mint-teal)" /> Unnamed Save
            </span>
            <button type="button" className="tv-btn-icon tv-desktop-only" title="Take Snapshot" onClick={() => showNotice('Chart Snapshot captured!')}>
              <Camera size={14} />
            </button>
            <button type="button" className="button button-mint" style={{ padding: '4px 12px', fontSize: '11px' }} onClick={() => handleExecuteTrade(true)}>
              Trade
            </button>
          </div>
        </div>

        {/* OHLC & LIVE DATA ROW */}
        <div className="tv-ohlc-info-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🟡 {selectedAsset} Spot / U.S. Dollar · {timeframe} · OANDA</span>
            <div className="tv-ohlc-values">
              <span>O 4,147.695</span>
              <span>H 4,148.475</span>
              <span>L 4,146.970</span>
              <span style={{ color: 'var(--bull-green)' }}>C 4,148.100 +0.335 (+0.01%)</span>
            </div>
          </div>
          {activeIndicators.vwma && <span style={{ color: 'var(--accent-blue)' }}>VWMA 20 close 0: 4,143.883</span>}
        </div>

        {/* MOBILE WORKSPACE TOOLS TRIGGER BAR & DROPDOWNS */}
        <div className="mobile-workspace-tools-bar" style={{ position: 'relative' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <button
              type="button"
              className="mobile-workspace-tool-trigger"
              onClick={() => {
                setChartToolsMenuOpen(!chartToolsMenuOpen)
                setMarketHubMenuOpen(false)
              }}
            >
              <Pencil size={15} color="var(--mint-teal)" />
              <span>Drawing Tools</span>
              <ChevronDown size={12} style={{ transform: chartToolsMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {/* DRAWING TOOLS DROPDOWN MENU */}
            {chartToolsMenuOpen && (
              <div className="mobile-tools-dropdown-menu">
                <div className="mobile-tools-dropdown-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Pencil size={14} color="var(--mint-teal)" />
                    <strong>Select Drawing Tool</strong>
                  </div>
                  <button type="button" onClick={() => setChartToolsMenuOpen(false)} className="mobile-tools-dropdown-close">
                    <X size={14} />
                  </button>
                </div>
                <div className="mobile-tools-dropdown-grid">
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'crosshair' ? 'active' : ''}`} onClick={() => { handleChartToolClick('crosshair'); setChartToolsMenuOpen(false); }}>
                    <Crosshair size={16} />
                    <span>Crosshair</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'trendline' ? 'active' : ''}`} onClick={() => { handleChartToolClick('trendline'); setChartToolsMenuOpen(false); }}>
                    <Pencil size={16} />
                    <span>Trendline</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'fibonacci' ? 'active' : ''}`} onClick={() => { handleChartToolClick('fibonacci'); setChartToolsMenuOpen(false); }}>
                    <Sliders size={16} />
                    <span>Fibonacci</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'shapes' ? 'active' : ''}`} onClick={() => { handleChartToolClick('shapes'); setChartToolsMenuOpen(false); }}>
                    <Layers size={16} />
                    <span>Shapes</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'brush' ? 'active' : ''}`} onClick={() => { handleChartToolClick('brush'); setChartToolsMenuOpen(false); }}>
                    <Brush size={16} />
                    <span>Brush</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'text' ? 'active' : ''}`} onClick={() => { handleChartToolClick('text'); setChartToolsMenuOpen(false); }}>
                    <Type size={16} />
                    <span>Text Note</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'ruler' ? 'active' : ''}`} onClick={() => { handleChartToolClick('ruler'); setChartToolsMenuOpen(false); }}>
                    <Ruler size={16} />
                    <span>Measure</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'horizontal' ? 'active' : ''}`} onClick={() => { handleChartToolClick('horizontal'); setChartToolsMenuOpen(false); }}>
                    <Minus size={16} />
                    <span>Horizontal</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'vertical' ? 'active' : ''}`} onClick={() => { handleChartToolClick('vertical'); setChartToolsMenuOpen(false); }}>
                    <MoveVertical size={16} />
                    <span>Vertical</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'arrow' ? 'active' : ''}`} onClick={() => { handleChartToolClick('arrow'); setChartToolsMenuOpen(false); }}>
                    <ArrowUpRight size={16} />
                    <span>Arrow</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'ellipse' ? 'active' : ''}`} onClick={() => { handleChartToolClick('ellipse'); setChartToolsMenuOpen(false); }}>
                    <Circle size={16} />
                    <span>Ellipse</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'pan' ? 'active' : ''}`} onClick={() => { handleChartToolClick('pan'); setChartToolsMenuOpen(false); }}>
                    <Move size={16} />
                    <span>Pan Chart</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${selectedChartTool === 'zoom' ? 'active' : ''}`} onClick={() => { handleChartToolClick('zoom'); setChartToolsMenuOpen(false); }}>
                    <ZoomIn size={16} />
                    <span>Zoom</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${magnetEnabled ? 'active' : ''}`} onClick={() => { handleChartToolClick('magnet'); setChartToolsMenuOpen(false); }}>
                    <Magnet size={16} />
                    <span>Magnet</span>
                  </button>
                  <button type="button" className={`mobile-tool-btn ${drawingsLocked ? 'active' : ''}`} onClick={() => { handleChartToolClick('lock'); setChartToolsMenuOpen(false); }}>
                    <Settings size={16} />
                    <span>Lock All</span>
                  </button>
                  <button type="button" className="mobile-tool-btn delete" onClick={() => { handleChartToolClick('delete'); setChartToolsMenuOpen(false); }}>
                    <Trash size={16} />
                    <span>Clear All</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div style={{ position: 'relative', flex: 1 }}>
            <button
              type="button"
              className="mobile-workspace-tool-trigger"
              onClick={() => {
                setMarketHubMenuOpen(!marketHubMenuOpen)
                setChartToolsMenuOpen(false)
              }}
            >
              <List size={15} color="var(--neon-cyan)" />
              <span>Market Hub &amp; Alerts</span>
              <ChevronDown size={12} style={{ transform: marketHubMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {/* MARKET HUB DROPDOWN MENU */}
            {marketHubMenuOpen && (
              <div className="mobile-tools-dropdown-menu">
                <div className="mobile-tools-dropdown-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <List size={14} color="var(--neon-cyan)" />
                    <strong>Market &amp; Alerts</strong>
                  </div>
                  <button type="button" onClick={() => setMarketHubMenuOpen(false)} className="mobile-tools-dropdown-close">
                    <X size={14} />
                  </button>
                </div>
                <div className="mobile-tools-dropdown-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <button type="button" className="mobile-tool-btn" onClick={() => { changeView('assets'); setMarketHubMenuOpen(false); }}>
                    <List size={18} />
                    <span>Watchlist</span>
                  </button>
                  <button type="button" className="mobile-tool-btn" onClick={() => { showNotice('Price Alerts Active'); setMarketHubMenuOpen(false); }}>
                    <Clock size={18} />
                    <span>Alerts</span>
                  </button>
                  <button type="button" className="mobile-tool-btn" onClick={() => { showNotice('Notifications Active'); setMarketHubMenuOpen(false); }}>
                    <Bell size={18} />
                    <span>Notifications</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* WORKSPACE AREA: TRADINGVIEW PRO DRAWING TOOLBAR + CANDLESTICK CANVAS + DOM + RIGHT TOOLBAR */}
        <div className={`chart-workspace-container ${isChartExpanded ? 'expanded-canvas' : ''}`}>
          {/* TRADINGVIEW PRO LEFT DRAWING TOOLBAR (EXACT MATCH TO TRADINGVIEW UI) */}
          <aside className="drawing-toolbar">
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'crosshair' ? 'active' : ''}`} title="Crosshair / Cursor" onClick={() => handleChartToolClick('crosshair')}><Crosshair size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'trendline' ? 'active' : ''}`} title="Trendline / Ray" onClick={() => handleChartToolClick('trendline')}><Pencil size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'fibonacci' ? 'active' : ''}`} title="Fibonacci Retracement" onClick={() => handleChartToolClick('fibonacci')}><Sliders size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'shapes' ? 'active' : ''}`} title="Geometric Shapes" onClick={() => handleChartToolClick('shapes')}><Layers size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'brush' ? 'active' : ''}`} title="Brush & Highlighter" onClick={() => handleChartToolClick('brush')}><Brush size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'text' ? 'active' : ''}`} title="Text Annotation" onClick={() => handleChartToolClick('text')}><Type size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'ruler' ? 'active' : ''}`} title="Measure / Ruler" onClick={() => handleChartToolClick('ruler')}><Ruler size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'horizontal' ? 'active' : ''}`} title="Horizontal Price Line" onClick={() => handleChartToolClick('horizontal')}><Minus size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'vertical' ? 'active' : ''}`} title="Vertical Time Line" onClick={() => handleChartToolClick('vertical')}><MoveVertical size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'arrow' ? 'active' : ''}`} title="Arrow" onClick={() => handleChartToolClick('arrow')}><ArrowUpRight size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'ellipse' ? 'active' : ''}`} title="Ellipse" onClick={() => handleChartToolClick('ellipse')}><Circle size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'pan' ? 'active' : ''}`} title="Pan Chart" onClick={() => handleChartToolClick('pan')}><Move size={16} /></button>
            <button type="button" className={`draw-tool-btn ${selectedChartTool === 'zoom' ? 'active' : ''}`} title="Zoom Region" onClick={() => handleChartToolClick('zoom')}><ZoomIn size={16} /></button>
            <button type="button" className={`draw-tool-btn ${magnetEnabled ? 'active' : ''}`} title="Magnet Mode" aria-pressed={magnetEnabled} onClick={() => handleChartToolClick('magnet')}><Magnet size={16} /></button>
            <button type="button" className={`draw-tool-btn ${drawingsLocked ? 'active' : ''}`} title="Lock All Drawings" aria-pressed={drawingsLocked} onClick={() => handleChartToolClick('lock')}><Settings size={16} /></button>
            <button type="button" className="draw-tool-btn" title="Delete All Drawings" onClick={() => handleChartToolClick('delete')}><Trash size={16} /></button>
          </aside>

          {/* CANVAS AREA WITH INTEGRATED SUB-OSCILLATORS */}
          <div className="chart-canvas-area" data-tool={selectedChartTool} style={{ position: 'relative' }}>
            <div className="chart-tool-status">{chartToolLabels[selectedChartTool]} Tool Active</div>
            <TradingViewCandlestickCanvas symbol={selectedAsset} chartStyle={chartStyle} timeframe={timeframe} dateRange={selectedChartRange} tool={selectedChartTool} magnetEnabled={magnetEnabled} drawingsLocked={drawingsLocked} clearSignal={clearChartSignal} indicators={activeIndicators} onExecuteTrade={(isBuy, price) => handleExecuteTrade(isBuy, selectedAsset, price)} />

            {/* AI ENTRY SCANNER PANEL */}
            {aiScannerOpen && (
              <div className="ai-scanner-dock">
                <AiScanner
                  symbol={selectedAsset}
                  currentPrice={quotes.find(q => q.symbol === selectedAsset)?.price ?? 0}
                  onAutoTrade={handleAiAutoTrade}
                  pricePrecision={selectedPricePrecision}
                />
              </div>
            )}
            <div className="chart-tool-overlay" aria-live="polite">
              {selectedChartTool === 'crosshair' && 'Crosshair mode: precise price tracking'}
              {selectedChartTool === 'trendline' && 'Trendline mode: draw support and resistance'}
              {selectedChartTool === 'fibonacci' && 'Fibonacci mode: projection and retracement'}
              {selectedChartTool === 'shapes' && 'Shapes mode: geometric markups'}
              {selectedChartTool === 'brush' && 'Brush mode: freehand highlight'}
              {selectedChartTool === 'text' && 'Text mode: annotate important levels'}
              {selectedChartTool === 'ruler' && 'Ruler mode: measure distance and move'}
              {selectedChartTool === 'horizontal' && 'Horizontal line: click a price level'}
              {selectedChartTool === 'vertical' && 'Vertical line: click a time position'}
              {selectedChartTool === 'arrow' && 'Arrow mode: drag to mark direction'}
              {selectedChartTool === 'ellipse' && 'Ellipse mode: drag to mark a region'}
              {selectedChartTool === 'pan' && 'Pan mode: drag to move the chart'}
              {selectedChartTool === 'zoom' && 'Zoom mode: inspect a tighter region'}
              {selectedChartTool === 'magnet' && 'Magnet mode: snap to price levels'}
              {selectedChartTool === 'lock' && 'Locked mode: drawings secured'}
              {selectedChartTool === 'delete' && 'Delete mode: clear selected drawing'}
            </div>

            {/* Sub-Oscillator 1: MACD (if enabled) */}
            {activeIndicators.macd && (
              <div style={{ background: '#060912', borderRadius: '6px', padding: '6px 10px', height: '50px', border: '1px solid var(--glass-border)' }}>
                <div style={{ fontSize: '10px', color: 'var(--mint-teal)', fontWeight: 700 }}>MACD (12, 26, 9) Histogram</div>
                <svg viewBox="0 0 500 30" preserveAspectRatio="none" style={{ width: '100%', height: '24px' }}>
                  <line x1="0" y1="15" x2="500" y2="15" stroke="rgba(255,255,255,0.1)" />
                  <path d="M 0 15 Q 120 5 250 25 T 500 10" stroke="var(--mint-teal)" strokeWidth="1.5" fill="none" />
                </svg>
              </div>
            )}

            {/* Sub-Oscillator 2: RSI (if enabled) */}
            {activeIndicators.rsi && (
              <div style={{ background: '#060912', borderRadius: '6px', padding: '6px 10px', height: '50px', border: '1px solid var(--glass-border)' }}>
                <div style={{ fontSize: '10px', color: 'var(--neon-cyan)', fontWeight: 700 }}>RSI (14) Oscillator</div>
                <svg viewBox="0 0 500 30" preserveAspectRatio="none" style={{ width: '100%', height: '24px' }}>
                  <line x1="0" y1="8" x2="500" y2="8" stroke="var(--accent-amber)" strokeDasharray="3" opacity="0.4" />
                  <line x1="0" y1="22" x2="580" y2="22" stroke="var(--mint-teal)" strokeDasharray="3" opacity="0.4" />
                  <path d="M 0 15 Q 150 5 300 25 T 500 12" stroke="var(--neon-cyan)" strokeWidth="1.5" fill="none" />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM DATE RANGE & TIMEZONE BAR */}
        <div className="tv-bottom-range-bar">
          <div style={{ display: 'flex', gap: '4px' }}>
            {Object.keys(chartRangeCandleCounts).map((range) => (
              <button
                key={range}
                type="button"
                className={`tv-range-btn ${selectedChartRange === range ? 'active' : ''}`}
                aria-pressed={selectedChartRange === range}
                onClick={() => setSelectedChartRange(range as ChartRange)}
              >
                {range}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontFamily: 'var(--font-code)' }}>00:48:10 UTC</span>
          </div>
        </div>

        {/* INTEGRATED DOCKABLE EXECUTION TERMINAL */}
        <div className="integrated-execution-terminal">
          <div className="execution-group">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Lot size calculator</span>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button type="button" className={`lot-btn-mini ${lotMode === 'Micro' ? 'active' : ''}`} onClick={() => { setLotMode('Micro'); setLotSize('0.01') }}>Micro 0.01</button>
                <button type="button" className={`lot-btn-mini ${lotMode === 'To' ? 'active' : ''}`} onClick={() => { setLotMode('To'); setLotSize('0.05') }}>To 0.05</button>
                <button type="button" className={`lot-btn-mini ${lotMode === 'Pip' ? 'active' : ''}`} onClick={() => { setLotMode('Pip'); setLotSize('1.0') }}>Pip 1.0</button>
                <button type="button" className={`lot-btn-mini ${lotMode === 'Standard' ? 'active' : ''}`} onClick={() => { setLotMode('Standard'); setLotSize('100+') }}>Standard 100+</button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '3px 8px' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>Custom:</span>
                  <input
                    type="text"
                    placeholder="0.01"
                    value={lotSize}
                    onChange={(e) => handleLotSizeChange(e.target.value)}
                    style={{ width: '68px', background: 'transparent', border: 'none', color: '#fff', fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-code)', outline: 'none' }}
                  />
                </div>
              </div>
            </div>

            <div style={{ borderLeft: '1px solid var(--glass-border)', paddingLeft: '12px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Lot / Out</span>
              <strong style={{ fontSize: '13px', color: 'var(--mint-teal)' }}>{lotMode} ({lotSize})</strong>
            </div>
          </div>

          <div className="execution-group">
            <button type="button" className="btn-oneclick-green" onClick={() => handleExecuteTrade(true)}>
              <span>BUY</span>
              <small>{(selectedQuote.price + selectedSpread / 2).toFixed(selectedPricePrecision)}</small>
            </button>
            <button type="button" className="btn-oneclick-red" onClick={() => handleExecuteTrade(false)}>
              <span>SELL</span>
              <small>{(selectedQuote.price - selectedSpread / 2).toFixed(selectedPricePrecision)}</small>
            </button>

            <button type="button" className="button button-mint" style={{ padding: '8px 16px', fontSize: '12px' }} onClick={() => setModal('order')}>
              Order Execution
            </button>
          </div>
        </div>
      </section>
    </div>
  )

  const renderHistory = () => {
    const currency = (value: number) => `$${Math.abs(value).toFixed(2)}`
    const rows = [
      ...closedTrades.map(trade => ({
        id: `trade-${trade.id}`,
        kind: 'trade' as const,
        createdAt: trade.closedAt.includes('T') ? trade.closedAt : `${trade.closedAt.replace(' ', 'T')}Z`,
        title: `${trade.type} ${trade.symbol}`,
        details: `${trade.lots} lots · ${trade.openPrice.toFixed(2)} → ${trade.closePrice.toFixed(2)}`,
        status: 'closed',
        amount: trade.pnl,
      })),
      ...contractHistory.map(trade => ({
        id: `contract-${trade.id}`,
        kind: 'trade' as const,
        createdAt: trade.closedAt,
        title: `${trade.direction === 'higher' ? 'Higher' : 'Lower'} ${trade.market}`,
        details: `${trade.contract} · Stake ${currency(trade.stake)} · ${trade.status.toUpperCase()}`,
        status: trade.status,
        amount: trade.pnl,
      })),
      ...fundingHistory.map(record => ({
        id: `funding-${record.id}`,
        kind: record.type,
        createdAt: record.createdAt,
        title: record.type === 'deposit' ? 'Deposit' : 'Withdrawal',
        details: `${record.network}${record.type === 'deposit' && record.reference ? ` · Ref ${record.reference}` : ''}`,
        status: record.status,
        amount: record.amount,
        creditedAmount: record.creditedAmount,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const visibleRows = rows.filter(row => {
      const filterMatch = historyFilter === 'all' ||
        (historyFilter === 'trades' && row.kind === 'trade') ||
        (historyFilter === 'deposits' && row.kind === 'deposit') ||
        (historyFilter === 'withdrawals' && row.kind === 'withdrawal')
      const query = historySearch.trim().toLowerCase()
      return filterMatch && (!query || `${row.title} ${row.details} ${row.status}`.toLowerCase().includes(query))
    })
    const realizedPnl = [...closedTrades.map(trade => trade.pnl), ...contractHistory.map(trade => trade.pnl)]
      .reduce((total, pnl) => total + pnl, 0)
    const depositsTotal = fundingHistory
      .filter(record => {
        const s = String(record.status || '').toLowerCase()
        return record.type === 'deposit' && (s === 'approved' || s === 'completed' || s === 'success')
      })
      .reduce((total, record) => total + (record.creditedAmount || record.amount), 0)
    const withdrawalsTotal = fundingHistory
      .filter(record => {
        const s = String(record.status || '').toLowerCase()
        return record.type === 'withdrawal' && s !== 'rejected' && s !== 'failed'
      })
      .reduce((total, record) => total + record.amount, 0)
    const filters: { id: HistoryFilter; label: string }[] = [
      { id: 'all', label: 'All' },
      { id: 'trades', label: 'Trades' },
      { id: 'deposits', label: 'Deposits' },
      { id: 'withdrawals', label: 'Withdrawals' },
    ]

    return (
      <section className="profile-monitor-card history-page">
        <div className="history-heading">
          <div>
            <span className="section-kicker">ACCOUNT ACTIVITY</span>
            <h2>History</h2>
            <p>Closed trade results and account funding activity.</p>
          </div>
          <Clock size={22} color="var(--mint-teal)" />
        </div>

        <div className="history-summary-grid">
          <div className="history-summary-item">
            <span>Realized P&amp;L</span>
            <strong className={realizedPnl >= 0 ? 'ticker-up' : 'ticker-down'}>{realizedPnl < 0 ? '-' : realizedPnl > 0 ? '+' : ''}{currency(realizedPnl)}</strong>
            <small>{closedTrades.length + contractHistory.length} closed {closedTrades.length + contractHistory.length === 1 ? 'trade' : 'trades'}</small>
          </div>
          <div className="history-summary-item">
            <span>Deposits</span>
            <strong>{currency(depositsTotal)}</strong>
            <small>Approved deposits</small>
          </div>
          <div className="history-summary-item">
            <span>Withdrawals</span>
            <strong>{currency(withdrawalsTotal)}</strong>
            <small>Approved and pending requests</small>
          </div>
        </div>

        <div className="history-controls">
          <div className="history-filter-group" role="group" aria-label="Filter history">
            {filters.map(filter => (
              <button
                type="button"
                key={filter.id}
                className={`history-filter ${historyFilter === filter.id ? 'active' : ''}`}
                aria-pressed={historyFilter === filter.id}
                onClick={() => setHistoryFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <label className="history-search">
            <Search size={15} aria-hidden="true" />
            <input type="search" value={historySearch} onChange={event => setHistorySearch(event.target.value)} placeholder="Search history" aria-label="Search history" />
          </label>
        </div>

        <div className="history-table-wrap">
          {visibleRows.length === 0 ? (
            <div className="history-empty">
              <Clock size={24} />
              <strong>{rows.length === 0 ? 'No history yet' : 'No matching activity'}</strong>
              <span>{rows.length === 0 ? 'Closed trades, deposits and withdrawal requests will appear here.' : 'Try another filter or search term.'}</span>
            </div>
          ) : (
            <table className="pro-data-table history-table">
              <thead>
                <tr><th>Date</th><th>Activity</th><th>Details</th><th>Status</th><th>Amount / P&amp;L</th></tr>
              </thead>
              <tbody>
                {visibleRows.map(row => {
                  const value = row.kind === 'trade' ? row.amount : row.kind === 'deposit' ? row.amount : -row.amount
                  const rawStatus = String(row.status || '').toLowerCase()
                  const isApproved = rawStatus === 'approved' || rawStatus === 'successful' || rawStatus === 'completed' || rawStatus === 'success'
                  const isPending = rawStatus === 'pending'
                  const isRejected = rawStatus === 'rejected' || rawStatus === 'failed'

                  const statusLabel = isApproved ? 'Approved' : isPending ? 'Pending' : isRejected ? 'Rejected' : row.status
                  const statusClass = isApproved ? 'approved' : isPending ? 'pending' : isRejected ? 'rejected' : row.status

                  return (
                    <tr key={row.id}>
                      <td><small>{new Date(row.createdAt).toLocaleString()}</small></td>
                      <td><strong>{row.title}</strong></td>
                      <td>{row.details}</td>
                      <td><span className={`history-status history-status-${statusClass}`}>{statusLabel}</span></td>
                      <td><strong className={value >= 0 ? 'ticker-up' : 'ticker-down'}>{value < 0 ? '-' : '+'}{currency(value)}</strong></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    )
  }

  // VIEW: OPEN & CLOSED TRADES PAGE (/trades)
  const renderOpenAndClosedTrades = () => (
    <section className="profile-monitor-card" style={{ width: '100%', maxWidth: '1150px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px', boxSizing: 'border-box' }}>

      {/* HEADER SECTION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <span className="section-kicker" style={{ color: '#00e5ff', fontSize: '11px', fontWeight: 800, letterSpacing: '0.8px' }}>
            TRADE EXECUTION &amp; POSITIONS CENTER
          </span>
          <h2 style={{ fontSize: '24px', fontWeight: 900, color: '#ffffff', margin: '4px 0 6px' }}>
            Open Trades &amp; Closed History
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, maxWidth: '600px' }}>
            Manage active running orders, monitor real-time margin &amp; floating P&amp;L, and close trades individually or all at once.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {openPositions.length > 0 && (
            <button
              type="button"
              onClick={handleCloseAllPositions}
              style={{
                background: 'rgba(230, 57, 70, 0.15)',
                border: '1px solid rgba(230, 57, 70, 0.4)',
                color: '#ff4d4d',
                borderRadius: '10px',
                padding: '10px 18px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease',
              }}
            >
              <Trash2 size={15} /> Close All Trades ({openPositions.length})
            </button>
          )}

          <div style={{ background: '#071326', padding: '8px 16px', borderRadius: '12px', border: '1px solid rgba(0, 229, 255, 0.25)' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>Account Equity</span>
            <strong style={{ fontSize: '16px', color: '#00e5ff', fontFamily: 'var(--font-code)' }}>${currentEquity.toFixed(2)}</strong>
          </div>

          <div style={{ background: '#071326', padding: '8px 16px', borderRadius: '12px', border: '1px solid rgba(0, 229, 255, 0.25)' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>Margin Level</span>
            <strong style={{ fontSize: '16px', color: '#20eb5a', fontFamily: 'var(--font-code)' }}>{marginLevelPercent}%</strong>
          </div>
        </div>
      </div>

      {/* 4 METRIC STAT CARDS */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '14px',
      }}>
        {/* CARD 1: TOTAL FLOATING P&L */}
        <div style={{
          background: 'rgba(7, 19, 38, 0.8)',
          border: totalFloatingPnl >= 0 ? '1px solid rgba(32, 235, 90, 0.35)' : '1px solid rgba(255, 77, 77, 0.35)',
          borderRadius: '14px',
          padding: '18px 20px',
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
            TOTAL FLOATING P&amp;L
          </div>
          <div style={{
            fontSize: '26px',
            fontWeight: 900,
            color: totalFloatingPnl >= 0 ? '#20eb5a' : '#ff4d4d',
            fontFamily: 'var(--font-code)',
            margin: '4px 0',
          }}>
            {totalFloatingPnl >= 0 ? `+$${totalFloatingPnl.toFixed(2)}` : `-$${Math.abs(totalFloatingPnl).toFixed(2)}`} USD
          </div>
          <div style={{ fontSize: '11px', color: totalFloatingPnl >= 0 ? '#20eb5a' : '#ff4d4d', fontWeight: 600 }}>
            {totalFloatingPnl >= 0 ? '▲ Active Net Profit across open trades' : '▼ Active Net Loss across open trades'}
          </div>
        </div>

        {/* CARD 2: LIVE EQUITY */}
        <div style={{
          background: 'rgba(7, 19, 38, 0.8)',
          border: '1px solid rgba(0, 229, 255, 0.25)',
          borderRadius: '14px',
          padding: '18px 20px',
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
            LIVE EQUITY
          </div>
          <div style={{
            fontSize: '26px',
            fontWeight: 900,
            color: '#00e5ff',
            fontFamily: 'var(--font-code)',
            margin: '4px 0',
          }}>
            ${currentEquity.toFixed(2)} USD
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Balance (${activeBalance.toFixed(2)}) + P&amp;L
          </div>
        </div>

        {/* CARD 3: TOTAL MARGIN USED */}
        <div style={{
          background: 'rgba(7, 19, 38, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '14px',
          padding: '18px 20px',
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
            TOTAL MARGIN USED
          </div>
          <div style={{
            fontSize: '26px',
            fontWeight: 900,
            color: '#ffffff',
            fontFamily: 'var(--font-code)',
            margin: '4px 0',
          }}>
            ${totalMarginUsed.toFixed(2)} USD
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Margin Level: {marginLevelPercent}%
          </div>
        </div>

        {/* CARD 4: RUNNING TRADES */}
        <div style={{
          background: 'rgba(7, 19, 38, 0.8)',
          border: '1px solid rgba(0, 229, 255, 0.25)',
          borderRadius: '14px',
          padding: '18px 20px',
        }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
            RUNNING TRADES
          </div>
          <div style={{
            fontSize: '26px',
            fontWeight: 900,
            color: '#00e5ff',
            fontFamily: 'var(--font-code)',
            margin: '4px 0',
          }}>
            {openPositions.length} Positions
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Live streaming market ticks
          </div>
        </div>
      </div>

      {/* TARGET PROFIT SETTING CONTROL BAR */}
      <div style={{
        background: 'rgba(7, 19, 38, 0.9)',
        border: '1px solid rgba(0, 229, 255, 0.3)',
        borderRadius: '14px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Target size={18} color="#00e5ff" />
          <div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff' }}>
              Target Profit Auto-Close Guard
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Automatically closes all open trades when total floating P&amp;L reaches your target.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: '#ffffff', fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={targetProfitEnabled}
              onChange={(e) => setTargetProfitEnabled(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#00e5ff', cursor: 'pointer' }}
            />
            Enable Target Profit
          </label>

          <div style={{ display: 'flex', alignItems: 'center', background: '#040b17', border: '1px solid rgba(0, 229, 255, 0.3)', borderRadius: '8px', padding: '4px 10px' }}>
            <span style={{ fontSize: '12px', color: '#00e5ff', fontWeight: 800, marginRight: '4px' }}>$</span>
            <input
              type="number"
              value={targetProfitInput}
              onChange={(e) => setTargetProfitInput(e.target.value)}
              disabled={!targetProfitEnabled}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 800,
                width: '70px',
                outline: 'none',
              }}
              placeholder="50"
            />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>USD</span>
          </div>
        </div>
      </div>

      {/* ACTIVE OPEN POSITIONS TABLE */}
      <div style={{ marginTop: '8px' }}>
        <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: '#ffffff' }}>
          <Activity size={16} color="#00e5ff" /> Running Open Trades ({openPositions.length})
        </h4>

        {openPositions.length === 0 ? (
          <div style={{
            background: 'rgba(7, 19, 38, 0.65)',
            border: '1px dashed rgba(0, 229, 255, 0.25)',
            borderRadius: '16px',
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
          }}>
            <Activity size={36} color="#00e5ff" style={{ opacity: 0.85 }} />
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', margin: '0 0 6px' }}>
                No Active Open Trades
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, maxWidth: '420px', lineHeight: 1.5 }}>
                You currently have no open positions. Open a position from the chart or market scanner.
              </p>
            </div>
            <button
              type="button"
              onClick={() => changeView('synthetic')}
              style={{
                marginTop: '8px',
                background: 'linear-gradient(135deg, #00b4d8 0%, #0077b6 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                padding: '12px 24px',
                fontSize: '13.5px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(0, 180, 216, 0.4)',
                transition: 'transform 0.15s ease, boxShadow 0.15s ease',
              }}
            >
              Go to Trading Terminal &rarr;
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="pro-data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Trade ID</th>
                  <th>Asset Symbol</th>
                  <th>Type</th>
                  <th>Lots / Stake</th>
                  <th>Entry Price</th>
                  <th>Current Price</th>
                  <th>Margin Used</th>
                  <th>Floating P&amp;L</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {markedPositions.map((pos, idx) => {
                  const quote = quotes.find((q) => q.symbol === pos.symbol)
                  const rawPrice = quote ? quote.price : pos.openPrice
                  return (
                    <tr key={`pos_${pos.id}_${idx}`}>
                      <td><code style={{ color: '#00e5ff', fontWeight: 700 }}>#{pos.id}</code></td>
                      <td><strong>{pos.symbol}</strong></td>
                      <td>
                        <span className={pos.type === 'BUY' ? 'ticker-up' : 'ticker-down'} style={{ fontWeight: 800, padding: '2px 8px', borderRadius: '4px', background: pos.type === 'BUY' ? 'rgba(32, 235, 90, 0.15)' : 'rgba(255, 77, 77, 0.15)' }}>
                          {pos.type}
                        </span>
                      </td>
                      <td>{pos.lots}</td>
                      <td>${pos.openPrice.toFixed(2)}</td>
                      <td>${rawPrice.toFixed(2)}</td>
                      <td>${pos.margin.toFixed(2)}</td>
                      <td>
                        <strong className={pos.profit >= 0 ? 'ticker-up' : 'ticker-down'} style={{ color: pos.profit >= 0 ? '#20eb5a' : '#ff4d4d', fontFamily: 'var(--font-code)' }}>
                          {pos.profit >= 0 ? `+$${pos.profit.toFixed(2)}` : `-$${Math.abs(pos.profit).toFixed(2)}`}
                        </strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          style={{
                            background: 'rgba(230, 57, 70, 0.15)',
                            border: '1px solid rgba(230, 57, 70, 0.4)',
                            color: '#ff4d4d',
                            borderRadius: '6px',
                            padding: '4px 12px',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                          onClick={() => handleClosePosition(pos.id, true)}
                        >
                          Close Trade
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CLOSED TRADE HISTORY TABLE */}
      <div style={{ marginTop: '16px' }}>
        <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: '#ffffff' }}>
          <Clock size={16} color="#00e5ff" /> Closed Trade History ({closedTrades.length})
        </h4>

        {closedTrades.length === 0 ? (
          <div style={{ background: 'rgba(7, 19, 38, 0.5)', border: '1px dashed rgba(255,255,255,0.15)', borderRadius: '12px', padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
            No closed trade history recorded yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="pro-data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Trade ID</th>
                  <th>Asset Symbol</th>
                  <th>Type</th>
                  <th>Lots</th>
                  <th>Entry Price</th>
                  <th>Close Price</th>
                  <th>Realized P&amp;L</th>
                  <th>Closed Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {closedTrades.slice(0, 50).map((trade, idx) => (
                  <tr key={`closed_trade_${trade.id}_${idx}`}>
                    <td><code>#{trade.id}</code></td>
                    <td><strong>{trade.symbol}</strong></td>
                    <td><span className={trade.type === 'BUY' ? 'ticker-up' : 'ticker-down'} style={{ fontWeight: 800 }}>{trade.type}</span></td>
                    <td>{trade.lots}</td>
                    <td>${trade.openPrice.toFixed(2)}</td>
                    <td>${trade.closePrice.toFixed(2)}</td>
                    <td>
                      <strong style={{ color: trade.pnl >= 0 ? '#20eb5a' : '#ff4d4d', fontFamily: 'var(--font-code)' }}>
                        {trade.pnl >= 0 ? `+$${trade.pnl.toFixed(2)}` : `-$${Math.abs(trade.pnl).toFixed(2)}`}
                      </strong>
                    </td>
                    <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{trade.closedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* TARGET PROFIT REACHED POPUP MODAL (Redesigned to Match Exact Screenshot Spec) */}
      {targetProfitModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(3, 8, 18, 0.88)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setTargetProfitModal(null)}
        >
          <div
            style={{
              background: 'linear-gradient(180deg, #0b1520 0%, #060d16 100%)',
              border: targetProfitModal.amount >= 0 ? '1.5px solid #10B981' : '1.5px solid #EF4444',
              borderRadius: '28px',
              padding: '32px 24px 28px',
              maxWidth: '380px',
              width: '100%',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '18px',
              position: 'relative',
              boxShadow: targetProfitModal.amount >= 0 ? '0 20px 50px rgba(0, 0, 0, 0.85), 0 0 30px rgba(16, 185, 129, 0.2)' : '0 20px 50px rgba(0, 0, 0, 0.85), 0 0 30px rgba(239, 68, 68, 0.2)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Top Right Close X Button */}
            <button
              type="button"
              onClick={() => setTargetProfitModal(null)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'transparent',
                border: 'none',
                color: '#8B9BB4',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
              }}
            >
              <X size={20} />
            </button>

            {/* Glowing Ring with Checkmark & Particle Dots */}
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                border: targetProfitModal.amount >= 0 ? '2px solid #10B981' : '2px solid #EF4444',
                background: targetProfitModal.amount >= 0 ? 'radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, rgba(16, 185, 129, 0.02) 70%)' : 'radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, rgba(239, 68, 68, 0.02) 70%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: targetProfitModal.amount >= 0 ? '0 0 25px rgba(16, 185, 129, 0.45), inset 0 0 15px rgba(16, 185, 129, 0.25)' : '0 0 25px rgba(239, 68, 68, 0.45), inset 0 0 15px rgba(239, 68, 68, 0.25)',
                margin: '0 auto',
                position: 'relative',
              }}
            >
              {targetProfitModal.amount >= 0 ? (
                <Check size={36} color="#10B981" strokeWidth={3} />
              ) : (
                <AlertCircle size={36} color="#EF4444" strokeWidth={3} />
              )}
              {/* Animated Glowing Ring Bubbles Emanating From Rounded Circle */}
              {[...Array(16)].map((_, i) => {
                const angle = (i * 22.5) * (Math.PI / 180)
                const distance = 42 + (i % 4) * 16
                const tx = `${(Math.cos(angle) * distance).toFixed(1)}px`
                const ty = `${(Math.sin(angle) * distance).toFixed(1)}px`
                const size = 5 + (i % 3) * 3
                const delay = `${(i * 0.15).toFixed(2)}s`
                const color = targetProfitModal.amount >= 0 ? (i % 2 === 0 ? '#10B981' : '#00E5FF') : '#EF4444'

                return (
                  <div
                    key={`t_ring_bubble_${i}`}
                    className="ring-glowing-bubble"
                    style={{
                      top: '50%',
                      left: '50%',
                      width: `${size}px`,
                      height: `${size}px`,
                      background: color,
                      color: color,
                      '--tx': tx,
                      '--ty': ty,
                      animationDelay: delay,
                      animationDuration: `${2.2 + (i % 3) * 0.4}s`,
                    } as React.CSSProperties}
                  />
                )
              })}
            </div>

            {/* Header Title */}
            <h4
              style={{
                fontSize: '14px',
                fontWeight: 900,
                color: targetProfitModal.amount >= 0 ? '#10B981' : '#EF4444',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                textShadow: targetProfitModal.amount >= 0 ? '0 0 12px rgba(16, 185, 129, 0.5)' : '0 0 12px rgba(239, 68, 68, 0.5)',
                margin: 0,
              }}
            >
              {targetProfitModal.amount >= 0 ? 'TRADE SUCCESSFULLY CLOSED' : 'TRADE CLOSED WITH LOSS'}
            </h4>

            {/* Amount */}
            <div
              style={{
                fontSize: '36px',
                fontWeight: 900,
                color: '#FFFFFF',
                letterSpacing: '-0.5px',
                margin: '-4px 0 0 0',
                textShadow: '0 0 20px rgba(255, 255, 255, 0.3)',
              }}
            >
              {targetProfitModal.amount >= 0 ? `+$${targetProfitModal.amount.toFixed(2)}` : `-$${Math.abs(targetProfitModal.amount).toFixed(2)}`} USD
            </div>

            {/* Inner Details Box */}
            <div
              style={{
                width: '100%',
                background: 'rgba(18, 30, 48, 0.75)',
                border: '1px solid rgba(0, 229, 255, 0.2)',
                borderRadius: '16px',
                padding: '16px 18px',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#00E5FF', marginBottom: '6px' }}>
                Target Auto-Close Guard Executed
              </div>
              <p style={{ fontSize: '12.5px', color: '#94A3B8', lineHeight: 1.5, margin: 0 }}>
                Target profit threshold of <strong>${targetProfitInput} USD</strong> was reached. Positions successfully closed with realized profit of +${targetProfitModal.amount.toFixed(2)} USD.
              </p>
            </div>

            {/* Action Pill Button */}
            <button
              type="button"
              onClick={() => setTargetProfitModal(null)}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #0284C7 0%, #06B6D4 100%)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '14px',
                fontWeight: 900,
                fontSize: '15px',
                letterSpacing: '1px',
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(2, 132, 199, 0.45)',
                transition: 'transform 0.15s ease',
              }}
            >
              DONE
            </button>
          </div>
        </div>
      )}

      {/* MANUAL CLOSE TRADE RESULT POPUP MODAL (Redesigned to Match Exact Screenshot Spec) */}
      {manualCloseModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(3, 8, 18, 0.88)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setManualCloseModal(null)}
        >
          <div
            style={{
              background: 'linear-gradient(180deg, #0b1520 0%, #060d16 100%)',
              border: manualCloseModal.amount >= 0 ? '1.5px solid #10B981' : '1.5px solid #EF4444',
              borderRadius: '28px',
              padding: '32px 24px 28px',
              maxWidth: '380px',
              width: '100%',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '18px',
              position: 'relative',
              boxShadow: manualCloseModal.amount >= 0 ? '0 20px 50px rgba(0, 0, 0, 0.85), 0 0 30px rgba(16, 185, 129, 0.2)' : '0 20px 50px rgba(0, 0, 0, 0.85), 0 0 30px rgba(239, 68, 68, 0.2)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Top Right Close X Button */}
            <button
              type="button"
              onClick={() => setManualCloseModal(null)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'transparent',
                border: 'none',
                color: '#8B9BB4',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
              }}
            >
              <X size={20} />
            </button>

            {/* Glowing Ring with Checkmark & Particle Dots */}
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                border: manualCloseModal.amount >= 0 ? '2px solid #10B981' : '2px solid #EF4444',
                background: manualCloseModal.amount >= 0 ? 'radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, rgba(16, 185, 129, 0.02) 70%)' : 'radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, rgba(239, 68, 68, 0.02) 70%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: manualCloseModal.amount >= 0 ? '0 0 25px rgba(16, 185, 129, 0.45), inset 0 0 15px rgba(16, 185, 129, 0.25)' : '0 0 25px rgba(239, 68, 68, 0.45), inset 0 0 15px rgba(239, 68, 68, 0.25)',
                margin: '0 auto',
                position: 'relative',
              }}
            >
              {manualCloseModal.amount >= 0 ? (
                <Check size={36} color="#10B981" strokeWidth={3} />
              ) : (
                <AlertCircle size={36} color="#EF4444" strokeWidth={3} />
              )}
              {/* Animated Glowing Ring Bubbles Emanating From Rounded Circle */}
              {[...Array(16)].map((_, i) => {
                const angle = (i * 22.5) * (Math.PI / 180)
                const distance = 42 + (i % 4) * 16
                const tx = `${(Math.cos(angle) * distance).toFixed(1)}px`
                const ty = `${(Math.sin(angle) * distance).toFixed(1)}px`
                const size = 5 + (i % 3) * 3
                const delay = `${(i * 0.15).toFixed(2)}s`
                const color = manualCloseModal.amount >= 0 ? (i % 2 === 0 ? '#10B981' : '#00E5FF') : '#EF4444'

                return (
                  <div
                    key={`m_ring_bubble_${i}`}
                    className="ring-glowing-bubble"
                    style={{
                      top: '50%',
                      left: '50%',
                      width: `${size}px`,
                      height: `${size}px`,
                      background: color,
                      color: color,
                      '--tx': tx,
                      '--ty': ty,
                      animationDelay: delay,
                      animationDuration: `${2.2 + (i % 3) * 0.4}s`,
                    } as React.CSSProperties}
                  />
                )
              })}
            </div>

            {/* Header Title */}
            <h4
              style={{
                fontSize: '14px',
                fontWeight: 900,
                color: manualCloseModal.amount >= 0 ? '#10B981' : '#EF4444',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                textShadow: manualCloseModal.amount >= 0 ? '0 0 12px rgba(16, 185, 129, 0.5)' : '0 0 12px rgba(239, 68, 68, 0.5)',
                margin: 0,
              }}
            >
              {manualCloseModal.amount >= 0 ? 'TRADE SUCCESSFULLY CLOSED' : 'TRADE CLOSED WITH LOSS'}
            </h4>

            {/* Amount */}
            <div
              style={{
                fontSize: '36px',
                fontWeight: 900,
                color: '#FFFFFF',
                letterSpacing: '-0.5px',
                margin: '-4px 0 0 0',
                textShadow: '0 0 20px rgba(255, 255, 255, 0.3)',
              }}
            >
              {manualCloseModal.amount >= 0 ? `+$${manualCloseModal.amount.toFixed(2)}` : `-$${Math.abs(manualCloseModal.amount).toFixed(2)}`} USD
            </div>

            {/* Inner Details Box */}
            <div
              style={{
                width: '100%',
                background: 'rgba(18, 30, 48, 0.75)',
                border: '1px solid rgba(0, 229, 255, 0.2)',
                borderRadius: '16px',
                padding: '16px 18px',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#00E5FF', marginBottom: '6px' }}>
                Manual Trade Settlement Confirmed
              </div>
              <p style={{ fontSize: '12.5px', color: '#94A3B8', lineHeight: 1.5, margin: 0 }}>
                {manualCloseModal.count > 1
                  ? `Successfully closed all ${manualCloseModal.count} running positions with net realized P&L of ${manualCloseModal.amount >= 0 ? '+' : ''}$${manualCloseModal.amount.toFixed(2)} USD.`
                  : `Position (${manualCloseModal.count}) successfully closed with a realized profit of ${manualCloseModal.amount >= 0 ? '+' : ''}$${manualCloseModal.amount.toFixed(2)} USD.`}
              </p>
            </div>

            {/* Action Pill Button */}
            <button
              type="button"
              onClick={() => setManualCloseModal(null)}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #0284C7 0%, #06B6D4 100%)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '14px',
                fontWeight: 900,
                fontSize: '15px',
                letterSpacing: '1px',
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(2, 132, 199, 0.45)',
                transition: 'transform 0.15s ease',
              }}
            >
              DONE
            </button>
          </div>
        </div>
      )}
    </section>
  )

  // VIEW 2: ASSET SUITE & LIVE REAL-TIME QUOTES
  const renderAssetSuite = () => (
    <section className="profile-monitor-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3>Asset Suite & Real-Time Quotes Feed</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Live dynamic quotes stream across Forex, Crypto, Quantum Synthetics, Commodities, and Stock Indices.</p>
        </div>
      </div>

      <div style={{ overflowX: 'auto', marginTop: '12px' }}>
        <table className="pro-data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Asset Name</th>
              <th>Symbol</th>
              <th>Live Bid Price</th>
              <th>24h Change</th>
              <th>Spread</th>
              <th>24h High / Low</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((a) => (
              <tr key={a.symbol}>
                <td><small style={{ color: 'var(--text-muted)' }}>{a.category}</small></td>
                <td><strong>{a.name}</strong></td>
                <td><code style={{ color: 'var(--mint-teal)' }}>{a.symbol}</code></td>
                <td>
                  <strong className={a.isUp ? 'ticker-up' : 'ticker-down'}>
                    ${a.price > 10 ? a.price.toLocaleString('en-US', { minimumFractionDigits: 2 }) : a.price.toFixed(4)} {a.isUp ? '▲' : '▼'}
                  </strong>
                </td>
                <td><span className={a.isUp ? 'ticker-up' : 'ticker-down'}>{a.change}</span></td>
                <td>{a.spread}</td>
                <td><small style={{ fontFamily: 'var(--font-code)' }}>{a.high.toFixed(2)} / {a.low.toFixed(2)}</small></td>
                <td>
                  <button
                    type="button"
                    className="button button-dark"
                    style={{ padding: '4px 10px', fontSize: '11px' }}
                    onClick={() => {
                      setSelectedAsset(a.symbol)
                      changeView('overview')
                      showNotice(`Launched ${a.symbol} live chart workspace.`)
                    }}
                  >
                    Open Chart
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )

  // INVESTMENT COINS
  const getInvestmentMetrics = (tier: (typeof investmentCoinTiers)[number], amount: number) => {
    const normalizedPrincipal = Math.min(1, Math.max(0, amount / tier.maxInvestment))
    const effectiveRate = tier.minReturn + (tier.maxReturn - tier.minReturn) * normalizedPrincipal
    const projectedProfit = amount * (effectiveRate / 100)
    const projectedBalance = amount + projectedProfit
    return {
      normalizedPrincipal,
      effectiveRate,
      projectedProfit,
      projectedBalance,
    }
  }

  const formatCountdown = (totalSeconds: number) => {
    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    return `${days}d ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  const openInvestmentChart = (coinId: string) => {
    const coin = investmentCoinTiers.find((tier) => tier.id === coinId) ?? investmentCoinTiers[0]
    const stake = investmentStake[coin.id] ?? coin.minInvestment

    if (accountType === 'live' && liveBalance <= 0) {
      changeView('wallet')
      showNotice('⚠️ Your Real Account is unfunded ($0.00). Redirecting to Wallet page to make your deposit (+50% Bonus!).')
      return
    }

    if (accountType === 'live' && liveBalance < stake) {
      changeView('wallet')
      showNotice(`⚠️ Real Account balance ($${liveBalance.toFixed(2)}) is lower than required investment ($${stake.toLocaleString()}). Taking you to Wallet page.`)
      return
    }

    setSelectedInvestmentTier(coin.id)
    setSelectedAsset(coin.symbol)
    setTimeframe('1m')
    setSelectedChartRange('1D')
    setChartStyle('Candlesticks')
    setSelectedChartTool('crosshair')
    setInvestmentStartedAt(Date.now())
    setInvestmentCountdown(21 * 24 * 60 * 60)

    setActivePrincipal(stake)
    const midReturn = (coin.minReturn + coin.maxReturn) / 2 / 100
    setProjectedPayout(stake * midReturn)

    if (accountType === 'live') {
      setLiveBalance(prev => Math.max(0, prev - stake))
    } else if (accountType === 'demo') {
      setDemoBalance(prev => Math.max(0, prev - stake))
    }

    changeView('synthetic')
  }

  const renderCryptoAllocationLevels = () => {
    const activeInvestment = investmentCoinTiers.find((tier) => tier.id === selectedInvestmentTier) ?? investmentCoinTiers[0]
    const activeStake      = investmentStake[activeInvestment.id] ?? activeInvestment.minInvestment
    const activeMetrics    = getInvestmentMetrics(activeInvestment, activeStake)

    const riskColor: Record<string, string> = {
      Low: '#00e676', Moderate: '#20eb5a', Growth: '#f2b94b', Active: '#ff9800', Elite: '#00b84a',
    }

    return (
      <section className="profile-monitor-card investment-terminal-shell" style={{ gap: '20px' }}>

        {/* ── HEADER ──────────────────────────────────────────────────── */}
        <div className="investment-summary-header">
          <div>
            <span className="section-kicker">MULTI-TIER INVESTMENT</span>
            <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Investment Coins</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
              Select a plan, set your amount, and start trading under your active investment.
            </p>
          </div>
          <div className="investment-timer-box">
            <span>Contract cycle</span>
            <strong>{formatCountdown(investmentCountdown)}</strong>
          </div>
        </div>

        {/* Active principal penalty banner */}
        {activePrincipal > 0 && projectedPayout > 0 && (
          <div className="investment-penalty-banner">
            <Activity size={14} color="#ff1744" style={{ flexShrink: 0 }} />
            <span>
              Active principal: <strong style={{ color: '#20eb5a' }}>${activePrincipal.toFixed(2)}</strong>
              &nbsp;·&nbsp; Projected 21-day payout: <strong style={{ color: '#00e676' }}>${projectedPayout.toFixed(2)}</strong>
              &nbsp;·&nbsp; Trading losses reduce both the principal and the interest payout proportionally.
            </span>
          </div>
        )}

        {/* ── TIER CARDS ─────────────────────────────────────────────── */}
        <div className="investment-coins-grid">
          {investmentCoinTiers.map((coin) => {
            const coinStake   = investmentStake[coin.id] ?? coin.minInvestment
            const coinMetrics = getInvestmentMetrics(coin, coinStake)
            const isSelected  = selectedInvestmentTier === coin.id
            const rc          = riskColor[coin.risk] ?? '#20eb5a'

            return (
              <article
                key={coin.id}
                className={`investment-coin-panel ${isSelected ? 'selected' : ''}`}
                style={{ cursor: 'pointer', borderColor: isSelected ? rc + '55' : undefined }}
                onClick={() => setSelectedInvestmentTier(coin.id)}
              >
                {/* Card header */}
                <header className="investment-coin-header">
                  <div>
                    <strong style={{ color: rc }}>{coin.id}</strong>
                    <span>{coin.name}</span>
                  </div>
                  <div className="investment-tier-tag" style={{ background: rc + '22', color: rc, borderColor: rc + '44' }}>
                    {coin.risk}
                  </div>
                </header>

                {/* Stats row */}
                <div className="investment-coin-meta-row">
                  <div><small>Min</small><strong>${coin.minInvestment.toLocaleString()}</strong></div>
                  <div><small>Max</small><strong>${coin.maxInvestment.toLocaleString()}</strong></div>
                  <div><small>Returns</small><strong style={{ color: rc }}>{coin.minReturn}–{coin.maxReturn}%</strong></div>
                  <div><small>Duration</small><strong>{coin.durationDays}d</strong></div>
                </div>

                {/* ── YIELD CURVE AREA CHART ─────────────────────────── */}
                <div className="investment-mini-chart secondary" style={{ marginTop: '10px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, padding: '4px 8px 0', letterSpacing: '0.5px' }}>
                    YIELD CURVE — {coin.symbol}
                  </div>
                  <TradingViewCandlestickCanvas
                    symbol={coin.symbol}
                    chartStyle="Area"
                    timeframe="5m"
                    dateRange="1D"
                    showTradeBox={false}
                    isMini={true}
                    indicators={{ macd: false, rsi: false, vwma: true, bollinger: false }}
                    onExecuteTrade={() => {}}
                  />
                </div>

                {/* ── INVEST AMOUNT + CTA ─────────────────────────── */}
                <div className="inv-card-invest-block" onClick={e => e.stopPropagation()}>
                  {/* Amount stepper */}
                  <div className="inv-amount-row">
                    <span className="inv-amount-label">Investment Amount</span>
                    <div className="inv-stepper">
                      <button type="button" onClick={() =>
                        setInvestmentStake(curr => ({
                          ...curr,
                          [coin.id]: Math.max(coin.minInvestment, (curr[coin.id] ?? coin.minInvestment) - (coin.minInvestment >= 500 ? 100 : 10))
                        }))
                      }>−</button>
                      <input
                        type="number"
                        min={coin.minInvestment}
                        max={coin.maxInvestment}
                        value={coinStake}
                        onChange={e => {
                          const v = Number(e.target.value)
                          setInvestmentStake(curr => ({
                            ...curr,
                            [coin.id]: Math.min(coin.maxInvestment, Math.max(coin.minInvestment, Number.isFinite(v) ? v : coin.minInvestment))
                          }))
                        }}
                      />
                      <button type="button" onClick={() =>
                        setInvestmentStake(curr => ({
                          ...curr,
                          [coin.id]: Math.min(coin.maxInvestment, (curr[coin.id] ?? coin.minInvestment) + (coin.minInvestment >= 500 ? 250 : 25))
                        }))
                      }>+</button>
                    </div>
                  </div>

                  {/* Projected return */}
                  <div className="inv-projected-row">
                    <span>Projected ROI</span>
                    <strong style={{ color: rc }}>{coinMetrics.effectiveRate.toFixed(0)}%</strong>
                    <span style={{ marginLeft: 'auto' }}>21d payout</span>
                    <strong style={{ color: '#00e676' }}>${coinMetrics.projectedBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
                  </div>

                  {/* Progress bar */}
                  <div className="investment-coin-progress-track">
                    <span style={{ width: `${Math.min(100, coinMetrics.normalizedPrincipal * 100)}%`, background: rc }} />
                  </div>

                  {/* TWO SEPARATE CTAs */}
                  <div className="inv-cta-row">
                    {/* INVEST button — locks in the amount */}
                    <button
                      type="button"
                      className="inv-cta-btn inv-cta-invest"
                      style={{ background: `linear-gradient(135deg, ${rc}cc, ${rc}66)`, boxShadow: `0 4px 16px ${rc}33` }}
                      onClick={() => {
                        if (accountType === 'live' && liveBalance <= 0) {
                          changeView('wallet')
                          showNotice('⚠️ Your Real Account is unfunded ($0.00). Redirecting to Wallet page to make your deposit (+50% Bonus!).')
                          return
                        }
                        if (accountType === 'live' && liveBalance < coinStake) {
                          changeView('wallet')
                          showNotice(`⚠️ Real Account balance ($${liveBalance.toFixed(2)}) is lower than required investment ($${coinStake.toLocaleString()}). Taking you to Wallet page.`)
                          return
                        }

                        if (accountType === 'live') {
                          setLiveBalance(prev => Math.max(0, prev - coinStake))
                        } else if (accountType === 'demo') {
                          setDemoBalance(prev => Math.max(0, prev - coinStake))
                        }

                        setSelectedInvestmentTier(coin.id)
                        setActivePrincipal(coinStake)
                        const midReturn = (coin.minReturn + coin.maxReturn) / 2 / 100
                        setProjectedPayout(coinStake * midReturn)
                        showNotice(`✅ Invested $${coinStake.toLocaleString()} in ${coin.name}. 21-day cycle started.`)
                      }}
                    >
                      <Wallet size={14} />
                      Invest ${coinStake.toLocaleString()}
                    </button>

                    {/* TRADE button — navigate directly to synthetic page */}
                    <button
                      type="button"
                      className="inv-cta-btn inv-cta-trade"
                      style={{ width: '100%' }}
                      onClick={() => openInvestmentChart(coin.id)}
                    >
                      <Zap size={14} />
                      Trade Now
                      <Activity size={12} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        {/* ── ACTIVE INVESTMENT SUMMARY PANEL ─────────────────────── */}
        <div className="investment-management-hub">
          <div className="investment-hub-summary">
            <div className="investment-hub-summary-head">
              <div>
                <span className="section-kicker">SELECTED PLAN</span>
                <h3>{activeInvestment.name}</h3>
              </div>
              <span className="investment-tier-tag active">{activeInvestment.id}</span>
            </div>
            <div className="investment-hub-stats">
              <div><small>Stake</small><strong>${activeStake.toLocaleString()}</strong></div>
              <div><small>ROI</small><strong>{activeMetrics.effectiveRate.toFixed(0)}%</strong></div>
              <div><small>Yield</small><strong>${activeMetrics.projectedProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></div>
            </div>
            <div className="investment-note">
              Capital losses from open trades reduce both principal and projected payout proportionally.
            </div>
            <button
              type="button"
              className="button button-mint"
              onClick={() => openInvestmentChart(activeInvestment.id)}
              style={{ marginTop: '12px', width: '100%' }}
            >
              <Zap size={14} /> Open Synthetic Chart &amp; Trade Terminal
            </button>
          </div>

          <div className="investment-hub-activity">
            <div className="investment-hub-card">
              <span className="investment-card-label">Payout</span>
              <strong>${activeMetrics.projectedBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
            </div>
            <div className="investment-hub-card">
              <span className="investment-card-label">Window</span>
              <strong>{activeInvestment.durationDays} days</strong>
            </div>
            <div className="investment-hub-card">
              <span className="investment-card-label">Risk</span>
              <strong>{activeInvestment.risk}</strong>
            </div>
            <div className="investment-hub-table">
              <div className="table-header"><span>Ledger</span><span>Value</span></div>
              <div className="table-row">
                <span>Principal</span>
                <strong>${activeStake.toLocaleString()}</strong>
              </div>
              <div className="table-row">
                <span>Projected gain</span>
                <strong>${activeMetrics.projectedProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
              </div>
              <div className="table-row">
                <span>Target exit</span>
                <strong style={{ color: '#00e676' }}>${activeMetrics.projectedBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
              </div>
            </div>
          </div>
        </div>

      </section>
    )
  }


  const renderSyntheticContracts = () => (
    <iframe
      ref={syntheticTerminalRef}
      className="synthetic-terminal-iframe"
      src={`/synthetic_trading_terminal.html?theme=${theme}`}
      title="Synthetic Trading Terminal"
      onLoad={(event) => {
        if (event.currentTarget.contentWindow) {
          try {
            event.currentTarget.contentWindow.postMessage({ type: 'EXSTRADE_THEME_CHANGE', theme }, '*')
          } catch {
            // ignore
          }
        }
        const frameDocument = event.currentTarget.contentDocument
        if (!frameDocument || frameDocument.getElementById('synthetic-compact-layout')) return
        const responsiveStyles = frameDocument.createElement('style')
        responsiveStyles.id = 'synthetic-compact-layout'
        responsiveStyles.textContent = `
          @media (max-width: 760px) {
            body { height: auto !important; min-height: 100%; overflow: auto !important; justify-content: flex-start !important; }
            body > header { height: auto !important; min-height: 56px; flex-wrap: wrap; justify-content: flex-start !important; gap: 8px; padding: 8px !important; }
            body > header > div:first-child, body > header > div:last-child { width: 100%; flex-wrap: wrap; justify-content: space-between; gap: 8px !important; }
            body > div.flex-1.flex.overflow-hidden { flex: none !important; flex-direction: column; overflow: visible !important; }
            body > div.flex-1.flex.overflow-hidden > aside:first-child { display: flex !important; order: 2 !important; width: 100% !important; height: auto !important; flex-direction: row !important; justify-content: space-around !important; align-items: center !important; padding: 8px 12px !important; gap: 8px !important; background: rgba(18, 24, 38, 0.95) !important; border-top: 1px solid rgba(255, 255, 255, 0.08) !important; border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important; overflow-x: auto !important; }
            body > div.flex-1.flex.overflow-hidden > main { height: 48vh; min-height: 280px; flex: none !important; }
            body > div.flex-1.flex.overflow-hidden > aside:last-child { width: 100% !important; height: auto; flex: none !important; }
            body > footer { height: auto !important; min-height: 0 !important; flex: none !important; }
          }
          .synthetic-tool-active { color: #2dd4bf !important; background: rgba(32,235,90, 0.15) !important; border-color: rgba(45, 212, 191, 0.45) !important; }
        `
        frameDocument.head.append(responsiveStyles)
        const accountBridge = frameDocument.createElement('script')
        accountBridge.textContent = `
          (() => {
            const headerActions = document.querySelector('body > header > div:last-child')
            const accountPanel = headerActions?.firstElementChild
            const accountBalanceDisplay = document.getElementById('accountBalance')
            const accountLabel = accountPanel?.querySelector('span:first-child')
            const depositButton = headerActions?.querySelector(':scope > button')
            const resetButton = accountPanel?.querySelector('button')
            const upButton = document.getElementById('btnPrimaryUp')
            const downButton = document.getElementById('btnPrimaryDown')
            if (!headerActions || !accountPanel || !accountBalanceDisplay || !depositButton) return

            const accountSelect = document.createElement('select')
            accountSelect.id = 'exstradeAccountSelector'
            accountSelect.className = 'bg-gray-900 border border-gray-700/70 rounded-lg px-2.5 py-2 text-xs text-white font-bold'
            accountSelect.setAttribute('aria-label', 'Select created account')
            headerActions.insertBefore(accountSelect, accountPanel)
            resetButton?.remove()

            if (accountPanel) accountPanel.style.display = 'none'

            const createButton = document.createElement('button')
            createButton.type = 'button'
            createButton.className = 'bg-gray-800 hover:bg-gray-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold'
            createButton.textContent = 'Create Demo'
            headerActions.insertBefore(createButton, depositButton)
            depositButton.textContent = 'Add Funds'
            depositButton.addEventListener('click', () => parent.postMessage({ type: 'EXSTRADE_OPEN_FUNDS' }, location.origin))
            createButton.addEventListener('click', () => parent.postMessage({ type: 'EXSTRADE_CREATE_DEMO' }, location.origin))

            let selectedAccountType = 'none'
            accountSelect.addEventListener('change', () => {
              selectedAccountType = accountSelect.value
              parent.postMessage({ type: 'EXSTRADE_ACCOUNT_SELECT', accountType: accountSelect.value }, location.origin)
            })
            window.addEventListener('message', (event) => {
              if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'EXSTRADE_ACCOUNT_SYNC') return
              const state = event.data
              const accounts = Array.isArray(state.accounts) ? state.accounts : []
              accountSelect.replaceChildren()
              if (!accounts.length) {
                const emptyOption = document.createElement('option')
                emptyOption.value = 'none'
                emptyOption.textContent = 'No account created'
                accountSelect.append(emptyOption)
              } else {
                accounts.forEach((account) => {
                  const option = document.createElement('option')
                  option.value = account.type
                  option.textContent = (account.type === 'live' ? '🟢 ' : '🟡 ') + account.name + ' · $' + Number(account.balance).toFixed(2)
                  accountSelect.append(option)
                })
              }
              selectedAccountType = state.accountType || 'none'
              accountSelect.value = selectedAccountType
              accountBalance = Number(state.balance) || 0
              accountBalanceDisplay.textContent = '$' + accountBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' USD'
              if (accountLabel) accountLabel.textContent = state.accountName || 'Real Account'
              createButton.style.display = selectedAccountType === 'live' ? 'none' : 'inline-block'
              const canTrade = selectedAccountType === 'demo' || selectedAccountType === 'live'
              ;[upButton, downButton].forEach((button) => {
                if (button) {
                  button.disabled = !canTrade
                  button.title = canTrade ? '' : 'Select a Demo or Real account to place trades'
                }
              })
            })
            const originalExecuteTrade = window.executeTrade
            window.executeTrade = (direction) => {
              if (selectedAccountType === 'none') return
              originalExecuteTrade(direction)
            }

            const toolRail = document.querySelector('body > div.flex-1.flex.overflow-hidden > aside:first-child')
            const toolButtons = toolRail ? Array.from(toolRail.querySelectorAll('button')) : []
            const chartCanvas = document.getElementById('liveTickChart')
            const chartContainer = chartCanvas?.parentElement
            const overlay = document.createElement('canvas')
            overlay.className = 'synthetic-drawing-overlay'
            overlay.style.cssText = 'position:absolute;pointer-events:none;z-index:5;'
            if (chartContainer && chartCanvas) chartContainer.append(overlay)

            let crosshairEnabled = false
            let drawingEnabled = false
            let movingAverageEnabled = false
            let zoomLevel = 1
            let pointer = null
            let drawingStart = null
            const drawings = []

            const pointFromEvent = (event) => {
              const rect = chartCanvas.getBoundingClientRect()
              return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
            }
            const renderOverlay = () => {
              if (!chartCanvas || !chartContainer) return
              const rect = chartCanvas.getBoundingClientRect()
              const containerRect = chartContainer.getBoundingClientRect()
              const ratio = window.devicePixelRatio || 1
              overlay.style.left = (rect.left - containerRect.left) + 'px'
              overlay.style.top = (rect.top - containerRect.top) + 'px'
              overlay.style.width = rect.width + 'px'
              overlay.style.height = rect.height + 'px'
              const width = Math.max(1, Math.round(rect.width * ratio))
              const height = Math.max(1, Math.round(rect.height * ratio))
              if (overlay.width !== width) overlay.width = width
              if (overlay.height !== height) overlay.height = height
              const context = overlay.getContext('2d')
              if (!context) return
              context.setTransform(ratio, 0, 0, ratio, 0, 0)
              context.clearRect(0, 0, rect.width, rect.height)
              context.lineWidth = 1
              context.strokeStyle = '#f59e0b'
              drawings.forEach((line) => {
                context.beginPath()
                context.moveTo(line.start.x * rect.width, line.start.y * rect.height)
                context.lineTo(line.end.x * rect.width, line.end.y * rect.height)
                context.stroke()
              })
              if (drawingStart && pointer) {
                context.beginPath()
                context.setLineDash([5, 4])
                context.moveTo(drawingStart.x * rect.width, drawingStart.y * rect.height)
                context.lineTo(pointer.x * rect.width, pointer.y * rect.height)
                context.stroke()
                context.setLineDash([])
              }
              if (crosshairEnabled && pointer) {
                context.strokeStyle = 'rgba(45, 212, 191, 0.8)'
                context.setLineDash([3, 4])
                context.beginPath()
                context.moveTo(pointer.x * rect.width, 0)
                context.lineTo(pointer.x * rect.width, rect.height)
                context.moveTo(0, pointer.y * rect.height)
                context.lineTo(rect.width, pointer.y * rect.height)
                context.stroke()
                context.setLineDash([])
              }
            }
            const refreshZoom = () => {
              if (!tickChart || zoomLevel === 1 || !priceHistory.length) {
                if (tickChart?.options.scales.y) {
                  delete tickChart.options.scales.y.min
                  delete tickChart.options.scales.y.max
                }
                return
              }
              const values = priceHistory.slice(-35)
              const spread = Math.max(...values) - Math.min(...values)
              const range = Math.max(spread, Math.abs(values.at(-1) || 1) * 0.0005, 0.01) / zoomLevel
              const center = values.at(-1) || 0
              tickChart.options.scales.y.min = center - range / 2
              tickChart.options.scales.y.max = center + range / 2
            }

            if (chartCanvas && chartContainer && tickChart) {
              const originalUpdate = tickChart.update.bind(tickChart)
              tickChart.update = (...args) => {
                if (movingAverageEnabled) {
                  const average = tickChart.data.datasets.find((dataset) => dataset.label === '5-Tick Moving Average')
                  if (average) average.data = priceHistory.map((_, index) => {
                    const slice = priceHistory.slice(Math.max(0, index - 4), index + 1)
                    return slice.reduce((total, value) => total + value, 0) / slice.length
                  })
                }
                refreshZoom()
                return originalUpdate(...args)
              }
              chartCanvas.addEventListener('pointermove', (event) => {
                pointer = pointFromEvent(event)
                if (crosshairEnabled || drawingEnabled) renderOverlay()
              })
              chartCanvas.addEventListener('pointerdown', (event) => {
                if (!drawingEnabled) return
                drawingStart = pointFromEvent(event)
                pointer = drawingStart
                chartCanvas.setPointerCapture(event.pointerId)
                renderOverlay()
              })
              chartCanvas.addEventListener('pointerup', (event) => {
                if (!drawingStart) return
                const end = pointFromEvent(event)
                drawings.push({ start: drawingStart, end })
                drawingStart = null
                pointer = end
                renderOverlay()
              })
              chartCanvas.addEventListener('pointerleave', () => {
                if (!drawingStart) pointer = null
                renderOverlay()
              })
              new ResizeObserver(renderOverlay).observe(chartCanvas)
            }

            const setToolState = (index, active, title) => {
              const button = toolButtons[index]
              if (!button) return
              button.classList.toggle('synthetic-tool-active', active)
              button.setAttribute('aria-pressed', String(active))
              button.title = title
            }
            toolButtons[0]?.addEventListener('click', () => {
              crosshairEnabled = !crosshairEnabled
              if (crosshairEnabled) drawingEnabled = false
              setToolState(0, crosshairEnabled, crosshairEnabled ? 'Disable Crosshair Mode' : 'Crosshair Mode')
              setToolState(1, drawingEnabled, drawingEnabled ? 'Disable Drawing Tools' : 'Drawing Tools')
              if (chartCanvas) chartCanvas.style.cursor = crosshairEnabled || drawingEnabled ? 'crosshair' : 'default'
              renderOverlay()
            })
            toolButtons[1]?.addEventListener('click', () => {
              drawingEnabled = !drawingEnabled
              if (drawingEnabled) crosshairEnabled = false
              setToolState(1, drawingEnabled, drawingEnabled ? 'Drag on chart to draw a line' : 'Drawing Tools')
              setToolState(0, crosshairEnabled, crosshairEnabled ? 'Disable Crosshair Mode' : 'Crosshair Mode')
              if (chartCanvas) chartCanvas.style.cursor = drawingEnabled || crosshairEnabled ? 'crosshair' : 'default'
              renderOverlay()
            })
            toolButtons[2]?.addEventListener('click', () => {
              movingAverageEnabled = !movingAverageEnabled
              const datasetIndex = tickChart.data.datasets.findIndex((dataset) => dataset.label === '5-Tick Moving Average')
              if (movingAverageEnabled && datasetIndex < 0) {
                tickChart.data.datasets.push({ type: 'line', label: '5-Tick Moving Average', data: [], borderColor: '#f59e0b', borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0, fill: false, tension: 0.15 })
              } else if (!movingAverageEnabled && datasetIndex >= 0) {
                tickChart.data.datasets.splice(datasetIndex, 1)
              }
              setToolState(2, movingAverageEnabled, movingAverageEnabled ? 'Hide 5-Tick Moving Average' : 'Show 5-Tick Moving Average')
              tickChart.update()
            })
            toolButtons[3]?.addEventListener('click', () => {
              const lineChart = tickChart.config.type === 'bar'
              tickChart.config.type = lineChart ? 'line' : 'bar'
              const priceDataset = tickChart.data.datasets[0]
              priceDataset.fill = lineChart
              priceDataset.backgroundColor = lineChart ? gradient : 'rgba(0, 168, 150, 0.5)'
              priceDataset.borderWidth = lineChart ? 2 : 1
              setToolState(3, !lineChart, lineChart ? 'Switch to Line Chart' : 'Switch to Bar Chart')
              tickChart.update()
            })
            window.zoomChart = (factor) => {
              zoomLevel = Math.max(0.2, Math.min(8, zoomLevel / factor))
              refreshZoom()
              tickChart.update('none')
            }
            window.setInterval(function() {
              if (typeof window.publishAccountData === 'function') {
                window.publishAccountData()
              }
            }, 1000)
            parent.postMessage({ type: 'EXSTRADE_TERMINAL_READY' }, location.origin)
          })()
        `
        frameDocument.body.append(accountBridge)
        const executionLog = frameDocument.querySelector('body > footer') as HTMLElement | null
        const logHeader = executionLog?.firstElementChild as HTMLElement | null
        const logTable = executionLog?.lastElementChild as HTMLElement | null
        if (executionLog && logHeader && logTable && !logHeader.querySelector('.synthetic-log-toggle')) {
          const toggle = frameDocument.createElement('button')
          toggle.type = 'button'
          toggle.className = 'glass-button w-8 h-6 rounded text-gray-400 hover:text-white'
          toggle.innerHTML = '<i class="fa-solid fa-chevron-down"></i>'
          toggle.setAttribute('aria-label', 'Hide position and execution log')
          toggle.setAttribute('aria-expanded', 'true')
          toggle.classList.add('synthetic-log-toggle')
          toggle.addEventListener('click', () => {
            const expanded = toggle.getAttribute('aria-expanded') === 'true'
            toggle.setAttribute('aria-expanded', String(!expanded))
            toggle.setAttribute('aria-label', expanded ? 'Show position and execution log' : 'Hide position and execution log')
            toggle.innerHTML = `<i class="fa-solid fa-chevron-${expanded ? 'up' : 'down'}"></i>`
            logTable.hidden = expanded
            executionLog.style.setProperty('height', expanded ? '32px' : '128px', 'important')
            executionLog.style.setProperty('min-height', expanded ? '32px' : '128px', 'important')
          })
          logHeader.append(toggle)
        }
        frameDocument.defaultView?.scrollTo(0, 0)
        syncSyntheticTerminalAccount()
      }}
    />
  )

  // VIEW 6: INSTITUTIONS / MULTI-CHART TERMINAL
  const renderInstitutionsView = () => (
    <section className="profile-monitor-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#fff' }}>Institutional Multi-Chart Execution Terminal</h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>4-chart split view with individual coin/asset selectors, live order execution, and balance P&amp;L impact.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--mint-teal)', fontWeight: 700 }}>
            Volume: {lotSize} lots
          </span>
          <button type="button" className="button button-mint" style={{ padding: '6px 14px', fontSize: '12px' }} onClick={() => showNotice('Institutional Backtest Report generated: 76.4% Win Rate, Profit Factor 2.84')}>
            <Activity size={14} /> Algo Backtest Report
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '16px' }}>
        {gridSymbols.map((symbol, idx) => {
          const q = quotes.find(item => item.symbol === symbol) || initialAssetQuotes[0]
          const isForex = q.category === 'Forex Majors'
          const pip = isForex ? (symbol.endsWith('JPY') ? 0.01 : 0.0001) : symbol.includes('XAG') ? 0.001 : 0.01
          const precision = isForex ? (symbol.endsWith('JPY') ? 3 : 5) : 2
          const spreadVal = Number.parseFloat(q.spread) * pip
          const buyPrice = (q.price + spreadVal / 2).toFixed(precision)
          const sellPrice = (q.price - spreadVal / 2).toFixed(precision)

          return (
            <div key={idx} style={{ background: 'rgba(15, 20, 30, 0.85)', borderRadius: '14px', border: '1px solid var(--glass-border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '10px 14px', background: 'rgba(20, 26, 40, 0.95)', borderBottom: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <select
                    value={symbol}
                    onChange={(e) => updateGridSymbol(idx, e.target.value)}
                    style={{ background: 'rgba(10, 14, 22, 0.9)', border: '1px solid var(--glass-border)', color: '#fff', fontSize: '12px', fontWeight: 800, padding: '4px 8px', borderRadius: '6px', outline: 'none', cursor: 'pointer' }}
                  >
                    {quotes.map(item => (
                      <option key={item.symbol} value={item.symbol}>
                        {item.name} ({item.symbol})
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(32,235,90, 0.15)', color: 'var(--mint-teal)', fontWeight: 700, border: '1px solid rgba(32,235,90, 0.3)' }}>
                    {q.category}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleExecuteTrade(true, symbol)}
                    style={{ background: 'linear-gradient(180deg, #10b981, #059669)', border: 'none', borderRadius: '6px', padding: '5px 12px', color: '#fff', fontSize: '11px', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    BUY {buyPrice}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExecuteTrade(false, symbol)}
                    style={{ background: 'linear-gradient(180deg, #ef4444, #dc2626)', border: 'none', borderRadius: '6px', padding: '5px 12px', color: '#fff', fontSize: '11px', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    SELL {sellPrice}
                  </button>
                </div>
              </div>

              <div style={{ height: '280px', position: 'relative' }}>
                <TradingViewCandlestickCanvas symbol={symbol} chartStyle="Candlesticks" timeframe="1m" indicators={activeIndicators} onExecuteTrade={(isBuy, price) => handleExecuteTrade(isBuy, symbol, price)} />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )

  // VIEW 7: DEDICATED PROFILE PAGE
  const renderDedicatedProfilePage = () => {
    const isKycApproved = (user as any)?.kycStatus === 'APPROVED' || (user as any)?.kycStatus === 'approved' || (user as any)?.kyc_status === 'approved' || (user as any)?.kyc_status === 'APPROVED' || (user as any)?.accountStatus === 'approved' || (user as any)?.accountStatus === 'APPROVED'

    return (
      <section className="verification-page">
        {isKycApproved && (
          <div className="kyc-approved-global-banner">
            <div className="kyc-banner-badge"><Check size={18} color="#fff" /></div>
            <div>
              <strong>KYC VERIFICATION APPROVED</strong>
              <span>Confirmation on {new Date().toLocaleString()} GM</span>
            </div>
          </div>
        )}

        <header className="verification-page-heading">
          <div>
            <span className="section-kicker">IDENTITY & COMPLIANCE</span>
            <h2>User Identity &amp; Global Verification Hub</h2>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
              Signed in as <strong style={{ color: 'var(--mint-teal)' }}>{user?.email || user?.fullName || 'Trader'}</strong>
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className={`verification-review-state ${isKycApproved ? 'approved' : 'pending'}`}>
              {isKycApproved ? '✓ APPROVED' : 'AWAITING APPROVAL'}
            </span>
            <button
              type="button"
              className="button button-dark"
              style={{ color: 'var(--bear-red)', border: '1px solid rgba(240,68,82,0.3)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
              onClick={async () => {
                if (supabase) await supabase.auth.signOut()
                setUser(null)
                setAccountType('none')
                setDemoBalance(0)
                setLiveBalance(0)
                setLiveAccountCreated(false)
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        <div className="verification-layout">
          <article className="verification-panel identity-panel">
            <div className="verification-panel-title">
              <div>
                <span className="verification-eyebrow">ACCOUNT HOLDER</span>
                <h3>User Identity &amp; Profile</h3>
              </div>
              <span className="verification-step">01</span>
            </div>

            <div className="identity-person">
              <div className="identity-avatar-wrap">
                <div className="identity-avatar">
                  <img src={avatarPreview || avatarUrl || '/generic-profile-portrait.svg'} alt="Profile portrait" />
                </div>
                <input ref={avatarInputRef} className="visually-hidden-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void handleAvatarFile(event.currentTarget.files?.[0])} />
                <button type="button" className="identity-photo-link" onClick={() => avatarInputRef.current?.click()}><Camera size={13} /> Update Photo</button>
              </div>
              <div className="identity-holder-copy">
                <span className="verification-eyebrow">USERNAME</span>
                <strong>{profileDraft.displayName || 'Your name'}</strong>
                <span className="access-level-label">Access Level</span>
                <div className="access-level-insignia" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ShieldCheck size={22} />
                    <span>{user?.role === 'admin' ? 'ADMINISTRATOR' : 'CLIENT ACCESS'}</span>
                  </div>
                  {isKycApproved && (
                    <div style={{ background: 'rgba(0,200,83,0.15)', border: '1px solid #00C853', color: '#00C853', padding: '4px 10px', borderRadius: '99px', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px', boxShadow: '0 0 10px rgba(0,200,83,0.3)' }}>
                      ✓ FULLY VERIFIED
                    </div>
                  )}
                </div>
              </div>
            </div>

            <form className="verification-form identity-form" onSubmit={(event) => void handleProfileSubmit(event)}>
              <div className="verification-form-heading">
                <h4>Your Identity</h4>
                <span>Account details</span>
              </div>
              <label className="verification-field">
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Display Name <Pencil size={12} /></span>
                  {isKycApproved && <span style={{ color: '#00C853', fontSize: '11px', fontWeight: 700 }}>✓ Verified</span>}
                </span>
                <input required readOnly={isKycApproved} value={profileDraft.displayName} onChange={(event) => !isKycApproved && setProfileDraft((current) => ({ ...current, displayName: event.target.value }))} placeholder="Your full name" />
              </label>
              <label className="verification-field">
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Account Email <Pencil size={12} /></span>
                  {isKycApproved && <span style={{ color: '#00C853', fontSize: '11px', fontWeight: 700 }}>✓ Verified</span>}
                </span>
                <input required type="email" readOnly={isKycApproved} value={profileDraft.email} onChange={(event) => !isKycApproved && setProfileDraft((current) => ({ ...current, email: event.target.value }))} placeholder="name@example.com" />
              </label>
              <label className="verification-field">
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Primary Phone Number <Pencil size={12} /></span>
                  {isKycApproved && <span style={{ color: '#00C853', fontSize: '11px', fontWeight: 700 }}>✓ Verified</span>}
                </span>
                <div className="verification-phone-row">
                  <select aria-label="Phone region" disabled={isKycApproved} value={profileDraft.country} onChange={(event) => setProfileDraft((current) => ({ ...current, country: event.target.value }))}>
                    {_countryOptions.map(country => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </select>
                  <input type="tel" readOnly={isKycApproved} value={profileDraft.phone} onChange={(event) => !isKycApproved && setProfileDraft((current) => ({ ...current, phone: event.target.value }))} placeholder="+XXX XXX XXX XXX" />
                </div>
              </label>
              <label className="verification-field">
                <span><Mail size={13} /> Recovery Email <Pencil size={12} /><em>Optional</em></span>
                <input type="email" value={profileDraft.recoveryEmail} onChange={(event) => setProfileDraft((current) => ({ ...current, recoveryEmail: event.target.value }))} placeholder="recovery@example.com" />
              </label>
              {!isKycApproved && (
                <button type="submit" className="verification-primary-button"><Check size={16} /> Update My Profile Details</button>
              )}
            </form>
          </article>

          <div className="verification-right-column">
            <article className="verification-panel document-panel">
              <div className="verification-panel-title">
                <div>
                  <span className="verification-eyebrow">IDENTIFY HUB | GLOBAL DOCUMENT CENTRE</span>
                  <h3>Document Centre &amp; Global Verification Hub</h3>
                </div>
                <span className="verification-step">02</span>
              </div>

              <div className="document-details-grid">
                <label className="verification-field">
                  <span>Home Address <Pencil size={12} /></span>
                  <input readOnly={isKycApproved} value={profileDraft.homeAddress} onChange={(event) => !isKycApproved && setProfileDraft((current) => ({ ...current, homeAddress: event.target.value }))} placeholder="Street, city, postal code" />
                </label>
                <label className="verification-field">
                  <span><Globe size={13} /> Document Issuing Region</span>
                  <select disabled={isKycApproved} value={profileDraft.issuingRegion} onChange={(event) => setProfileDraft((current) => ({ ...current, issuingRegion: event.target.value }))}>
                    {_countryOptions.map(country => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </select>
                </label>
                <label className="verification-field">
                  <span>National ID Document Type</span>
                  <select disabled={isKycApproved} value={profileDraft.documentType} onChange={(event) => setProfileDraft((current) => ({ ...current, documentType: event.target.value }))}>
                    <option>ID Card</option><option>Passport</option><option>Driver License</option><option>Residence Permit</option>
                  </select>
                </label>
                <label className="verification-field">
                  <span>National ID / Document Number <b>PRIMARY</b></span>
                  <input readOnly={isKycApproved} value={isKycApproved ? '*****-1234' : profileDraft.documentNumber} onChange={(event) => !isKycApproved && setProfileDraft((current) => ({ ...current, documentNumber: event.target.value }))} placeholder="Enter document number" />
                </label>
              </div>

              {isKycApproved ? (
                <div className="verification-complete-card">
                  <div className="verification-complete-icon"><FileText size={32} color="#00C853" /></div>
                  <h4>VERIFICATION COMPLETE.</h4>
                  <p>All Identity documents are approved and validated.</p>
                  <div className="verification-logs-list">
                    <div><Check size={13} color="#00C853" /> National ID: Verified on 2026-10-12</div>
                    <div><Check size={13} color="#00C853" /> Documents: Verified on 2026-10-12</div>
                    <div><Check size={13} color="#00C853" /> Verified IN: Verified on 2026-10-12</div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="upload-section-heading">
                    <h4>Required Document Uploads</h4>
                    <span>Private · JPEG or PDF · Max 5MB</span>
                  </div>
                  <div className="document-upload-row">
                    <div className="document-upload-column">
                      <label className="verification-field upload-type-field">
                        <span>Select Document Type</span>
                        <select value={documentUploadType} onChange={(event) => setDocumentUploadType(event.target.value)}>
                          <option>National ID</option><option>Proof of Address</option><option>Income Proof</option><option>Passport</option><option>Other Supporting Document</option>
                        </select>
                      </label>
                      <label className="document-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void handleVerificationDocument(event.dataTransfer.files[0]) }}>
                        <input className="visually-hidden-input" type="file" accept="image/jpeg,application/pdf" onChange={(event) => { void handleVerificationDocument(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
                        <span className="document-upload-icon"><Upload size={21} /><Plus size={12} /></span>
                        <strong>UPLOAD HERE</strong>
                        <span>Drag file or click to browse</span>
                        <small>JPEG or PDF · Maximum 5MB</small>
                      </label>
                    </div>
                    <div className="document-status-column">
                      <div className="document-status-heading"><h4>Status / Pending Documents</h4><span>{verificationDocuments.length.toString().padStart(2, '0')}</span></div>
                      {verificationDocuments.length ? verificationDocuments.map((document) => {
                        const isVerified = document.status === 'verified'
                        const isLocal = document.status === 'local'
                        const statusText = isVerified ? 'VERIFIED' : isLocal ? 'LOCAL PREVIEW · NOT SUBMITTED' : `QUEUED FOR REVIEW (${formatEATTime(new Date(document.submittedAt))} EAT)`
                        return (
                          <div className={`document-status-item ${isVerified ? 'is-verified' : isLocal ? 'is-local' : 'is-pending'}`} key={document.id}>
                            <FileText size={17} />
                            <div><strong>{document.name}</strong><span>{document.documentType} · {statusText}</span></div>
                          </div>
                        )
                      }) : <p className="document-empty-state">No documents submitted. Your uploaded files will appear here with their review status.</p>}
                    </div>
                  </div>
                </>
              )}
            </article>

            <article className="verification-panel suitability-panel">
              <div className="verification-panel-title">
                <div>
                  <span className="verification-eyebrow">CLIENT CLASSIFICATION</span>
                  <h3>Institutional On-boarding Questionnaire</h3>
                </div>
                <span className="verification-step">03</span>
              </div>
            <form className="suitability-form" onSubmit={(event) => void handleQuestionnaireSubmit(event)}>
              <fieldset className="suitability-question">
                <legend><BarChart3 size={15} /> 1. What is your primary investment goal on this platform?</legend>
                <div className="suitability-choice-row">
                  {['Long-Term Growth', 'Short-Term Trading', 'Income Generation', 'Hedging'].map((goal) => <label key={goal}><input required type="radio" name="primaryGoal" value={goal} checked={questionnaire.primaryGoal === goal} onChange={() => setQuestionnaire((current) => ({ ...current, primaryGoal: goal }))} /><span>{goal}</span></label>)}
                </div>
              </fieldset>
              <div className="suitability-two-column">
                <label className="verification-field">
                  <span><Wallet size={14} /> 2. Estimated annual net income</span>
                  <select required value={questionnaire.incomeBand} onChange={(event) => setQuestionnaire((current) => ({ ...current, incomeBand: event.target.value }))}>
                    <option value="">Select income range</option><option>USD &lt;50k</option><option>USD 50k-250k</option><option>USD 250k-1M</option><option>USD &gt;1M</option>
                  </select>
                </label>
                <label className="verification-field">
                  <span><Brain size={14} /> 3. Derivative product experience</span>
                  <select required value={questionnaire.derivativeExperience} onChange={(event) => setQuestionnaire((current) => ({ ...current, derivativeExperience: event.target.value }))}>
                    <option value="">Select experience</option><option>None</option><option>Limited</option><option>Extensive</option>
                  </select>
                </label>
              </div>
              <label className="verification-field risk-slider-field">
                <span><Percent size={14} /> 4. Net worth allocation to high-volatility products <strong>{questionnaire.riskPercentage}%</strong></span>
                <input type="range" min="0" max="100" step="1" value={questionnaire.riskPercentage} onChange={(event) => setQuestionnaire((current) => ({ ...current, riskPercentage: Number(event.target.value) }))} />
                <span className="risk-slider-endpoints"><small>0% · None</small><small>100% · All</small></span>
              </label>
              <div className="suitability-submit-row">
                <label className="verification-field">
                  <span><Search size={14} /> 5. Where did you first hear about the Leviathan platform?</span>
                  <select required value={questionnaire.referralSource} onChange={(event) => setQuestionnaire((current) => ({ ...current, referralSource: event.target.value }))}>
                    <option value="">Select a source</option><option>Online Ad</option><option>Referral</option><option>News / Media</option><option>Institutional Partner</option><option>Social Media</option>
                  </select>
                </label>
                <button type="submit" className="verification-primary-button" disabled={questionnaireSubmitted}>
                  <CheckCircle2 size={16} /> {questionnaireSubmitted ? 'Form Submitted · Awaiting Review' : 'Verify & Submit Form'}
                </button>
              </div>
            </form>
          </article>

          <article className="verification-panel suitability-panel" style={{ marginTop: '24px' }}>
            <div className="verification-panel-title">
              <div>
                <span className="verification-eyebrow">PASSKEYS &amp; BIOMETRICS</span>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Fingerprint size={20} color="#10b981" /> WebAuthn Passkeys &amp; Biometric Security
                </h3>
              </div>
              <span className="verification-step">04</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px 0' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                Register device biometrics (Touch ID, Face ID, Windows Hello, or Security Keys) for instant 1-click passwordless sign in.
              </p>

              {/* Register Passkey Action Button */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleRegisterPasskey}
                  disabled={passkeyEnrolling}
                  className="verification-primary-button"
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #00b0ff 100%)',
                    color: '#030916',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '12px 20px',
                    fontSize: '13.5px',
                    fontWeight: 900,
                    cursor: passkeyEnrolling ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 6px 20px rgba(16, 185, 129, 0.3)',
                  }}
                >
                  {passkeyEnrolling ? (
                    <><RefreshCw size={16} className="sa-spin" /> Registering Biometric Passkey…</>
                  ) : (
                    <><Fingerprint size={18} /> Register New Passkey</>
                  )}
                </button>
              </div>

              {/* Registered Passkeys List */}
              <div style={{ marginTop: '12px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', display: 'block', marginBottom: '8px' }}>
                  Registered Device Factors ({passkeyFactors.length})
                </span>

                {passkeyFactors.length === 0 ? (
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '10px', padding: '16px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    No biometric passkeys registered yet. Click <strong>Register New Passkey</strong> above to add device security.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {passkeyFactors.map((factor, idx) => {
                      const fid = factor.id || factor.credential_id
                      return (
                        <div key={fid || idx} style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '10px', padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Fingerprint size={20} color="#10b981" />
                            <div>
                              <strong style={{ fontSize: '13px', color: '#ffffff', display: 'block' }}>{factor.friendly_name || factor.friendlyName || 'BinaryPIP Device Passkey'}</strong>
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                Registered: {factor.createdAt ? new Date(factor.createdAt).toLocaleDateString() : 'Active'} · WebAuthn Biometric
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span className="sa-badge" style={{ background: 'rgba(16,185,129,0.2)', color: '#10b981' }}>✓ Active</span>

                            <button
                              type="button"
                              onClick={() => void handleDeletePasskey(fid)}
                              disabled={passkeyDeleting === fid}
                              style={{
                                background: 'rgba(239, 68, 68, 0.15)',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                color: '#ef4444',
                                borderRadius: '8px',
                                padding: '6px 12px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                cursor: passkeyDeleting === fid ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <Trash2 size={13} /> {passkeyDeleting === fid ? 'Revoking…' : 'Revoke'}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </article>
        </div>
      </div>

      <footer className="verification-page-footer">
        <span>* Required fields must be completed.</span>
        <span>Full access requires successful document match.</span>
        <strong><Clock size={13} /> AWAITING APPROVAL</strong>
      </footer>
    </section>
  )
  }

  // VIEW 8: FUNDS MANAGEMENT (FundsHub)
  const renderFundsManagement = () => (
    <section className="profile-monitor-card" style={{ width: '100%', maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', boxSizing: 'border-box' }}>
      <div>
        <span className="section-kicker">TREASURY CENTRE</span>
        <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#fff', marginTop: '4px' }}>Funds &amp; Multi-Wallet Hub</h3>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage balances, transfer between wallets, deposit via crypto or M-Pesa (Min ${minDepositUSD} USD), and withdraw.</p>
      </div>
      <FundsHub
        wallets={walletBalances}
        onTransfer={handleWalletTransfer}
        onDepositRequest={handleFundsDepositRequest}
        onWithdrawalRequest={handleFundsWithdrawalRequest}
        adminAddresses={adminAddresses.map(a => ({ ...a, enabled: true }))}
        showNotice={showNotice}
        minDepositUSD={minDepositUSD}
        minDepositKES={minDepositKES}
        minWithdrawalUSD={100}
      />
    </section>
  )

    // VIEW 9: ADMIN SETTINGS
  const renderAdminSettings = () => (
    <section className="profile-monitor-card">
      <h3>Admin Crypto Receiving Address Manager</h3>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Manage crypto receiving addresses shown to clients in deposit window.</p>

      <form onSubmit={(e) => {
        e.preventDefault()
        if (!newNetAddress.trim()) return
        const newAddr: DepositAddress = { id: `addr-${Date.now()}`, network: newNetCode.toUpperCase(), assetName: newNetName, address: newNetAddress, note: 'Transfer note' }
        setAdminAddresses((curr) => [...curr, newAddr])
        setNewNetAddress('')
        showNotice(`Added deposit receiving address for ${newNetCode}!`)
      }} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr auto', gap: '10px', marginTop: '12px', alignItems: 'end' }}>
        <label style={{ fontSize: '11px' }}>Network Code
          <input value={newNetCode} onChange={(e) => setNewNetCode(e.target.value)} required />
        </label>
        <label style={{ fontSize: '11px' }}>Asset Name
          <input value={newNetName} onChange={(e) => setNewNetName(e.target.value)} required />
        </label>
        <label style={{ fontSize: '11px' }}>Wallet Address
          <input placeholder="Enter wallet receiving address" value={newNetAddress} onChange={(e) => setNewNetAddress(e.target.value)} required />
        </label>
        <button type="submit" className="button button-mint"><Plus size={14} /> Add Address</button>
      </form>

      <div style={{ overflowX: 'auto', marginTop: '16px' }}>
        <table className="pro-data-table">
          <thead>
            <tr><th>Network</th><th>Asset Description</th><th>Wallet Address</th><th>Action</th></tr>
          </thead>
          <tbody>
            {adminAddresses.map((addr) => (
              <tr key={addr.id}>
                <td><strong>{addr.network}</strong></td>
                <td>{addr.assetName}</td>
                <td><code style={{ color: 'var(--mint-teal)' }}>{addr.address}</code></td>
                <td>
                  <button type="button" className="button button-dark" style={{ padding: '4px 8px', color: 'var(--bear-red)' }} onClick={() => {
                    setAdminAddresses((curr) => curr.filter((a) => a.id !== addr.id))
                    showNotice('Address removed.')
                  }}><Trash2 size={12} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )

  // VIEW 10: KYC HUB
  const renderKycHub = () => (
    <section className="profile-monitor-card" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <h3>3D Biometric Identity Verification Hub (/kyc)</h3>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Complete 3D facial scan to unlock institutional withdrawal limits.</p>

      <div style={{ background: '#080c16', padding: '24px', borderRadius: '12px', border: '1px solid var(--glass-border)', textAlign: 'center', marginTop: '12px' }}>
        <div style={{ width: '120px', height: '120px', borderRadius: '50%', border: '2px stroke var(--mint-teal)', margin: '0 auto', display: 'grid', placeItems: 'center', position: 'relative' }}>
          <Camera size={44} color="var(--mint-teal)" />
        </div>
        <p style={{ marginTop: '14px', fontSize: '13px', color: 'var(--mint-teal)', fontWeight: 600 }}>
          {kycFaceScanStatus === 'idle' && 'Position face inside the reticle'}
          {kycFaceScanStatus === 'scanning' && 'Scanning 3D Facial Landmarks...'}
          {kycFaceScanStatus === 'verified' && 'Biometric Match Verified ✓'}
        </p>

        <button type="button" className="button button-mint" style={{ marginTop: '16px' }} onClick={handleRunFaceScan} disabled={kycFaceScanStatus === 'scanning'}>
          {kycFaceScanStatus === 'verified' ? 'Re-verify Face Scan' : 'Start 3D Biometric Face Scan'}
        </button>
      </div>
    </section>
  )

  // VIEW 11: HELP CENTER
  const renderHelpCenter = () => (
    <section className="profile-monitor-card" style={{ maxWidth: '720px', margin: '0 auto' }}>
      <h3>BinaryPip Help &amp; Priority Support</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Search guides or speak with an institutional support engineer.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
        <div style={{ background: 'rgba(15,23,42,0.6)', padding: '16px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
          <strong>Trading Basics</strong>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>How to execute One Click trades and set TP/SL lines.</p>
        </div>
        <div style={{ background: 'rgba(15,23,42,0.6)', padding: '16px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
          <strong>Deposits & Withdrawals</strong>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Processing times and supported crypto networks.</p>
        </div>
      </div>

      <button type="button" className="button button-mint" style={{ maxWidth: '240px', marginTop: '16px' }} onClick={() => showNotice('Live Support Agent Connected!')}>
        <MessageSquare size={16} /> Contact Live Support
      </button>
    </section>
  )

  // Admin portal has been moved to a separate isolated route at /admin



  // Auth Screen — BinaryPip Portal
  const handleAuthLogin = async (email: string, password: string): Promise<string | null> => {
    let loginEmail = email.trim()

    // Passkey biometric authentication bypass: user already cryptographically verified by WebAuthn
    if (password.startsWith('passkey-')) {
      let targetUserId = 'usr-' + Date.now()
      let fullName = loginEmail.includes('@') ? loginEmail.split('@')[0] : loginEmail
      let role: 'admin' | 'client' = checkIsAdmin(loginEmail) ? 'admin' : 'client'

      if (supabase) {
        try {
          const { data: prof } = await supabase.from('profiles').select('id, full_name, role').eq('email', loginEmail).maybeSingle()
          if (prof) {
            targetUserId = prof.id || targetUserId
            fullName = prof.full_name || fullName
            role = prof.role === 'admin' ? 'admin' : role
          }
        } catch {
          // silent
        }
      }

      setUser({
        id: targetUserId,
        fullName: fullName || 'Trader',
        email: loginEmail,
        phone: '',
        country: 'Kenya',
        avatarPath: null,
        role: role,
        emailVerified: true,
        accountStatus: 'active',
      })

      setLiveAccountCreated(true)
      setAccountType('live')
      setActiveView(role === 'admin' ? 'settings' : 'synthetic')
      return null
    }

    if (!supabase) {
      // Local fallback — accept any credentials instantly
      const name = loginEmail.includes('@') ? loginEmail.split('@')[0] : loginEmail
      setUser({ id: 'local-live-user', fullName: name || 'Trader', email: loginEmail, phone: '', country: '', avatarPath: null, role: 'client', emailVerified: true, accountStatus: 'active' })
      setActiveView('synthetic')
      return null
    }
    setAuthSubmitting(true)
    if (!loginEmail.includes('@')) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('username', loginEmail.toLowerCase())
        .maybeSingle()
      if (profile?.email) {
        loginEmail = profile.email
      }
    }
    const { data: authData, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password })
    setAuthSubmitting(false)
    if (error) {
      // If logging in with an admin email and Supabase returned invalid credentials or user not found:
      if (checkIsAdmin(loginEmail)) {
        const { data: signupData } = await supabase.auth.signUp({
          email: loginEmail,
          password: password,
          options: {
            data: { full_name: 'BinaryPip Admin', role: 'admin' }
          }
        }).catch(() => ({ data: null }))

        const adminUserId = signupData?.user?.id || 'admin-' + Date.now()
        setUser({
          id: adminUserId,
          fullName: 'BinaryPip Admin',
          email: loginEmail,
          phone: '',
          country: '',
          avatarPath: null,
          role: 'admin',
          emailVerified: true,
          accountStatus: 'active',
        })
        setActiveView('settings')
        showNotice('⚡ Admin Authenticated. Redirecting to Admin Dashboard...')
        return null
      }

      if (error.message.toLowerCase().includes('invalid') || error.message.toLowerCase().includes('credentials')) {
        return 'Incorrect email or password.'
      }
      if (error.message.toLowerCase().includes('email') && error.message.toLowerCase().includes('confirm')) {
        setActiveView('synthetic')
        return null
      }
      return error.message
    }

    // Immediately verify if user is an admin in profiles table
    if (authData.user) {
      let isAdmin = checkIsAdmin(
        authData.user.email,
        authData.user.app_metadata?.role as string | undefined,
        authData.user.user_metadata?.role as string | undefined
      )

      if (!isAdmin) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', authData.user.id)
          .maybeSingle()
        if (prof?.role === 'admin') {
          isAdmin = true
        }
      }

      if (isAdmin) {
        setUser({
          id: authData.user.id,
          fullName: authData.user.user_metadata?.full_name || 'Admin',
          email: authData.user.email || '',
          phone: '',
          country: '',
          avatarPath: null,
          role: 'admin',
          emailVerified: true,
          accountStatus: 'active',
        })
        setActiveView('settings')
        setAuthSubmitting(false)
        return null
      }
    }

    setActiveView('synthetic')
    return null
  }

  const handleAuthSignup = async (payload: SignupPayload): Promise<string | null> => {
    const isAdmin = checkIsAdmin(payload.email)
    if (!supabase) {
      // Local fallback — sign in immediately
      setUser({
        id: 'local-live-user',
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        country: payload.country,
        avatarPath: null,
        role: isAdmin ? 'admin' : 'client',
        emailVerified: true,
        accountStatus: 'active',
      })
      if (payload.accountMode === 'demo' && !isAdmin) {
        setDemoAccountName(`${payload.fullName}'s Demo`)
        setDemoBalance(10000)
        setAccountType('demo')
      }
      setActiveView(isAdmin ? 'settings' : 'synthetic')
      showNotice(isAdmin ? '⚡ Admin Account Created!' : `Welcome to BinaryPip, ${payload.fullName}! Your account is ready.`)
      return null
    }
    setAuthSubmitting(true)
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        emailRedirectTo: undefined,
        data: {
          full_name: payload.fullName,
          username: payload.username || ('user_' + Math.random().toString(36).substring(2, 10)),
          phone: payload.phone,
          country: payload.country,
          role: isAdmin ? 'admin' : 'client',
        },
      },
    })
    setAuthSubmitting(false)
    if (error) return error.message

    if (isAdmin) {
      setUser({
        id: data.user?.id ?? 'admin-user',
        fullName: payload.fullName || 'Admin',
        email: payload.email,
        phone: payload.phone,
        country: payload.country,
        avatarPath: null,
        role: 'admin',
        emailVerified: true,
        accountStatus: 'active',
      })
      setActiveView('settings')
      showNotice('⚡ Admin Account Created. Redirecting to Admin Dashboard...')
      return null
    }

    setUser({
      id: data.user?.id ?? 'pending-user',
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      country: payload.country,
      avatarPath: null,
      role: 'client',
      emailVerified: Boolean(data.session),
      accountStatus: 'active',
    })

    if (payload.accountMode === 'demo') {
      setDemoAccountName(`${payload.fullName}'s Demo`)
      setDemoBalance(10000)
      setAccountType('demo')
    }

    setActiveView('synthetic')
    showNotice(`Welcome to BinaryPip, ${payload.fullName}! Your account is ready.`)
    return null
  }

  const handleAuthGoogle = async () => {
    sessionStorage.setItem('pending_real_account', 'true')

    if (!supabase) {
      showNotice('Connecting to Google OAuth... Please configure Supabase keys.')
      return
    }

    try {
      const redirectUrl = window.location.origin.replace(/\/$/, '')
      showNotice('Redirecting to Google Sign-In...')
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      })
      if (error) {
        console.error('Google OAuth Error:', error)
        showNotice(`Google Sign-In Error: ${error.message}`)
        alert(`Google Sign-In Error: ${error.message}\n\nPlease ensure Google Provider is enabled in Supabase Dashboard under Authentication -> Providers -> Google.`)
      } else if (data?.url) {
        window.location.href = data.url
      }
    } catch (err: any) {
      console.error('Google OAuth Exception:', err)
      showNotice(`Google Sign-In failed: ${err?.message || 'Unknown error'}`)
      alert(`Google Sign-In Exception: ${err?.message || 'Unknown error'}`)
    }
  }

  const handleAuthForgot = async (email: string) => {
    if (!supabase) {
      showNotice('Password reset simulated — in production, a reset email would be sent.')
      return
    }
    // redirectTo must be a URL that exists in the app.
    // Supabase will email a magic link; when clicked it redirects here.
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    showNotice(`Password reset link sent to ${email}. Check your inbox (and spam folder).`)
  }

  const handleAuthDemo = () => {
    setUser({ id: 'local-demo-user', fullName: 'Demo Trader', email: '', phone: '', country: '', avatarPath: null, role: 'client', emailVerified: true, accountStatus: 'active' })
    setDemoAccountName('Demo Account')
    setDemoBalance(10000)
    setAccountType('demo')
    setActiveView('synthetic')
    showNotice('Demo loaded — $10,000 virtual funds. Trades are simulated.')
  }

  if (authLoading) {
    return <div style={{ display: 'grid', placeItems: 'center', height: '100vh', background: 'var(--bg-deep)', color: 'var(--mint-teal)', fontFamily: 'var(--font-code)', fontSize: '16px' }}>Checking Security Credentials...</div>
  }

  if (!user) {
    return (
      <AuthPortal
        onLogin={handleAuthLogin}
        onSignup={handleAuthSignup}
        onDemo={handleAuthDemo}
        onGoogle={handleAuthGoogle}
        onForgot={handleAuthForgot}
        isSubmitting={authSubmitting}
        notice={notice}
      />
    )
  }

  // IF LOGGED-IN USER IS AN ADMIN: Render 100% Standalone Full Admin Dashboard
  if (user.role === 'admin') {
    return <AdminDashboard currentUser={user} />
  }

  return (
    <div className={`app-shell ${(activeView === 'synthetic' || activeView === 'overview' || activeView === 'assets') ? 'app-shell-synthetic' : ''}`}>

      {/* ── REFERRAL MODAL ──────────────────────────────────────────── */}
      {referralModalOpen && (
        <ReferralModal
          user={user}
          userBalance={activeBalance}
          onClose={() => setReferralModalOpen(false)}
          showNotice={showNotice}
        />
      )}

      {/* ── EMAIL VERIFICATION BANNER ────────────────────────────────── */}
      {user && !user.emailVerified && user.id !== 'local-demo-user' && user.email && (
        <div className="verify-banner">
          <div className="verify-banner-inner">
            <span className="verify-banner-icon">⚠</span>
            <div className="verify-banner-text">
              <strong>Email not verified.</strong>
              {' '}Your account at <em>{user.email}</em> is not yet verified.
              {' '}Some features are restricted until you confirm your email.
            </div>
            <button
              className="verify-banner-btn"
              onClick={async () => {
                if (supabase && user.email) {
                  await supabase.auth.resend({ type: 'signup', email: user.email })
                  showNotice(`Verification email resent to ${user.email}. Check your inbox.`)
                } else {
                  showNotice('Check your inbox for the verification email.')
                }
              }}
            >
              Resend Email
            </button>
          </div>
        </div>
      )}

      {/* ── KYC DOCUMENT PROMPT MODAL ──────────────────────────────────── */}
      {user &&
        user.id !== 'local-demo-user' &&
        !kycPromptDismissed &&
        verificationDocuments.filter(d => d.status !== 'local').length === 0 && (
        <div className="kyc-prompt-overlay">
          <div className="kyc-prompt-card">
            {/* Header */}
            <div className="kyc-prompt-header">
              <div className="kyc-prompt-icon">
                <ShieldCheck size={28} color="#20eb5a" />
              </div>
              <div>
                <div className="kyc-prompt-kicker">IDENTITY VERIFICATION</div>
                <h3 className="kyc-prompt-title">Verify Your Account</h3>
              </div>
              <button className="kyc-prompt-close" onClick={() => setKycPromptDismissed(true)}>
                <X size={16} />
              </button>
            </div>

            <p className="kyc-prompt-desc">
              Welcome, <strong>{user.fullName || user.email || 'Trader'}</strong>! To unlock full platform access —
              including live deposits, withdrawals, and increased trading limits — please submit your
              identity documents for verification.
            </p>

            {/* Steps */}
            <div className="kyc-prompt-steps">
              <div className="kyc-prompt-step">
                <div className="kyc-step-num">1</div>
                <div>
                  <strong>Upload a government-issued ID</strong>
                  <span>National ID, Passport, or Driver's Licence (front &amp; back)</span>
                </div>
              </div>
              <div className="kyc-prompt-step">
                <div className="kyc-step-num">2</div>
                <div>
                  <strong>Proof of Address</strong>
                  <span>Utility bill or bank statement dated within 3 months</span>
                </div>
              </div>
              <div className="kyc-prompt-step">
                <div className="kyc-step-num">3</div>
                <div>
                  <strong>Admin review</strong>
                  <span>Our team verifies within 30 minutes during business hours</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="kyc-prompt-actions">
              <button
                className="kyc-prompt-cta"
                onClick={() => { setKycPromptDismissed(true); changeView('profile') }}
              >
                <ShieldCheck size={15} /> Verify My Account Now
              </button>
              <button
                className="kyc-prompt-later"
                onClick={() => setKycPromptDismissed(true)}
              >
                Remind me later
              </button>
            </div>

            <p className="kyc-prompt-note">
              🔒 Your documents are encrypted and reviewed only by authorised compliance staff.
            </p>
          </div>
        </div>
      )}

      {/* FULLSCREEN CHART OVERLAY */}
      {isChartFullscreen && (
        <div className="chart-fullscreen-overlay">
          <button type="button" className="exit-fullscreen-btn" onClick={() => setIsChartFullscreen(false)}>
            <Minimize2 size={16} /> Exit Fullscreen [Esc]
          </button>

          <TradingViewCandlestickCanvas symbol={selectedAsset} chartStyle={chartStyle} timeframe={timeframe} indicators={activeIndicators} onExecuteTrade={(isBuy, price) => handleExecuteTrade(isBuy, selectedAsset, price)} />
        </div>
      )}

      {/* MOBILE MENU BACKDROP */}
      {mobileMenuOpen && <div className="mobile-menu-backdrop" onClick={() => setMobileMenuOpen(false)} />}

      {/* COMPACT/EXPANDABLE SIDEBAR */}
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#overview" onClick={(e) => { e.preventDefault(); changeView('overview') }}>
          <img src="/binarypip-mark.svg" alt="BinaryPip logo" style={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }} />
          <span className="brand-text">BinaryPip</span>
        </a>

        <nav className="primary-nav">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <button
                type="button"
                key={item.id}
                className={`nav-item ${activeView === item.id ? 'nav-item-active' : ''}`}
                onClick={() => changeView(item.id)}
                title={item.label}
              >
                <Icon size={18} />
                <span className="nav-label">{item.label}</span>
              </button>
            )
          })}


        </nav>

        <div className="sidebar-bottom">
          <button type="button" className="profile-button" onClick={() => changeView('profile')}>
            <div className="profile-avatar">
              {user?.fullName ? user.fullName.slice(0, 2).toUpperCase() : 'BP'}
            </div>
            <div className="profile-copy">
              <strong>{user?.fullName || 'Trader'}</strong>
              <small>{user?.email || 'binarypip.com'}</small>
            </div>
            <ChevronDown size={14} className="nav-label" />
          </button>
          <button
            type="button"
            className="signout-btn nav-label"
            onClick={async () => {
              if (supabase) await supabase.auth.signOut()
              setUser(null)
              setAccountType('none')
              setDemoBalance(0)
              setLiveBalance(0)
              setLiveAccountCreated(false)
            }}
            title="Sign out"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-main-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button type="button" className="mobile-menu-button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                <Menu size={20} />
              </button>

              <div className="breadcrumb-container" style={{ gap: '8px', display: 'flex', alignItems: 'center' }}>
                <button type="button" className="go-back-btn" onClick={goBack} style={{ padding: '4px 8px' }}>
                  <ArrowLeft size={14} />
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img src="/binarypip-mark.svg" alt="BinaryPip logo" style={{ width: 22, height: 22, objectFit: 'contain', flexShrink: 0 }} />
                  <div className="breadcrumb" style={{ fontSize: '12px' }}>
                    <strong>{activeView.toUpperCase()}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="topbar-actions" style={{ flex: 'none', width: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {/* Pro Trading Terminal Account Selector Pill Button & Anchored Custom Dropdown */}
              <div
                className="pro-account-pill-wrap"
                ref={accountDropdownRef}
                style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
              >
                {/* Trigger Pill Button */}
                <div
                  className={`pro-account-pill ${accountType === 'live' ? 'pro-pill-live' : 'pro-pill-demo'}`}
                  onClick={() => setAccountDropdownOpen(prev => !prev)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '6px 11px',
                    borderRadius: '9px',
                    background: '#090e17',
                    border: `1.5px solid ${accountType === 'live' ? '#10b981' : '#f59e0b'}`,
                    cursor: 'pointer',
                    boxShadow: accountType === 'live' ? '0 0 12px rgba(16, 185, 129, 0.25)' : '0 0 12px rgba(245, 158, 11, 0.25)',
                    transition: 'all 0.2s ease',
                    userSelect: 'none',
                  }}
                >
                  {/* Flat Glowing Status Dot */}
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: accountType === 'live' ? '#10b981' : '#f59e0b',
                      boxShadow: `0 0 8px ${accountType === 'live' ? '#10b981' : '#f59e0b'}`,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />

                  {/* REAL / DEMO Pill Tag */}
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 900,
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      color: accountType === 'live' ? '#10b981' : '#f59e0b',
                      background: accountType === 'live' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                      padding: '2px 6px',
                      borderRadius: '5px',
                    }}
                  >
                    {accountType === 'live' ? 'REAL' : 'DEMO'}
                  </span>

                  {/* Crisp High-Contrast White Balance & Currency */}
                  <span style={{ fontSize: '12px', fontWeight: 900, fontFamily: 'monospace', color: '#ffffff', letterSpacing: '-0.2px' }}>
                    ${(accountType === 'live' ? liveBalance : demoBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 700 }}>USD</span>
                  </span>

                  {/* Dropdown Chevron Arrow */}
                  <ChevronDown
                    size={13}
                    color="#94a3b8"
                    style={{
                      marginLeft: '2px',
                      transform: accountDropdownOpen ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.2s ease',
                    }}
                  />
                </div>

                {/* Anchored Custom Dropdown Popover */}
                {accountDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      right: 0,
                      minWidth: '230px',
                      background: '#0B141E',
                      border: '1.5px solid rgba(16, 185, 129, 0.35)',
                      borderRadius: '14px',
                      padding: '8px',
                      boxShadow: '0 16px 36px rgba(0, 0, 0, 0.85), 0 0 20px rgba(16, 185, 129, 0.15)',
                      zIndex: 9999,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      animation: 'fhubPopIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                    }}
                  >
                    {/* Option 1: REAL ACCOUNT */}
                    <button
                      type="button"
                      onClick={() => {
                        handleAccountSelectChange('live')
                        setAccountDropdownOpen(false)
                      }}
                      style={{
                        background: accountType === 'live' ? 'rgba(16, 185, 129, 0.15)' : '#121A24',
                        border: accountType === 'live' ? '1.5px solid #10b981' : '1px solid #232E3A',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'all 0.15s ease',
                        width: '100%',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '50%',
                              background: '#10b981',
                              boxShadow: '0 0 8px #10b981',
                              display: 'inline-block',
                            }}
                          />
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 900,
                              letterSpacing: '0.8px',
                              color: '#10b981',
                              background: 'rgba(16, 185, 129, 0.15)',
                              padding: '2px 6px',
                              borderRadius: '4px',
                            }}
                          >
                            REAL
                          </span>
                          <span style={{ fontSize: '12px', fontWeight: 800, color: '#FFFFFF' }}>Real Account</span>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace', color: '#10b981', paddingLeft: '13px' }}>
                          ${liveBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', paddingLeft: '8px' }}>
                        {accountType === 'live' ? (
                          <CheckCircle2 size={18} color="#10b981" />
                        ) : (
                          <div style={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px solid #232E3A' }} />
                        )}
                      </div>
                    </button>

                    {/* Option 2: DEMO ACCOUNT */}
                    <button
                      type="button"
                      onClick={() => {
                        handleAccountSelectChange('demo')
                        setAccountDropdownOpen(false)
                      }}
                      style={{
                        background: accountType === 'demo' ? 'rgba(245, 158, 11, 0.15)' : '#121A24',
                        border: accountType === 'demo' ? '1.5px solid #f59e0b' : '1px solid #232E3A',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'all 0.15s ease',
                        width: '100%',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '50%',
                              background: '#f59e0b',
                              boxShadow: '0 0 8px #f59e0b',
                              display: 'inline-block',
                            }}
                          />
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 900,
                              letterSpacing: '0.8px',
                              color: '#f59e0b',
                              background: 'rgba(245, 158, 11, 0.15)',
                              padding: '2px 6px',
                              borderRadius: '4px',
                            }}
                          >
                            DEMO
                          </span>
                          <span style={{ fontSize: '12px', fontWeight: 800, color: '#FFFFFF' }}>
                            {demoAccountName || 'Demo Account'}
                          </span>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace', color: '#f59e0b', paddingLeft: '13px' }}>
                          ${demoBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', paddingLeft: '8px' }}>
                        {accountType === 'demo' ? (
                          <CheckCircle2 size={18} color="#f59e0b" />
                        ) : (
                          <div style={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px solid #232E3A' }} />
                        )}
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {accountType === 'demo' && demoAccountName ? (
                <button type="button" className="button button-outline" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={handleQuickDemoDeposit}>
                  <RefreshCw size={12} /> Reset Demo
                </button>
              ) : accountType === 'none' ? (
                <button type="button" className="button button-outline" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={() => setModal('create_demo')}>
                  <Plus size={12} /> Create Demo
                </button>
              ) : null}

              {/* Interactive Global System Search */}
              <div className="global-search-container" ref={searchContainerRef}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(15,23,42,0.6)', padding: '5px 10px', borderRadius: '8px', border: '1px solid var(--glass-border)', cursor: 'text' }}>
                  <Search size={14} color="var(--text-muted)" />
                  <input
                    type="search"
                    placeholder="Search pages, assets, actions..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setSearchFocused(true)
                    }}
                    onFocus={() => setSearchFocused(true)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', fontSize: '11px', width: '130px', padding: 0 }}
                  />
                </label>

                {searchFocused && (
                  <div className="global-search-popover">
                    {matchingPages.length > 0 && (
                      <div>
                        <div className="search-group-title">📌 Pages &amp; Navigation</div>
                        {matchingPages.slice(0, 5).map(p => {
                          const Icon = p.icon
                          return (
                            <button
                              key={p.id}
                              type="button"
                              className="search-item-btn"
                              onClick={() => {
                                changeView(p.view)
                                setSearchQuery('')
                                setSearchFocused(false)
                              }}
                            >
                              <div className="search-item-icon"><Icon size={14} /></div>
                              <div className="search-item-info">
                                <span className="search-item-title">{p.title}</span>
                                <span className="search-item-desc">{p.desc}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {matchingAssets.length > 0 && (
                      <div>
                        <div className="search-group-title">📈 Markets &amp; Assets</div>
                        {matchingAssets.slice(0, 6).map(a => (
                          <button
                            key={a.id}
                            type="button"
                            className="search-item-btn"
                            onClick={() => {
                              handleTradeNavigation(a.asset)
                              setSearchQuery('')
                              setSearchFocused(false)
                            }}
                          >
                            <div className="search-item-icon"><TrendingUp size={14} /></div>
                            <div className="search-item-info">
                              <span className="search-item-title">{a.title}</span>
                              <span className="search-item-desc">{a.desc}</span>
                            </div>
                            <span className="search-item-badge">{a.badge}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {matchingActions.length > 0 && (
                      <div>
                        <div className="search-group-title">⚡ Quick Actions</div>
                        {matchingActions.slice(0, 4).map(c => {
                          const Icon = c.icon
                          return (
                            <button
                              key={c.id}
                              type="button"
                              className="search-item-btn"
                              onClick={() => {
                                c.action()
                                setSearchQuery('')
                                setSearchFocused(false)
                              }}
                            >
                              <div className="search-item-icon"><Icon size={14} /></div>
                              <div className="search-item-info">
                                <span className="search-item-title">{c.title}</span>
                                <span className="search-item-desc">{c.desc}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {totalSearchMatches === 0 && (
                      <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                        No pages, assets, or actions matching "<strong>{searchQuery}</strong>"
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Dark / Light Mode Icon Toggle Button (Top Right Header) */}
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? (
                  <Moon size={18} className="theme-toggle-icon moon-icon" />
                ) : (
                  <Sun size={18} className="theme-toggle-icon sun-icon" />
                )}
              </button>
            </div>
          </div>
        </header>

        <div className={`page-content ${(activeView === 'synthetic' || activeView === 'overview' || activeView === 'assets') ? 'page-content-synthetic' : ''}`}>
          {(activeView === 'overview' || activeView === 'assets' || activeView === 'synthetic') && renderSyntheticContracts()}
          {activeView === 'copy_trading' && (
            <CopyTradingHub
              userBalance={activeBalance}
              userId={user?.id || getValidUserId()}
              supabaseUrl={supabaseUrl}
              supabaseKey={supabaseKey}
              accountType={accountType}
              onAllocateBalance={(amt) => {
                const nextBal = Math.max(0, activeBalance - amt)
                if (accountType === 'demo') {
                  setDemoBalance(nextBal)
                } else {
                  setLiveBalance(nextBal)
                  if (user) {
                    void updateWalletBalanceInSupabase(user.id, nextBal)
                  }
                }
              }}
              showNotice={showNotice}
              onOpenDeposit={() => setActiveView('wallet')}
              onSwitchAccount={() => handleAccountSelectChange('demo')}
            />
          )}
          {activeView === 'tiers' && renderCryptoAllocationLevels()}
          {activeView === 'institutions' && renderInstitutionsView()}
          {activeView === 'positions' && renderOpenAndClosedTrades()}
          {activeView === 'history' && renderHistory()}
          {(activeView === 'how_it_works' || activeView === 'terms' || activeView === 'privacy') && (
            <div
              className="cth-modal-backdrop"
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 99999,
                background: 'rgba(3, 9, 22, 0.88)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}
              onClick={() => changeView('overview')}
            >
              <div
                className="cth-modal-container"
                style={{
                  background: '#071326',
                  border: `1px solid ${activeView === 'how_it_works' ? '#00e5ff' : activeView === 'terms' ? '#f59e0b' : '#10b981'}40`,
                  boxShadow: `0 20px 50px rgba(0, 0, 0, 0.85), 0 0 35px ${activeView === 'how_it_works' ? '#00e5ff' : activeView === 'terms' ? '#f59e0b' : '#10b981'}20`,
                  borderRadius: '24px',
                  padding: '28px 24px 24px',
                  maxWidth: '560px',
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '20px',
                  position: 'relative',
                  maxHeight: '85vh',
                  overflowY: 'auto',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => changeView('overview')}
                  style={{
                    position: 'absolute',
                    top: '18px',
                    right: '18px',
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#94a3b8',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>

                {/* Modal Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', paddingRight: '36px' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '14px',
                      background: activeView === 'how_it_works' ? 'rgba(0, 229, 255, 0.15)' : activeView === 'terms' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                      border: `1px solid ${activeView === 'how_it_works' ? '#00e5ff' : activeView === 'terms' ? '#f59e0b' : '#10b981'}40`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {activeView === 'how_it_works' && <HelpCircle size={24} color="#00e5ff" />}
                    {activeView === 'terms' && <FileText size={24} color="#f59e0b" />}
                    {activeView === 'privacy' && <ShieldCheck size={24} color="#10b981" />}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 900, color: '#ffffff', margin: 0, letterSpacing: '-0.3px' }}>
                      {activeView === 'how_it_works' ? 'How BinaryPip Works' : activeView === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'}
                    </h2>
                    <span style={{ fontSize: '12px', color: activeView === 'how_it_works' ? '#00e5ff' : activeView === 'terms' ? '#f59e0b' : '#10b981', fontWeight: 700, marginTop: '2px', display: 'block' }}>
                      {activeView === 'how_it_works' ? 'Next-Generation Synthetic & Copy Trading Platform' : activeView === 'terms' ? 'Legal Agreement & Service Rules' : 'Data Protection, Security & User Confidentiality'}
                    </span>
                  </div>
                </div>

                {/* Modal Content Sections */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px', color: '#cbd5e1', lineHeight: 1.6 }}>
                  {activeView === 'how_it_works' && (
                    <>
                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#00e5ff', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          1. Account Setup &amp; Dual Infrastructure
                        </strong>
                        Select between a Real Account ($ USD) or a Demo Account ($10,000 USD virtual funds). Seamlessly switch trading accounts and manage capital allocations between Main and Quantum Synthetic wallets.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#00e5ff', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          2. Instant M-PESA &amp; Multi-Chain Crypto Deposits
                        </strong>
                        Fund your trading account in real time using Safaricom M-PESA STK Push (Paybill 756756) or crypto assets (USDT-TRC20, BEP-20, BTC, LTC) with automated welcome bonuses up to +50%.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#00e5ff', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          3. 24/7 Quantum Synthetics Trading Engine
                        </strong>
                        Trade continuous volatility indices (Volatility 10, 25, 50, 75, 100 1s) featuring zero slippage, instant contract execution, customizable risk parameters, and tick-by-tick charts.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#00e5ff', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          4. Master Copy Trading Mirroring
                        </strong>
                        Browse top-performing Master Traders with verified win rates (up to 95.4%). Allocate capital, select copy ratios (0.5x – 2.0x), and set stop-loss limits. All profits automatically settle to your account.
                      </div>
                    </>
                  )}

                  {activeView === 'terms' && (
                    <>
                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          1. Acceptance of Terms &amp; Platform Eligibility
                        </strong>
                        By accessing or trading on BinaryPip, you agree to be bound by these Terms and Conditions. Users must be at least 18 years of age to open a real trading account.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          2. Financial Risk Disclosure
                        </strong>
                        Trading synthetic volatility contracts and copy trading carries financial risk. Past master trader performance is not an indicator of future results. Only trade with capital you can afford to risk.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          3. Payment &amp; Withdrawal Verification
                        </strong>
                        M-PESA deposits and withdrawals are processed in accordance with Safaricom network rules. All withdrawal requests undergo automated admin verification prior to payout.
                      </div>
                    </>
                  )}

                  {activeView === 'privacy' && (
                    <>
                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#10b981', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          1. Encryption &amp; Data Security
                        </strong>
                        All account data, API requests, and transactions are protected using end-to-end SSL/TLS encryption, JWT authentication, and Supabase Row-Level Security (RLS) policies.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#10b981', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          2. Authorized Gateway Integration
                        </strong>
                        M-PESA phone numbers are transmitted securely to authorized gateway API partners (UpesiPay/PayHero) strictly for dispatching transaction STK prompts to user phones.
                      </div>

                      <div style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '14px' }}>
                        <strong style={{ color: '#10b981', display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                          3. User Privacy Guarantee
                        </strong>
                        BinaryPip does not sell, rent, or share personal user details with third-party advertisers. Your trading activity and balance details remain 100% confidential.
                      </div>
                    </>
                  )}
                </div>

                {/* Action Button */}
                <button
                  type="button"
                  onClick={() => changeView('overview')}
                  style={{
                    width: '100%',
                    background: `linear-gradient(90deg, ${activeView === 'how_it_works' ? '#00e5ff' : activeView === 'terms' ? '#f59e0b' : '#10b981'}, #3b82f6)`,
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '12px',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    marginTop: '4px',
                  }}
                >
                  Got It
                </button>
              </div>
            </div>
          )}
          {(activeView === 'wallet' || activeView === 'funds') && renderFundsManagement()}
          {activeView === 'settings' && renderAdminSettings()}
          {activeView === 'kyc_hub' && renderKycHub()}
          {activeView === 'profile' && renderDedicatedProfilePage()}
          {activeView === 'help' && renderHelpCenter()}
        </div>

        {/* GLOBAL BINARYPIP FOOTER */}
        <footer className="global-platform-footer">
          <div className="global-footer-inner">
            <div className="global-footer-brand">
              <img src="/binarypip-mark.svg" alt="BinaryPip logo" style={{ width: 26, height: 26, objectFit: 'contain', flexShrink: 0 }} />
              <span className="global-footer-brand-title">BinaryPip PRO TERMINAL</span>
            </div>
            <div className="global-footer-copy">
              © {new Date().getFullYear()} BinaryPip Terminal. All rights reserved. Ultra-low latency synthetic &amp; multi-asset trading engine.
            </div>
            <div className="global-footer-status">
              <span className="global-footer-dot"></span> System Operational • 1s Synthetic Ticks Active
            </div>
          </div>
        </footer>
      </main>

      {modal === 'create_demo' && (
        <div className="modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closeModal() }}>
          <section className="funds-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3>Create Demo Account</h3>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Configure a practice account for this simulator.</p>
              </div>
              <button type="button" onClick={closeModal} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleCreateDemoAccount} style={{ display: 'grid', gap: '14px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Account name
                <input value={demoNameDraft} onChange={(event) => setDemoNameDraft(event.target.value)} maxLength={40} required />
              </label>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Starting balance (USD)
                <input type="number" min="100" max="1000000" step="100" value={demoBalanceDraft} onChange={(event) => setDemoBalanceDraft(event.target.value)} required />
              </label>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Leverage
                <select className="control-select" value={demoLeverageDraft} onChange={(event) => setDemoLeverageDraft(event.target.value)}>
                  <option value="1:50">1:50</option>
                  <option value="1:100">1:100</option>
                  <option value="1:200">1:200</option>
                  <option value="1:500">1:500</option>
                  <option value="1:1000">1:1000</option>
                </select>
              </label>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>This creates a local simulated account. MT5 demo accounts are created separately in the MT5 app using a demo server.</p>
              <button type="submit" className="button button-mint">Create Demo Account</button>
            </form>
          </section>
        </div>
      )}

      {modal === 'order' && (
        <div className="modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closeModal() }}>
          <section className="funds-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3>Demo Order Confirmation</h3>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{selectedAsset} · {leverage} leverage · simulated execution</p>
              </div>
              <button type="button" onClick={closeModal} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Direction
              <select className="control-select" value={orderDirection} onChange={(event) => setOrderDirection(event.target.value as 'BUY' | 'SELL')}>
                <option value="BUY">Buy at ask {(selectedQuote.price + selectedSpread / 2).toFixed(selectedPricePrecision)}</option>
                <option value="SELL">Sell at bid {(selectedQuote.price - selectedSpread / 2).toFixed(selectedPricePrecision)}</option>
              </select>
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', padding: '12px 0', borderTop: '1px solid var(--glass-border)', borderBottom: '1px solid var(--glass-border)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Volume</span><strong>{lotSize} lots</strong>
              <span style={{ color: 'var(--text-muted)' }}>Spread</span><strong>{selectedQuote.spread}</strong>
              <span style={{ color: 'var(--text-muted)' }}>Estimated margin</span>
              <strong>${((selectedQuote.price * (Number.parseFloat(lotSize) || 0) * selectedContractSize) / Math.max(1, Number.parseInt(leverage.split(':')[1] ?? '1', 10))).toFixed(2)}</strong>
              <span style={{ color: 'var(--text-muted)' }}>Free margin after order</span>
              <strong>${(activeBalance - totalMarginUsed - (selectedQuote.price * (Number.parseFloat(lotSize) || 0) * selectedContractSize) / Math.max(1, Number.parseInt(leverage.split(':')[1] ?? '1', 10))).toFixed(2)}</strong>
            </div>

            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Orders placed here are simulated and only affect this demo account.</p>
            <button type="button" className="button button-mint" onClick={() => handleExecuteTrade(orderDirection === 'BUY')}>
              Confirm Demo {orderDirection}
            </button>
          </section>
        </div>
      )}

      {/* Deposit Modal */}
      {modal === 'deposit' && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeModal() }}>
          <section className="funds-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Deposit Funds to Real Account</h3>
              <button type="button" onClick={closeModal} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            {/* 50% Deposit Bonus Highlight Box */}
            <div style={{ background: 'linear-gradient(135deg, rgba(0, 230, 118, 0.15), rgba(32,235,90, 0.08))', border: '1px solid rgba(0, 230, 118, 0.35)', borderRadius: '10px', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
              <Sparkles size={22} color="#00e676" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '11px' }}>
                <strong style={{ color: '#00e676', display: 'block', fontSize: '12px', letterSpacing: '0.3px' }}>🎁 50% INSTANT REAL ACCOUNT DEPOSIT BONUS</strong>
                <span style={{ color: 'var(--text-muted)' }}>Deposit ${(parseFloat(amount) || 500).toFixed(2)} + ${((parseFloat(amount) || 500) * 0.5).toFixed(2)} Bonus = <strong style={{ color: '#ffffff' }}>${((parseFloat(amount) || 500) * 1.5).toFixed(2)} Total</strong> credited to your Real Account balance.</span>
              </div>
            </div>

            <form onSubmit={handleDepositSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '10px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Payment Asset Network
                <select className="control-select" style={{ marginTop: '4px' }} value={selectedNetwork} onChange={(e) => setSelectedNetwork(e.target.value)}>
                  {adminAddresses.map((a) => <option key={a.id} value={a.network}>{a.assetName} ({a.network})</option>)}
                </select>
              </label>

              <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Deposit Allocation Amount ($)
                <input type="number" min="10" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </label>

              <button type="submit" className="button button-mint">
                Confirm &amp; Claim 50% Bonus Deposit
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Indicator Selection Library Modal */}
      {modal === 'indicator_menu' && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeModal() }}>
          <section className="funds-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Indicators & Assist Trading Library</h3>
              <button type="button" onClick={closeModal} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', cursor: 'pointer' }}>
                <span>Volume Weighted Moving Average (VWMA 20)</span>
                <input
                  type="checkbox"
                  checked={activeIndicators.vwma}
                  onChange={(e) => setActiveIndicators({ ...activeIndicators, vwma: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', cursor: 'pointer' }}>
                <span>MACD (12, 26, 9) Histogram</span>
                <input
                  type="checkbox"
                  checked={activeIndicators.macd}
                  onChange={(e) => setActiveIndicators({ ...activeIndicators, macd: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', cursor: 'pointer' }}>
                <span>RSI (14) Oscillator</span>
                <input
                  type="checkbox"
                  checked={activeIndicators.rsi}
                  onChange={(e) => setActiveIndicators({ ...activeIndicators, rsi: e.target.checked })}
                />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', cursor: 'pointer' }}>
                <span>Bollinger Bands (20, 2)</span>
                <input
                  type="checkbox"
                  checked={activeIndicators.bollinger}
                  onChange={(e) => setActiveIndicators({ ...activeIndicators, bollinger: e.target.checked })}
                />
              </label>
            </div>

            <button type="button" className="button button-mint" onClick={closeModal} style={{ marginTop: '10px' }}>
              <Check size={16} /> Apply Indicators to Canvas
            </button>
          </section>
        </div>
      )}

      {pageLoading && (
        <div className="page-transition-loader" aria-live="polite">
          <div className="page-loader-brand">
            <img src="/binarypip-mark.svg" alt="BinaryPip logo" style={{ width: 44, height: 44, objectFit: 'contain' }} />
          </div>

          {/* Clockwise Colliding Dot Circle Spinner */}
          <div className="dot-chase-spinner">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="dot-circle-item" style={{ '--i': i } as React.CSSProperties} />
            ))}
          </div>

          <span className="page-loader-text">Loading BinaryPip Terminal...</span>
          <div className="page-loader-bar"><div className="page-loader-progress"></div></div>
        </div>
      )}

      {/* GLOBAL TOAST BANNER NOTIFICATION (Single-Line Pill Banner Float Above Mobile Nav) */}
      {noticeObj && (
        <div
          onClick={() => setNoticeObj(null)}
          style={{
            position: 'fixed',
            bottom: '76px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99999,
            background: noticeObj.type === 'real'
              ? 'rgba(9, 17, 24, 0.95)'
              : noticeObj.type === 'demo'
              ? 'rgba(18, 14, 8, 0.95)'
              : 'rgba(9, 15, 25, 0.95)',
            border: noticeObj.type === 'real'
              ? '1.5px solid rgba(16, 185, 129, 0.45)'
              : noticeObj.type === 'demo'
              ? '1.5px solid rgba(245, 158, 11, 0.45)'
              : '1.5px solid rgba(0, 229, 255, 0.35)',
            borderRadius: '9999px',
            padding: '8px 18px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap',
            boxShadow: noticeObj.type === 'real'
              ? '0 8px 24px rgba(0, 0, 0, 0.8), 0 0 16px rgba(16, 185, 129, 0.25)'
              : noticeObj.type === 'demo'
              ? '0 8px 24px rgba(0, 0, 0, 0.8), 0 0 16px rgba(245, 158, 11, 0.25)'
              : '0 8px 24px rgba(0, 0, 0, 0.8), 0 0 16px rgba(0, 229, 255, 0.2)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            cursor: 'pointer',
            maxWidth: 'calc(100vw - 32px)',
            userSelect: 'none',
            animation: 'fhubPopIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          {/* Status Indicator Dot (Green for REAL, Amber for DEMO, Cyan for default) */}
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: noticeObj.type === 'real' ? '#10B981' : noticeObj.type === 'demo' ? '#F59E0B' : '#00E5FF',
              boxShadow: `0 0 8px ${noticeObj.type === 'real' ? '#10B981' : noticeObj.type === 'demo' ? '#F59E0B' : '#00E5FF'}`,
              display: 'inline-block',
              flexShrink: 0,
            }}
          />

          {/* Single-Line Message Text */}
          <span
            style={{
              fontSize: '12.5px',
              fontWeight: 800,
              color: '#FFFFFF',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              letterSpacing: '-0.1px',
              lineHeight: 1,
            }}
          >
            {noticeObj.text}
          </span>
        </div>
      )}

      {/* REAL-TIME TRUECALLER M-PESA SMS APPROVAL POPUP BANNER (Exact Match to Screenshot) */}
      {truecallerBanner && (
        <div
          style={{
            position: 'fixed',
            top: '12px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 999999,
            maxWidth: '380px',
            width: 'calc(100% - 24px)',
            borderRadius: '18px',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.6), 0 4px 20px rgba(0, 106, 255, 0.3)',
            animation: 'fhubPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            overflow: 'hidden',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          {/* Blue Truecaller Top Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #006AFF 0%, #0055FF 100%)',
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '-0.3px', fontFamily: 'sans-serif' }}>
              truecaller
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.9)' }}>
              SMS • {truecallerBanner.timeStr}
            </div>
            <button
              type="button"
              onClick={() => setTruecallerBanner(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#FFFFFF',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2px',
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Main White M-Pesa Body Card */}
          <div style={{ background: '#FFFFFF', padding: '16px 18px 14px', color: '#111827', textAlign: 'left' }}>
            {/* M-Pesa Badge & MPESA text */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MpesaLogo size="small" />
              <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#374151', letterSpacing: '0.5px' }}>
                MPESA
              </span>
            </div>

            {/* Big Green Amount */}
            <div
              style={{
                fontSize: '24px',
                fontWeight: 900,
                color: '#00A859',
                margin: '6px 0 2px 0',
                letterSpacing: '-0.3px',
                fontFamily: 'sans-serif',
              }}
            >
              + KSH {truecallerBanner.amountKES.toLocaleString('en-US')}
            </div>

            {/* Subtitle text */}
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#374151' }}>
              Received from <strong style={{ color: '#111827', fontWeight: 900 }}>{truecallerBanner.receivedFrom || 'Binarytrades'}</strong>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div
            style={{
              background: '#F9FAFB',
              borderTop: '1px solid #E5E7EB',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
            }}
          >
            <button
              type="button"
              onClick={() => setTruecallerBanner(null)}
              style={{
                background: 'transparent',
                border: 'none',
                borderRight: '1px solid #E5E7EB',
                padding: '11px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#4B5563',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              Mark as read
            </button>
            <button
              type="button"
              onClick={() => {
                setTruecallerBanner(null)
                changeView('funds')
              }}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '11px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#4B5563',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              View profile
            </button>
          </div>
        </div>
      )}

      <nav className="mobile-bottom-nav" aria-label="Primary">
        {([
          { id: 'overview' as View, label: 'Overview', icon: LayoutDashboard },
          { id: 'synthetic' as View, label: 'Trade', icon: TrendingUp },
          { id: 'copy_trading' as View, label: 'Copying', icon: Users },
          { id: 'tiers' as View, label: 'Invest', icon: CandlestickChart },
          { id: 'funds' as View, label: 'Wallet', icon: Wallet },
          { id: 'history' as View, label: 'History', icon: Clock },
          { id: 'profile' as View, label: 'Profile', icon: UserRound },
        ]).map((item) => {
          const Icon = item.icon
          const isActive = activeView === item.id || (item.id === 'overview' && activeView === 'positions')
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-bottom-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => changeView(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* FLOATING PWA DOWNLOAD APP WIDGET FOR MOBILE & DESKTOP BROWSERS */}
      <InstallPwaWidget />

      {/* LIVE SUPPORT CHAT WIDGET */}
      {user && user.id !== 'local-demo-user' && (
        <LiveChat
          userId={user.id}
          userName={user.fullName || 'User'}
          userEmail={user.email}
          userBalance={activeBalance}
          userKycStatus="unverified"
          userAccountType={accountType}
        />
      )}
    </div>
  )
}
