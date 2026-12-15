import { useState, useEffect, useRef, useCallback } from 'react'
import { MessageSquare, X, Send, Paperclip, CheckCheck, Check, Circle, Minimize2, Maximize2 } from 'lucide-react'

export type ChatMessage = {
  id: string
  sessionId: string
  sender: 'user' | 'agent'
  senderName: string
  text: string
  timestamp: number
  status: 'sent' | 'delivered' | 'read'
  attachmentName?: string
}

export type ChatSession = {
  id: string
  userId: string
  userName: string
  userEmail: string
  userBalance: number
  userKycStatus: string
  userAccountType: string
  createdAt: number
  status: 'open' | 'resolved'
  messages: ChatMessage[]
  unreadByAdmin: number
}

// Shared in-memory store simulating a real-time socket (single-tab)
const SESSION_STORE_KEY = '__exstrade_chat_sessions__'

function getSessions(): ChatSession[] {
  try { return JSON.parse(sessionStorage.getItem(SESSION_STORE_KEY) ?? '[]') }
  catch { return [] }
}

function saveSessions(sessions: ChatSession[]) {
  sessionStorage.setItem(SESSION_STORE_KEY, JSON.stringify(sessions))
}

export function getSessionsForAdmin(): ChatSession[] { return getSessions() }

export function sendAdminReply(sessionId: string, text: string, agentName: string) {
  const sessions = getSessions()
  const session = sessions.find(s => s.id === sessionId)
  if (!session) return
  const msg: ChatMessage = {
    id: `msg-${Date.now()}-${Math.random()}`,
    sessionId,
    sender: 'agent',
    senderName: agentName,
    text,
    timestamp: Date.now(),
    status: 'delivered',
  }
  session.messages.push(msg)
  saveSessions(sessions)
}

// ── Smart Knowledge-Base Support Response Generator ──────────────────────────

function generateSmartSupportResponse(
  userMessage: string,
  userName: string,
  userBalance: number,
  userKycStatus: string,
  accountType: string
): string {
  const query = userMessage.toLowerCase().trim()
  const firstName = userName.split(' ')[0] || 'Trader'

  // 1. Greetings
  if (/^(hi|hello|hey|greetings|good morning|good afternoon|good evening|sup|hujambo|habari|yo)\b/i.test(query)) {
    return `Hello ${firstName}! 👋 Welcome to BinaryPip Support.\n\nHow can I assist you with your account, M-Pesa deposits, withdrawals, or trading today?`
  }

  // 2. Deposits & M-Pesa & Crypto & Bonuses
  if (query.includes('deposit') || query.includes('mpesa') || query.includes('stk') || query.includes('paybill') || query.includes('kes') || query.includes('bonus') || query.includes('fund') || query.includes('top up')) {
    if (query.includes('mpesa') || query.includes('stk') || query.includes('kes') || query.includes('phone') || query.includes('paybill')) {
      return `📱 **M-Pesa STK Push Deposit Guide:**\n\n1. Go to **Wallet & Treasury → Deposit**\n2. Select **M-Pesa Instant**\n3. Enter your phone number (07XX XXX XXX) & amount (Min KES 130)\n4. Tap **TRIGGER M-PESA STK PUSH**\n5. Enter your M-Pesa PIN on your phone screen.\n\n🎁 You will automatically receive an instant **+50% Welcome Bonus** credited to your Real Account balance!`
    }
    if (query.includes('crypto') || query.includes('usdt') || query.includes('btc') || query.includes('trc20')) {
      return `₿ **Crypto Deposit Guide:**\n\n1. Open **Wallet & Treasury → Deposit**\n2. Select your asset network (USDT-TRC20, BTC, ETH, etc.)\n3. Copy our official deposit receiving address\n4. Send funds & paste your TxHash / upload payment proof screenshot.\n\nYour account will be credited as soon as network confirmations complete!`
    }
    return `To fund your account:\n\n- **M-Pesa Instant:** Minimum KES 130 (+50% Bonus!)\n- **Crypto (USDT/BTC):** Minimum $1 USD\n\nNavigate to **Wallet & Treasury** on your main navigation bar to deposit now.`
  }

  // 3. Withdrawals & Payouts & Bank Wire
  if (query.includes('withdraw') || query.includes('withdrawal') || query.includes('payout') || query.includes('cash out') || query.includes('bank wire') || query.includes('transfer money')) {
    return `💸 **Withdrawal Guidelines:**\n\n1. Go to **Wallet & Treasury → Withdraw**\n2. Select your withdrawal gateway (M-Pesa, USDT-TRC20, BTC, ETH, or Bank Wire)\n3. Enter your destination account details & amount (Minimum $100.00 USD)\n4. Click **WITHDRAW**\n\nYour request enters the **Allocation Stage (Pending Transfer)** and will be transferred to your account promptly.`
  }

  // 4. Demo Account / Resetting Balance
  if (query.includes('demo') || query.includes('practice') || query.includes('reset') || query.includes('virtual')) {
    return `🟡 **Demo Account Information:**\n\nYou can switch between **REAL** and **DEMO** mode using the account selector in the top header bar. To reset your Demo practice balance back to $10,000 USD, tap the **Reset Demo** button near the top of your screen.`
  }

  // 5. Verification / KYC / Facial Scan / Documents
  if (query.includes('kyc') || query.includes('verify') || query.includes('verification') || query.includes('document') || query.includes('passport') || query.includes('id') || query.includes('scan')) {
    const kycState = userKycStatus ? userKycStatus.toUpperCase() : 'PENDING'
    return `🛡️ **Identity Verification (KYC):**\n\nYour current KYC Status: **${kycState}**\n\nTo complete verification:\n1. Open **Profile → Identity Verification**\n2. Upload your National ID, Passport, or Driver's License\n3. Complete the 3D Facial Scan\n\nDocument reviews are completed within 30 minutes during business hours.`
  }

  // 6. Trading, PnL, AI Scanner, Copy Trading
  if (query.includes('trade') || query.includes('buy') || query.includes('sell') || query.includes('synthetic') || query.includes('copy') || query.includes('ai') || query.includes('scanner') || query.includes('signal') || query.includes('leverage')) {
    if (query.includes('ai') || query.includes('scanner') || query.includes('signal')) {
      return `🤖 **AI Market Scanner:**\n\nClick the green **AI Market Scanner** button on the trading terminal to access real-time automated signals with high confidence rates for Over/Under and Higher/Lower contract trades!`
    }
    if (query.includes('copy') || query.includes('master') || query.includes('trader')) {
      return `📊 **Copy Trading:**\n\nNavigate to **Copying** in the menu to discover top-ranked Master Traders. You can follow elite Nairobi & global traders to automatically mirror their positions in real time!`
    }
    return `📈 **Synthetic & Contract Trading:**\n\nBinaryPip offers 1-second Volatility Synthetic Indices with leverage up to 1:500. Select your direction (Higher/Lower or Over/Under), enter your lot/stake, and place your order instantly on the chart canvas.`
  }

  // 7. Security / Passkeys / Password
  if (query.includes('passkey') || query.includes('password') || query.includes('login') || query.includes('security') || query.includes('biometric')) {
    return `🔐 **Security & Passkeys:**\n\nYou can enable 1-click Biometric Fingerprint / FaceID Login under **Profile → Security & Passkeys**, or manage your credentials anytime.`
  }

  // 8. Balance / Account Overview Inquiry
  if (query.includes('balance') || query.includes('equity') || query.includes('account') || query.includes('money')) {
    const balFormatted = userBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    return `💰 **Your Account Summary:**\n\n- Account Mode: **${accountType.toUpperCase()}**\n- Balance: **$${balFormatted} USD**\n- Verification: **${(userKycStatus || 'Active').toUpperCase()}**\n\nIs there a specific transaction or wallet transfer you'd like assistance with?`
  }

  // 9. Default priority support response
  return `Thanks for reaching out, ${firstName}! I've logged your request regarding **"${userMessage.slice(0, 50)}${userMessage.length > 50 ? '...' : ''}"** with our priority support desk. Our live support team is active and reviewing your account details right now. An agent will follow up shortly!`
}

// ── User-side chat widget ────────────────────────────────────────────────────

type UserChatProps = {
  userId: string
  userName: string
  userEmail: string
  userBalance: number
  userKycStatus: string
  userAccountType: string
}

export default function LiveChat(props: UserChatProps) {
  const { userId, userName, userEmail, userBalance, userKycStatus, userAccountType } = props
  const [open, setOpen] = useState(false)
  const [minimised, setMinimised] = useState(false)
  const [text, setText] = useState('')
  const [session, setSession] = useState<ChatSession | null>(null)
  const [agentTyping, setAgentTyping] = useState(false)
  const [unread, setUnread] = useState(0)
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Quick suggestion chips
  const SUGGESTION_CHIPS = [
    '📱 M-Pesa Deposit',
    '💸 How to Withdraw',
    '🎁 50% Deposit Bonus',
    '🛡️ Account Verification',
    '🤖 AI Trading Signals',
  ]

  // Find or create session
  const getOrCreateSession = useCallback((): ChatSession => {
    const existing = getSessions().find(s => s.userId === userId && s.status === 'open')
    if (existing) return existing
    const newSession: ChatSession = {
      id: `sess-${userId}-${Date.now()}`,
      userId,
      userName,
      userEmail,
      userBalance,
      userKycStatus,
      userAccountType,
      createdAt: Date.now(),
      status: 'open',
      messages: [],
      unreadByAdmin: 0,
    }
    const sessions = getSessions()
    sessions.push(newSession)
    saveSessions(sessions)
    return newSession
  }, [userId, userName, userEmail, userBalance, userKycStatus, userAccountType])

  // Poll for new agent replies every 1.5s
  useEffect(() => {
    if (!open) return
    if (!session) {
      setSession(getOrCreateSession())
    }
    pollRef.current = setInterval(() => {
      const sessions = getSessions()
      const current = sessions.find(s => s.id === session?.id || s.userId === userId)
      if (current) {
        const prevCount = session?.messages.length ?? 0
        const newCount = current.messages.length
        if (newCount > prevCount && minimised) {
          setUnread(u => u + (newCount - prevCount))
        }
        setSession({ ...current })
      }
    }, 1500)
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [open, session, getOrCreateSession, userId, minimised])

  useEffect(() => {
    if (open && !minimised) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      setUnread(0)
    }
  }, [session?.messages.length, open, minimised])

  const sendMessage = (messageText: string, attachmentName?: string) => {
    const current = getOrCreateSession()
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sessionId: current.id,
      sender: 'user',
      senderName: userName,
      text: messageText,
      timestamp: Date.now(),
      status: 'sent',
    }
    if (attachmentName) msg.attachmentName = attachmentName
    current.messages.push(msg)
    current.unreadByAdmin += 1
    const sessions = getSessions().filter(s => s.id !== current.id)
    sessions.push(current)
    saveSessions(sessions)
    setSession({ ...current })
    setText('')

    // Mark user message as delivered after brief network delay
    setTimeout(() => {
      const s2 = getSessions().find(s => s.id === current.id)
      if (!s2) return
      const m = s2.messages.find(m => m.id === msg.id)
      if (m) m.status = 'delivered'
      const updated = [...getSessions().filter(s => s.id !== current.id), s2]
      saveSessions(updated)
      setSession({ ...s2 })
    }, 600)

    // Trigger typing indicator and generate smart contextual support reply
    setAgentTyping(true)
    setTimeout(() => {
      setAgentTyping(false)
      const smartAnswer = generateSmartSupportResponse(messageText, userName, userBalance, userKycStatus, userAccountType)
      const reply: ChatMessage = {
        id: `msg-agent-${Date.now()}`,
        sessionId: current.id,
        sender: 'agent',
        senderName: 'BinaryPip Support Agent',
        text: smartAnswer,
        timestamp: Date.now(),
        status: 'read',
      }
      const s3 = getSessions().find(s => s.id === current.id)
      if (!s3) return
      // Mark user msgs as read
      s3.messages = s3.messages.map(m => m.sender === 'user' ? { ...m, status: 'read' } : m)
      s3.messages.push(reply)
      const updated2 = [...getSessions().filter(s => s.id !== current.id), s3]
      saveSessions(updated2)
      setSession({ ...s3 })
    }, 1200 + Math.random() * 800)
  }

  const handleSend = () => {
    if (!text.trim()) return
    sendMessage(text.trim())
  }

  const handleFile = (file: File | null | undefined) => {
    if (!file) return
    sendMessage(`[Attachment: ${file.name}]`, file.name)
  }

  const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  const agentOnline = true

  return (
    <>
      {/* Floating trigger button */}
      {!open && (
        <button className="chat-fab" onClick={() => { setOpen(true); setMinimised(false); setUnread(0) }}>
          <MessageSquare size={20} />
          {unread > 0 && <span className="chat-fab-badge">{unread}</span>}
          <span className="chat-fab-label">Live Support</span>
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div className={`chat-window ${minimised ? 'chat-window-min' : ''}`}>
          {/* Header */}
          <div className="chat-header">
            <div className="chat-agent-info">
              <div className="chat-agent-avatar">S</div>
              <div>
                <strong>BinaryPip Support</strong>
                <span className={`chat-agent-status ${agentOnline ? 'chat-online' : ''}`}>
                  <Circle size={7} fill="#00e676" />
                  {agentOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
            <div className="chat-header-actions">
              <button className="chat-icon-btn" onClick={() => setMinimised(p => !p)}>
                {minimised ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
              </button>
              <button className="chat-icon-btn" onClick={() => { setOpen(false); setSession(null) }}>
                <X size={14} />
              </button>
            </div>
          </div>

          {!minimised && (
            <>
              {/* Messages */}
              <div className="chat-messages">
                {/* Welcome */}
                <div className="chat-system-msg">
                  Welcome to BinaryPip Live Support. Describe your issue or tap a topic below to get instant help.
                </div>

                {/* Quick Suggestion Chips */}
                {(session?.messages ?? []).length === 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', margin: '8px 0 12px' }}>
                    {SUGGESTION_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendMessage(chip)}
                        style={{
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          borderRadius: '16px',
                          padding: '5px 10px',
                          color: '#10B981',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {(session?.messages ?? []).map(msg => (
                  <div key={msg.id} className={`chat-bubble-wrap ${msg.sender === 'user' ? 'chat-bubble-user' : 'chat-bubble-agent'}`}>
                    <div className="chat-bubble" style={{ whiteSpace: 'pre-wrap' }}>
                      {msg.text}
                      {msg.attachmentName && (
                        <div className="chat-attachment">
                          <Paperclip size={11} /> {msg.attachmentName}
                        </div>
                      )}
                    </div>
                    <div className="chat-bubble-meta">
                      {fmtTime(msg.timestamp)}
                      {msg.sender === 'user' && (
                        <span className="chat-status-icon">
                          {msg.status === 'read' ? <CheckCheck size={12} color="#20eb5a" />
                            : msg.status === 'delivered' ? <CheckCheck size={12} />
                            : <Check size={12} />}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {agentTyping && (
                  <div className="chat-bubble-wrap chat-bubble-agent">
                    <div className="chat-bubble chat-typing">
                      <span /><span /><span />
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="chat-input-bar">
                <button className="chat-attach-btn" onClick={() => fileInputRef.current?.click()} title="Attach file">
                  <Paperclip size={15} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={e => { handleFile(e.currentTarget.files?.[0]); e.currentTarget.value = '' }}
                />
                <input
                  className="chat-text-input"
                  placeholder="Type your message…"
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                />
                <button className="chat-send-btn" onClick={handleSend} disabled={!text.trim()}>
                  <Send size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
