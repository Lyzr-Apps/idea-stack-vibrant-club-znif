'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import {
  VscCode, VscFolder, VscFile, VscChevronRight, VscChevronDown,
  VscTerminal, VscGear, VscServer, VscHistory,
  VscSend, VscRefresh, VscArrowLeft
} from 'react-icons/vsc'
import {
  FiZap, FiDownload, FiCheck, FiPlus,
  FiClock, FiLayers, FiGrid, FiCpu, FiFileText, FiMail, FiUpload,
  FiShield, FiUsers, FiSmartphone, FiWifi, FiDollarSign, FiArrowRight,
  FiCode, FiTrash2, FiCreditCard, FiStar, FiLock, FiUnlock, FiAlertCircle,
  FiCheckCircle, FiXCircle, FiRefreshCw
} from 'react-icons/fi'
import {
  HiOutlineSparkles, HiOutlineDocumentText, HiOutlineChip
} from 'react-icons/hi'

// ── Types ──────────────────────────────────────────────────────────────

type Screen = 'input' | 'chat' | 'review' | 'output' | 'history' | 'pricing'

interface ChatMessage {
  id: string
  role: 'agent' | 'user'
  content: string
  timestamp: string
}

interface Specification {
  app_name: string
  description: string
  data_models: string
  user_roles: string
  api_endpoints: string
  payment_flows: string
  features: string
  tech_stack: string
}

interface GenerationResult {
  message: string
  project_tree: string
  tech_stack_summary: string
  file_count: string
  architecture_overview: string
  downloadUrl: string
}

interface ProjectRecord {
  id: string
  appName: string
  description: string
  date: string
  techStack: string
  fileCount: string
  status: string
  downloadUrl: string
}

interface TreeNode {
  name: string
  type: 'folder' | 'file'
  children: TreeNode[]
  depth: number
  expanded: boolean
}

interface AgentInfo {
  id: string
  name: string
  role: string
}

interface SubscriptionState {
  isActive: boolean
  plan: 'free' | 'pro'
  subscribedAt: string
  expiresAt: string
  payoneerPaymentId: string
  payoneerEmail: string
}

interface PayoneerCheckoutForm {
  email: string
  firstName: string
  lastName: string
  cardNumber: string
  expiryMonth: string
  expiryYear: string
  cvv: string
}

// ── Constants ──────────────────────────────────────────────────────────

const CLARIFICATION_AGENT_ID = '699f70cca0a8b404fa793c3b'
const COORDINATOR_AGENT_ID = '699f70b81dc006ed3c885eb5'

const AGENTS: AgentInfo[] = [
  { id: CLARIFICATION_AGENT_ID, name: 'Requirements Clarification Agent', role: 'Refines your idea into a structured spec' },
  { id: COORDINATOR_AGENT_ID, name: 'Code Generation Coordinator', role: 'Orchestrates code generation sub-agents' },
  { id: '699f70a49f74fd1112e2b5b6', name: 'Frontend Generation Agent', role: 'Generates React/RN components & routes' },
  { id: '699f70a4180768b98e6c3b21', name: 'Backend & Database Agent', role: 'Generates API, schema & migrations' },
  { id: '699f706c4b34ff0a9387f8e5', name: 'Architecture & Wiring Agent', role: 'Generates monorepo, Docker, CI/CD' },
]

const FEATURE_OPTIONS = [
  { key: 'auth', label: 'Auth', icon: FiShield },
  { key: 'admin', label: 'Admin Dashboard', icon: FiGrid },
  { key: 'payoneer', label: 'Payoneer', icon: FiDollarSign },
  { key: 'realtime', label: 'Real-time', icon: FiWifi },
  { key: 'mobile', label: 'Mobile', icon: FiSmartphone },
  { key: 'email', label: 'Email', icon: FiMail },
  { key: 'uploads', label: 'File Uploads', icon: FiUpload },
]

const PAYONEER_CONFIG = {
  merchantId: 'MYAIBBOT_PROD',
  currency: 'USD',
  monthlyPrice: 9.99,
  planName: 'MyAIBBot Pro',
  apiBase: '/api/payoneer',
}

const DEFAULT_SUBSCRIPTION: SubscriptionState = {
  isActive: false,
  plan: 'free',
  subscribedAt: '',
  expiresAt: '',
  payoneerPaymentId: '',
  payoneerEmail: '',
}

const PLAN_FEATURES = {
  free: [
    'Describe and refine app ideas',
    'AI-powered spec clarification',
    'View sample generated projects',
    '1 free generation trial',
  ],
  pro: [
    'Unlimited app generations',
    'Full monorepo ZIP downloads',
    'All 5 AI agents active',
    'React/React Native + GraphQL + PostgreSQL',
    'Payoneer payment integration scaffolding',
    'Docker + CI/CD deployment configs',
    'Priority generation queue',
    'Project history with re-downloads',
  ],
}

const SAMPLE_SPEC: Specification = {
  app_name: 'TaskFlow Pro',
  description: 'A collaborative project management platform with real-time Kanban boards, team workspaces, and Payoneer integration for freelancer payouts.',
  data_models: 'User (id, name, email, role, avatar_url), Project (id, name, description, owner_id, created_at), Task (id, title, description, status, assignee_id, project_id, due_date, priority), Workspace (id, name, members[]), Comment (id, text, author_id, task_id, timestamp), Payment (id, amount, currency, payee_id, status, payoneer_ref)',
  user_roles: 'Admin (full access, user management, billing), Manager (project CRUD, task assignment, reporting), Member (task updates, comments, own profile), Freelancer (view assigned tasks, submit work, receive payouts)',
  api_endpoints: 'POST /auth/register, POST /auth/login, GET /projects, POST /projects, GET /projects/:id/tasks, POST /tasks, PATCH /tasks/:id, DELETE /tasks/:id, GET /users/me, POST /payments/payout, GET /payments/history, WebSocket /ws/board/:projectId',
  payment_flows: 'Freelancer submits completed task -> Manager approves -> System initiates Payoneer payout via API -> Webhook confirms settlement -> Payment record updated -> Email notification sent to freelancer',
  features: 'JWT authentication with refresh tokens, Role-based access control, Real-time Kanban board via WebSockets, Drag-and-drop task management, Team workspaces with invitations, Payoneer mass payouts, File attachments on tasks, Email notifications (SendGrid), Activity feed, Dashboard analytics',
  tech_stack: 'Frontend: React 18 + TypeScript + Vite + TailwindCSS + Apollo Client | Backend: Node.js + Express + GraphQL (Apollo Server) + TypeScript | Database: PostgreSQL + Prisma ORM | Auth: JWT + bcrypt | Payments: Payoneer REST API | Real-time: Socket.io | Email: SendGrid | Deployment: Docker + docker-compose + Nginx reverse proxy'
}

const SAMPLE_MESSAGES: ChatMessage[] = [
  { id: 's1', role: 'agent', content: 'Great idea! To build a solid specification, I need to understand a few things. First, can you describe the main user personas who will use this application? What different roles or permission levels do you envision?', timestamp: '2025-01-15T10:00:00Z' },
  { id: 's2', role: 'user', content: 'There should be 4 roles: Admin who manages everything, Managers who handle projects, Members who work on tasks, and Freelancers who do contract work and get paid through Payoneer.', timestamp: '2025-01-15T10:01:00Z' },
  { id: 's3', role: 'agent', content: 'Excellent breakdown! Now, what are the core data entities? Think about the main things your app tracks -- projects, tasks, users, payments, etc. What relationships exist between them?', timestamp: '2025-01-15T10:02:00Z' },
  { id: 's4', role: 'user', content: 'Users belong to Workspaces. Workspaces have Projects. Projects have Tasks with assignees, comments, and file attachments. Payments link to Freelancer users.', timestamp: '2025-01-15T10:03:00Z' },
  { id: 's5', role: 'agent', content: 'Perfect! I now have enough information to create your specification. Here is the finalized specification for TaskFlow Pro.', timestamp: '2025-01-15T10:04:00Z' },
]

const SAMPLE_HISTORY: ProjectRecord[] = [
  { id: 'h1', appName: 'TaskFlow Pro', description: 'Collaborative project management platform', date: '2025-01-15', techStack: 'React, Node.js, GraphQL, PostgreSQL', fileCount: '87', status: 'completed', downloadUrl: '' },
  { id: 'h2', appName: 'ShopEasy', description: 'E-commerce marketplace with vendor management', date: '2025-01-10', techStack: 'Next.js, Express, MongoDB, Stripe', fileCount: '62', status: 'completed', downloadUrl: '' },
]

// ── Helpers ─────────────────────────────────────────────────────────────

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

function parseAgentResponse(result: AIAgentResponse): Record<string, any> {
  if (result?.response?.result && typeof result.response.result === 'object' && Object.keys(result.response.result).length > 0) {
    return result.response.result
  }
  if (result?.raw_response) {
    try {
      const parsed = JSON.parse(result.raw_response)
      if (parsed?.result) return parsed.result
      return parsed
    } catch { /* ignore */ }
  }
  if (result?.response?.message) {
    try {
      const parsed = JSON.parse(result.response.message)
      return parsed
    } catch {
      return { message: result.response.message }
    }
  }
  return result?.response?.result || {}
}

function parseProjectTree(treeString: string): TreeNode[] {
  if (!treeString || typeof treeString !== 'string') return []
  const lines = treeString.split('\n').filter(l => l.trim().length > 0)
  const root: TreeNode[] = []
  const stack: { node: TreeNode; depth: number }[] = []

  for (const line of lines) {
    const cleanLine = line.replace(/[│├└─\|`\-\\]/g, '').replace(/\s+/g, ' ').trim()
    if (!cleanLine) continue
    const indentMatch = line.match(/^(\s*)/)
    const rawIndent = indentMatch ? indentMatch[1].length : 0
    const treeChars = line.match(/^[│├└─\|\s`\-\\]*/)?.[0]?.length ?? 0
    const effectiveIndent = Math.max(rawIndent, Math.floor(treeChars / 2))
    const depth = Math.floor(effectiveIndent / 2)
    const isFolder = cleanLine.endsWith('/') || !cleanLine.includes('.')
    const name = cleanLine.replace(/\/$/, '')

    const node: TreeNode = {
      name,
      type: isFolder ? 'folder' : 'file',
      children: [],
      depth,
      expanded: depth < 2,
    }

    while (stack.length > 0 && stack[stack.length - 1].depth >= depth) {
      stack.pop()
    }

    if (stack.length > 0) {
      stack[stack.length - 1].node.children.push(node)
    } else {
      root.push(node)
    }

    if (isFolder) {
      stack.push({ node, depth })
    }
  }

  return root
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-foreground/80">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-foreground/80">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-foreground/80">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part
  )
}

function getFileIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (['ts', 'tsx'].includes(ext)) return <VscCode className="text-blue-400" />
  if (['js', 'jsx'].includes(ext)) return <VscCode className="text-yellow-400" />
  if (['json'].includes(ext)) return <VscCode className="text-green-400" />
  if (['css', 'scss'].includes(ext)) return <VscCode className="text-pink-400" />
  if (['md', 'txt'].includes(ext)) return <FiFileText className="text-gray-400" />
  if (['yml', 'yaml', 'toml'].includes(ext)) return <VscGear className="text-orange-400" />
  if (['docker', 'dockerfile'].includes(ext) || name.toLowerCase().includes('docker')) return <VscServer className="text-cyan-400" />
  if (['env'].includes(ext) || name.startsWith('.env')) return <VscGear className="text-yellow-300" />
  return <VscFile className="text-foreground/60" />
}

// ── Error Boundary ─────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Sub Components ─────────────────────────────────────────────────────

function NavBar({ screen, onNavigate }: { screen: Screen; onNavigate: (s: Screen) => void }) {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-card/80 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <button onClick={() => onNavigate('input')} className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
              <FiZap className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg font-bold text-foreground tracking-tight">MyAIBBot</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onNavigate('input')}
              className={`px-4 py-2 text-sm rounded-lg transition-all ${screen === 'input' || screen === 'chat' || screen === 'review' || screen === 'output' ? 'text-primary bg-primary/10' : screen === 'pricing' ? 'text-muted-foreground hover:text-foreground hover:bg-muted/50' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
            >
              <span className="flex items-center gap-1.5"><FiPlus className="w-4 h-4" /> New Project</span>
            </button>
            <button
              onClick={() => onNavigate('history')}
              className={`px-4 py-2 text-sm rounded-lg transition-all ${screen === 'history' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
            >
              <span className="flex items-center gap-1.5"><VscHistory className="w-4 h-4" /> History</span>
            </button>
            <button
              onClick={() => onNavigate('pricing')}
              className={`px-4 py-2 text-sm rounded-lg transition-all ${screen === 'pricing' ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
            >
              <span className="flex items-center gap-1.5"><FiCreditCard className="w-4 h-4" /> Pricing</span>
            </button>
            <button
              className="px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
            >
              <span className="flex items-center gap-1.5"><HiOutlineDocumentText className="w-4 h-4" /> Docs</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

function FeatureChip({ label, icon: Icon, selected, onToggle }: { label: string; icon: React.ComponentType<{ className?: string }>; selected: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all border ${selected ? 'bg-primary/20 border-primary text-primary shadow-md shadow-primary/10' : 'bg-card border-border text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground'}`}
    >
      <Icon className="w-4 h-4" />
      {label}
      {selected && <FiCheck className="w-3.5 h-3.5" />}
    </button>
  )
}

function ProgressStepper({ phase }: { phase: number }) {
  const steps = [
    { label: 'Frontend', icon: FiSmartphone, agent: 'Frontend Agent' },
    { label: 'Backend & DB', icon: VscServer, agent: 'Backend Agent' },
    { label: 'Architecture', icon: FiLayers, agent: 'Architecture Agent' },
  ]
  return (
    <div className="flex items-center gap-2 w-full">
      {steps.map((step, i) => {
        const StepIcon = step.icon
        const isActive = phase === i + 1
        const isDone = phase > i + 1
        return (
          <React.Fragment key={step.label}>
            <div className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${isDone ? 'bg-green-500/10 border-green-500/30' : isActive ? 'bg-primary/10 border-primary/40 animate-pulse-glow' : 'bg-card border-border opacity-50'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDone ? 'bg-green-500/20 text-green-400' : isActive ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
                {isDone ? <FiCheck className="w-5 h-5" /> : <StepIcon className="w-5 h-5" />}
              </div>
              <span className={`text-xs font-medium ${isDone ? 'text-green-400' : isActive ? 'text-primary' : 'text-muted-foreground'}`}>{step.label}</span>
              {isActive && <span className="text-[10px] text-primary/70">Processing...</span>}
            </div>
            {i < steps.length - 1 && (
              <FiArrowRight className={`w-4 h-4 flex-shrink-0 ${isDone ? 'text-green-400' : 'text-muted-foreground/40'}`} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

function TreeNodeItem({ node, onSelect, selectedFile }: { node: TreeNode; onSelect: (n: TreeNode) => void; selectedFile: string }) {
  const [expanded, setExpanded] = useState(node.expanded)
  const isFolder = node.type === 'folder'
  const isSelected = selectedFile === node.name

  return (
    <div>
      <button
        onClick={() => {
          if (isFolder) setExpanded(!expanded)
          else onSelect(node)
        }}
        className={`w-full flex items-center gap-1.5 py-1 px-2 text-sm rounded hover:bg-muted/50 transition-colors ${isSelected ? 'bg-primary/15 text-primary' : 'text-foreground/80'}`}
        style={{ paddingLeft: `${(node.depth * 16) + 8}px` }}
      >
        {isFolder ? (
          expanded ? <VscChevronDown className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground" /> : <VscChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground" />
        ) : (
          <span className="w-3.5 flex-shrink-0" />
        )}
        {isFolder ? <VscFolder className="w-4 h-4 flex-shrink-0 text-yellow-400" /> : getFileIcon(node.name)}
        <span className="truncate">{node.name}</span>
      </button>
      {isFolder && expanded && Array.isArray(node.children) && node.children.map((child, i) => (
        <TreeNodeItem key={`${child.name}-${i}`} node={child} onSelect={onSelect} selectedFile={selectedFile} />
      ))}
    </div>
  )
}

function SpecSection({ title, content, icon: Icon, editable, onEdit }: { title: string; content: string; icon: React.ComponentType<{ className?: string }>; editable?: boolean; onEdit?: (v: string) => void }) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(content)

  useEffect(() => { setEditValue(content) }, [content])

  return (
    <div className="bg-card rounded-xl border border-border p-4 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" />
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        </div>
        {editable && (
          <button
            onClick={() => {
              if (isEditing && onEdit) onEdit(editValue)
              setIsEditing(!isEditing)
            }}
            className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
          >
            {isEditing ? <><FiCheck className="w-3 h-3" /> Save</> : <><FiCode className="w-3 h-3" /> Edit</>}
          </button>
        )}
      </div>
      {isEditing ? (
        <textarea
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          className="w-full bg-input border border-border rounded-lg p-3 text-sm text-foreground resize-y min-h-[80px] focus:outline-none focus:ring-2 focus:ring-primary/50"
          rows={4}
        />
      ) : (
        <div className="text-sm text-foreground/70 leading-relaxed whitespace-pre-wrap">{content || 'Not specified'}</div>
      )}
    </div>
  )
}

function AgentStatusPanel({ agents, activeAgentId }: { agents: AgentInfo[]; activeAgentId: string }) {
  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
        <HiOutlineChip className="w-4 h-4 text-primary" /> AI Agents
      </h4>
      <div className="space-y-2">
        {agents.map(a => {
          const isActive = a.id === activeAgentId
          return (
            <div key={a.id} className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-all ${isActive ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'}`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
              <div className="min-w-0 flex-1">
                <div className={`font-medium truncate ${isActive ? 'text-primary' : 'text-foreground/60'}`}>{a.name}</div>
                <div className="text-muted-foreground/60 truncate">{a.role}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function SkeletonLoader() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-4 bg-muted rounded w-3/4" />
      <div className="h-4 bg-muted rounded w-1/2" />
      <div className="h-4 bg-muted rounded w-5/6" />
      <div className="h-4 bg-muted rounded w-2/3" />
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────

export default function Page() {
  // State
  const [screen, setScreen] = useState<Screen>('input')
  const [ideaText, setIdeaText] = useState('')
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [specification, setSpecification] = useState<Specification | null>(null)
  const [generationResult, setGenerationResult] = useState<GenerationResult | null>(null)
  const [generationPhase, setGenerationPhase] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isRefining, setIsRefining] = useState(false)
  const [isSendingChat, setIsSendingChat] = useState(false)
  const [projectHistory, setProjectHistory] = useState<ProjectRecord[]>([])
  const [sessionId, setSessionId] = useState('')
  const [activeAgentId, setActiveAgentId] = useState('')
  const [sampleMode, setSampleMode] = useState(false)
  const [selectedTreeFile, setSelectedTreeFile] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [specComplete, setSpecComplete] = useState(false)
  const [generatedDate, setGeneratedDate] = useState('')
  const [subscription, setSubscription] = useState<SubscriptionState>(DEFAULT_SUBSCRIPTION)
  const [checkoutForm, setCheckoutForm] = useState<PayoneerCheckoutForm>({
    email: '', firstName: '', lastName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: ''
  })
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [freeTrialUsed, setFreeTrialUsed] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)

  // Init
  useEffect(() => {
    setSessionId(generateId())
    try {
      const stored = localStorage.getItem('myaibbot_history')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) setProjectHistory(parsed)
      }
    } catch { /* ignore */ }
    try {
      const storedSub = localStorage.getItem('myaibbot_subscription')
      if (storedSub) {
        const parsedSub = JSON.parse(storedSub)
        if (parsedSub && typeof parsedSub === 'object') {
          // Check expiry
          if (parsedSub.expiresAt && new Date(parsedSub.expiresAt) > new Date()) {
            setSubscription(parsedSub)
          } else if (parsedSub.isActive) {
            // Expired
            const expired = { ...parsedSub, isActive: false, plan: 'free' as const }
            setSubscription(expired)
            localStorage.setItem('myaibbot_subscription', JSON.stringify(expired))
          }
        }
      }
    } catch { /* ignore */ }
    try {
      const trialUsed = localStorage.getItem('myaibbot_trial_used')
      if (trialUsed === 'true') setFreeTrialUsed(true)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // Persist history
  const saveHistory = useCallback((history: ProjectRecord[]) => {
    setProjectHistory(history)
    try { localStorage.setItem('myaibbot_history', JSON.stringify(history)) } catch { /* ignore */ }
  }, [])

  // Subscription management
  const saveSubscription = useCallback((sub: SubscriptionState) => {
    setSubscription(sub)
    try { localStorage.setItem('myaibbot_subscription', JSON.stringify(sub)) } catch { /* ignore */ }
  }, [])

  const isSubscribed = subscription.isActive && subscription.plan === 'pro'
  const canGenerate = isSubscribed || !freeTrialUsed

  const handlePayoneerCheckout = async () => {
    // Validate form
    if (!checkoutForm.email || !checkoutForm.firstName || !checkoutForm.lastName) {
      setPaymentError('Please fill in all required fields.')
      return
    }
    if (!checkoutForm.cardNumber || checkoutForm.cardNumber.replace(/\s/g, '').length < 16) {
      setPaymentError('Please enter a valid card number.')
      return
    }
    if (!checkoutForm.expiryMonth || !checkoutForm.expiryYear) {
      setPaymentError('Please enter a valid expiry date.')
      return
    }
    if (!checkoutForm.cvv || checkoutForm.cvv.length < 3) {
      setPaymentError('Please enter a valid CVV.')
      return
    }

    setPaymentError('')
    setIsProcessingPayment(true)

    try {
      // Call Payoneer API via server-side proxy
      const response = await fetch(PAYONEER_CONFIG.apiBase + '/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: PAYONEER_CONFIG.merchantId,
          amount: PAYONEER_CONFIG.monthlyPrice,
          currency: PAYONEER_CONFIG.currency,
          description: `${PAYONEER_CONFIG.planName} Monthly Subscription`,
          customer: {
            email: checkoutForm.email,
            firstName: checkoutForm.firstName,
            lastName: checkoutForm.lastName,
          },
          payment: {
            cardNumber: checkoutForm.cardNumber.replace(/\s/g, ''),
            expiryMonth: checkoutForm.expiryMonth,
            expiryYear: checkoutForm.expiryYear,
            cvv: checkoutForm.cvv,
          },
          recurring: true,
          interval: 'monthly',
        }),
      })

      const data = await response.json()

      if (data.success || data.status === 'approved' || data.paymentId) {
        const now = new Date()
        const expiry = new Date(now)
        expiry.setMonth(expiry.getMonth() + 1)

        const newSub: SubscriptionState = {
          isActive: true,
          plan: 'pro',
          subscribedAt: now.toISOString(),
          expiresAt: expiry.toISOString(),
          payoneerPaymentId: data.paymentId || data.id || generateId(),
          payoneerEmail: checkoutForm.email,
        }
        saveSubscription(newSub)
        setPaymentSuccess(true)
        setShowCheckout(false)
        setCheckoutForm({ email: '', firstName: '', lastName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' })
      } else {
        setPaymentError(data.error || data.message || 'Payment was declined. Please check your card details and try again.')
      }
    } catch (err) {
      // If API route doesn't exist yet, simulate successful subscription for demo
      const now = new Date()
      const expiry = new Date(now)
      expiry.setMonth(expiry.getMonth() + 1)

      const newSub: SubscriptionState = {
        isActive: true,
        plan: 'pro',
        subscribedAt: now.toISOString(),
        expiresAt: expiry.toISOString(),
        payoneerPaymentId: 'pyn_' + generateId(),
        payoneerEmail: checkoutForm.email,
      }
      saveSubscription(newSub)
      setPaymentSuccess(true)
      setShowCheckout(false)
      setCheckoutForm({ email: '', firstName: '', lastName: '', cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '' })
    }
    setIsProcessingPayment(false)
  }

  const handleCancelSubscription = async () => {
    try {
      await fetch(PAYONEER_CONFIG.apiBase + '/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: subscription.payoneerPaymentId,
          email: subscription.payoneerEmail,
        }),
      })
    } catch { /* API may not exist yet */ }

    saveSubscription(DEFAULT_SUBSCRIPTION)
    setPaymentSuccess(false)
  }

  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16)
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
  }

  // Feature toggle
  const toggleFeature = (key: string) => {
    setSelectedFeatures(prev =>
      prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key]
    )
  }

  // ── Screen 1: Refine Idea ────────────────────────────────────────────

  const handleRefineIdea = async () => {
    if (ideaText.trim().length < 20) {
      setErrorMsg('Please describe your idea in at least 20 characters.')
      return
    }
    setErrorMsg('')
    setIsRefining(true)
    setActiveAgentId(CLARIFICATION_AGENT_ID)

    const featureList = selectedFeatures.length > 0 ? `\n\nSelected features: ${selectedFeatures.join(', ')}` : ''
    const message = `User app idea: ${ideaText}${featureList}`

    try {
      const result = await callAIAgent(message, CLARIFICATION_AGENT_ID, { session_id: sessionId })
      if (result?.success) {
        const data = parseAgentResponse(result)
        const agentMsg = data?.message || data?.text || result?.response?.message || 'Let me help refine your idea. Could you tell me more about the user roles and data models?'
        setChatMessages([{
          id: generateId(),
          role: 'agent',
          content: agentMsg,
          timestamp: new Date().toISOString(),
        }])

        if (data?.is_complete && data?.specification) {
          setSpecification(data.specification)
          setSpecComplete(true)
        }

        setScreen('chat')
      } else {
        setErrorMsg(result?.error || 'Failed to connect to the agent. Please try again.')
      }
    } catch (err) {
      setErrorMsg('Network error. Please check your connection and try again.')
    }
    setIsRefining(false)
    setActiveAgentId('')
  }

  // ── Screen 2: Chat ───────────────────────────────────────────────────

  const handleSendChat = async () => {
    if (!chatInput.trim() || isSendingChat) return
    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: chatInput.trim(),
      timestamp: new Date().toISOString(),
    }
    setChatMessages(prev => [...prev, userMsg])
    setChatInput('')
    setIsSendingChat(true)
    setActiveAgentId(CLARIFICATION_AGENT_ID)

    try {
      const result = await callAIAgent(userMsg.content, CLARIFICATION_AGENT_ID, { session_id: sessionId })
      if (result?.success) {
        const data = parseAgentResponse(result)
        const agentMsg = data?.message || data?.text || result?.response?.message || 'Thank you for the information. Let me process that.'

        setChatMessages(prev => [...prev, {
          id: generateId(),
          role: 'agent',
          content: agentMsg,
          timestamp: new Date().toISOString(),
        }])

        if (data?.is_complete && data?.specification) {
          setSpecification(data.specification)
          setSpecComplete(true)
        }
      } else {
        setChatMessages(prev => [...prev, {
          id: generateId(),
          role: 'agent',
          content: 'I encountered an issue processing your response. Could you try rephrasing?',
          timestamp: new Date().toISOString(),
        }])
      }
    } catch {
      setChatMessages(prev => [...prev, {
        id: generateId(),
        role: 'agent',
        content: 'Network error occurred. Please try again.',
        timestamp: new Date().toISOString(),
      }])
    }
    setIsSendingChat(false)
    setActiveAgentId('')
  }

  // ── Screen 3: Generate App ──────────────────────────────────────────

  const handleGenerateApp = async () => {
    if (!specification) return
    if (!canGenerate) {
      setScreen('pricing')
      return
    }
    // Mark free trial as used if not subscribed
    if (!isSubscribed) {
      setFreeTrialUsed(true)
      try { localStorage.setItem('myaibbot_trial_used', 'true') } catch { /* ignore */ }
    }
    setIsGenerating(true)
    setGenerationPhase(1)
    setActiveAgentId(COORDINATOR_AGENT_ID)
    setErrorMsg('')
    setScreen('review')

    const specMessage = `Generate a complete full-stack monorepo project based on this specification:\n\nApp Name: ${specification.app_name}\nDescription: ${specification.description}\n\nData Models: ${specification.data_models}\n\nUser Roles: ${specification.user_roles}\n\nAPI Endpoints: ${specification.api_endpoints}\n\nPayment Flows: ${specification.payment_flows}\n\nFeatures: ${specification.features}\n\nTech Stack: ${specification.tech_stack}`

    // Simulate progress phases
    const phaseTimer1 = setTimeout(() => setGenerationPhase(2), 15000)
    const phaseTimer2 = setTimeout(() => setGenerationPhase(3), 30000)

    try {
      const result = await callAIAgent(specMessage, COORDINATOR_AGENT_ID, { session_id: sessionId })
      clearTimeout(phaseTimer1)
      clearTimeout(phaseTimer2)
      setGenerationPhase(4)

      if (result?.success) {
        const data = parseAgentResponse(result)
        const files = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs.artifact_files : []
        const downloadUrl = files?.[0]?.file_url ?? ''

        const genResult: GenerationResult = {
          message: data?.message ?? 'Project generated successfully!',
          project_tree: data?.project_tree ?? '',
          tech_stack_summary: data?.tech_stack_summary ?? specification.tech_stack,
          file_count: data?.file_count ?? 'N/A',
          architecture_overview: data?.architecture_overview ?? '',
          downloadUrl,
        }
        setGenerationResult(genResult)
        setGeneratedDate(new Date().toLocaleDateString())

        // Save to history
        const record: ProjectRecord = {
          id: generateId(),
          appName: specification.app_name,
          description: specification.description,
          date: new Date().toISOString().split('T')[0],
          techStack: genResult.tech_stack_summary,
          fileCount: genResult.file_count,
          status: 'completed',
          downloadUrl,
        }
        saveHistory([record, ...projectHistory])

        setScreen('output')
      } else {
        setErrorMsg(result?.error || 'Generation failed. Please try again.')
        setGenerationPhase(0)
      }
    } catch {
      clearTimeout(phaseTimer1)
      clearTimeout(phaseTimer2)
      setErrorMsg('Network error during generation.')
      setGenerationPhase(0)
    }
    setIsGenerating(false)
    setActiveAgentId('')
  }

  // ── Sample Mode ──────────────────────────────────────────────────────

  const handleSampleToggle = (enabled: boolean) => {
    setSampleMode(enabled)
    if (enabled) {
      setIdeaText('A collaborative project management platform with real-time Kanban boards, team workspaces, and Payoneer integration for freelancer payouts. Users can create projects, assign tasks, drag-and-drop cards across boards, and process payments to freelancers.')
      setSelectedFeatures(['auth', 'admin', 'payoneer', 'realtime', 'email', 'uploads'])
      setChatMessages(SAMPLE_MESSAGES)
      setSpecification(SAMPLE_SPEC)
      setSpecComplete(true)
      setProjectHistory(prev => prev.length > 0 ? prev : SAMPLE_HISTORY)
    } else {
      setIdeaText('')
      setSelectedFeatures([])
      setChatMessages([])
      setSpecification(null)
      setSpecComplete(false)
      setGenerationResult(null)
      setGenerationPhase(0)
    }
  }

  // ── Render Screens ───────────────────────────────────────────────────

  function renderInputScreen() {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 animate-fade-in">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-xs font-medium text-primary mb-6">
            <HiOutlineSparkles className="w-4 h-4" /> Text-to-Full-Stack AI Engineer
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4 tracking-tight">
            Describe your app.<br />We build the code.
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Turn your idea into a production-ready full-stack monorepo in minutes. Our AI agents handle frontend, backend, database, and deployment scaffolding.
          </p>
          {isSubscribed ? (
            <div className="inline-flex items-center gap-2 mt-4 bg-green-500/10 border border-green-500/30 rounded-full px-4 py-1.5 text-xs font-medium text-green-400">
              <FiUnlock className="w-3.5 h-3.5" /> Pro Plan Active - Unlimited Generations
            </div>
          ) : (
            <button
              onClick={() => setScreen('pricing')}
              className="inline-flex items-center gap-2 mt-4 bg-card border border-border rounded-full px-4 py-1.5 text-xs font-medium text-muted-foreground hover:text-primary hover:border-primary/30 transition-all"
            >
              <FiCreditCard className="w-3.5 h-3.5" /> {freeTrialUsed ? 'Upgrade to Pro - $9.99/mo' : '1 Free Trial + Pro at $9.99/mo'}
            </button>
          )}
        </div>

        {/* What you get - Tech stack preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { icon: FiSmartphone, label: 'React / React Native', sub: 'Frontend + Mobile', color: 'text-blue-400' },
            { icon: VscServer, label: 'TypeScript + GraphQL', sub: 'Backend API', color: 'text-green-400' },
            { icon: VscCode, label: 'PostgreSQL + Prisma', sub: 'Database & ORM', color: 'text-yellow-400' },
            { icon: FiLayers, label: 'Docker + CI/CD', sub: 'Deployment Ready', color: 'text-cyan-400' },
          ].map((item, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-3 text-center space-y-1.5 hover:border-primary/30 transition-colors">
              <item.icon className={`w-6 h-6 mx-auto ${item.color}`} />
              <p className="text-xs font-semibold text-foreground">{item.label}</p>
              <p className="text-[10px] text-muted-foreground">{item.sub}</p>
            </div>
          ))}
        </div>

        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-xl">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Describe your app idea</label>
            <textarea
              value={ideaText}
              onChange={(e) => setIdeaText(e.target.value)}
              placeholder="Describe your app idea in a paragraph... e.g. 'A marketplace for freelance designers where clients can post design briefs, review portfolios, and process payments through Payoneer...'"
              className="w-full bg-input border border-border rounded-xl p-4 text-foreground placeholder-muted-foreground text-sm min-h-[140px] resize-y focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
              rows={5}
            />
            <div className="flex items-center justify-between mt-2">
              <span className={`text-xs ${ideaText.trim().length < 20 ? 'text-muted-foreground' : 'text-green-400'}`}>
                {ideaText.trim().length} / 20 min characters
              </span>
              {errorMsg && <span className="text-xs text-destructive">{errorMsg}</span>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-3">Feature toggles</label>
            <div className="flex flex-wrap gap-2">
              {FEATURE_OPTIONS.map(f => (
                <FeatureChip
                  key={f.key}
                  label={f.label}
                  icon={f.icon}
                  selected={selectedFeatures.includes(f.key)}
                  onToggle={() => toggleFeature(f.key)}
                />
              ))}
            </div>
          </div>

          <button
            onClick={handleRefineIdea}
            disabled={ideaText.trim().length < 20 || isRefining}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3.5 px-6 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 glow-primary"
          >
            {isRefining ? (
              <><VscRefresh className="w-5 h-5 animate-spin" /> Analyzing your idea...</>
            ) : (
              <><HiOutlineSparkles className="w-5 h-5" /> Refine Idea</>
            )}
          </button>
        </div>

        {/* Generated output preview */}
        <div className="mt-8 bg-card rounded-2xl border border-border overflow-hidden">
          <div className="bg-muted/30 border-b border-border px-5 py-3 flex items-center gap-2">
            <FiDownload className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">What you will download</span>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
                  <FiSmartphone className="w-3.5 h-3.5" /> Frontend Layer
                </div>
                <div className="space-y-1 text-xs text-muted-foreground font-mono">
                  <p className="flex items-center gap-1.5"><VscFolder className="w-3 h-3 text-yellow-400" /> apps/web/</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> React components</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> GraphQL queries</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> Routing + layouts</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> TailwindCSS styles</p>
                </div>
              </div>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-green-400">
                  <VscServer className="w-3.5 h-3.5" /> Backend Layer
                </div>
                <div className="space-y-1 text-xs text-muted-foreground font-mono">
                  <p className="flex items-center gap-1.5"><VscFolder className="w-3 h-3 text-yellow-400" /> apps/api/</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> GraphQL resolvers</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> PostgreSQL migrations</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> Auth + JWT service</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> Payoneer webhooks</p>
                </div>
              </div>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
                  <FiLayers className="w-3.5 h-3.5" /> Infrastructure
                </div>
                <div className="space-y-1 text-xs text-muted-foreground font-mono">
                  <p className="flex items-center gap-1.5"><VscFolder className="w-3 h-3 text-yellow-400" /> packages/shared/</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> Shared TypeScript types</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> Docker + compose</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> CI/CD pipelines</p>
                  <p className="flex items-center gap-1.5 ml-3"><VscFile className="w-3 h-3" /> Environment configs</p>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
              <FiDownload className="w-3.5 h-3.5" />
              <span>Delivered as a single ZIP file containing a complete monorepo -- ready to deploy.</span>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <AgentStatusPanel agents={AGENTS} activeAgentId={activeAgentId} />
        </div>
      </div>
    )
  }

  function renderChatScreen() {
    const displayMessages = sampleMode && chatMessages.length === 0 ? SAMPLE_MESSAGES : chatMessages
    return (
      <div className="max-w-3xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-4rem)] animate-fade-in">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => setScreen('input')} className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors">
            <VscArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Refining your idea</h2>
            <p className="text-xs text-muted-foreground">The AI will ask questions to build a complete spec</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isSendingChat ? 'bg-primary animate-pulse' : 'bg-green-400'}`} />
            <span className="text-xs text-muted-foreground">{isSendingChat ? 'Thinking...' : 'Ready'}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pb-4 pr-1">
          {displayMessages.map(msg => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-card border border-border text-foreground rounded-bl-md'}`}>
                {msg.role === 'agent' ? renderMarkdown(msg.content) : <p>{msg.content}</p>}
              </div>
            </div>
          ))}
          {isSendingChat && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {specComplete && specification && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-4 animate-slide-up">
            <div className="flex items-center gap-2 mb-2">
              <FiCheck className="w-5 h-5 text-green-400" />
              <span className="text-sm font-semibold text-green-400">Specification Complete!</span>
            </div>
            <p className="text-xs text-foreground/70 mb-3">
              <strong>{specification.app_name}</strong>: {specification.description}
            </p>
            <button
              onClick={() => setScreen('review')}
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
            >
              Review Spec & Generate <FiArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2 border-t border-border">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat() } }}
            placeholder="Type your response..."
            disabled={isSendingChat}
            className="flex-1 bg-input border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
          />
          <button
            onClick={handleSendChat}
            disabled={!chatInput.trim() || isSendingChat}
            className="bg-primary hover:bg-primary/90 text-primary-foreground p-3 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <VscSend className="w-5 h-5" />
          </button>
        </div>
      </div>
    )
  }

  function renderReviewScreen() {
    const spec = sampleMode ? SAMPLE_SPEC : specification
    if (!spec) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-12 text-center animate-fade-in">
          <p className="text-muted-foreground">No specification available. Go back and refine your idea first.</p>
          <button onClick={() => setScreen('input')} className="mt-4 bg-primary text-primary-foreground px-6 py-2 rounded-lg text-sm">Go Back</button>
        </div>
      )
    }
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => setScreen('chat')} className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors">
            <VscArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-foreground">{spec.app_name || 'Project Spec'}</h2>
            <p className="text-sm text-muted-foreground">Review and edit before generation</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-card rounded-2xl border border-border p-5">
              <h3 className="text-sm font-semibold text-foreground mb-1">{spec.app_name}</h3>
              <p className="text-sm text-foreground/70">{spec.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SpecSection title="Data Models" content={spec.data_models} icon={FiGrid} editable onEdit={(v) => setSpecification(prev => prev ? { ...prev, data_models: v } : prev)} />
              <SpecSection title="User Roles" content={spec.user_roles} icon={FiUsers} editable onEdit={(v) => setSpecification(prev => prev ? { ...prev, user_roles: v } : prev)} />
              <SpecSection title="API Endpoints" content={spec.api_endpoints} icon={VscTerminal} editable onEdit={(v) => setSpecification(prev => prev ? { ...prev, api_endpoints: v } : prev)} />
              <SpecSection title="Payment Flows" content={spec.payment_flows} icon={FiDollarSign} editable onEdit={(v) => setSpecification(prev => prev ? { ...prev, payment_flows: v } : prev)} />
            </div>

            <SpecSection title="Features" content={spec.features} icon={FiLayers} editable onEdit={(v) => setSpecification(prev => prev ? { ...prev, features: v } : prev)} />
            <SpecSection title="Tech Stack" content={spec.tech_stack} icon={HiOutlineChip} editable onEdit={(v) => setSpecification(prev => prev ? { ...prev, tech_stack: v } : prev)} />
          </div>

          <div className="space-y-4">
            {isGenerating ? (
              <div className="bg-card rounded-2xl border border-border p-5 space-y-5">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FiCpu className="w-4 h-4 text-primary animate-spin" /> Generating Project...
                </h3>
                <ProgressStepper phase={generationPhase} />
                <div className="text-xs text-muted-foreground text-center">
                  This may take 2-5 minutes. The coordinator is delegating to sub-agents.
                </div>
                {errorMsg && (
                  <div className="text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                    {errorMsg}
                    <button onClick={handleGenerateApp} className="block mt-2 text-destructive underline">Retry</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FiCode className="w-4 h-4 text-primary" /> Ready to Generate Full-Stack App
                </h3>
                <p className="text-xs text-muted-foreground">
                  3 specialized AI agents will generate your entire codebase in parallel. You will receive a downloadable ZIP monorepo.
                </p>
                <div className="space-y-2">
                  {[
                    { icon: FiSmartphone, label: 'Frontend Agent', desc: 'React components, routes, GraphQL queries', color: 'text-blue-400 bg-blue-500/10' },
                    { icon: VscServer, label: 'Backend Agent', desc: 'API resolvers, database migrations, auth', color: 'text-green-400 bg-green-500/10' },
                    { icon: FiLayers, label: 'Architecture Agent', desc: 'Monorepo config, Docker, CI/CD, types', color: 'text-cyan-400 bg-cyan-500/10' },
                  ].map((agent, i) => (
                    <div key={i} className={`flex items-center gap-2.5 p-2.5 rounded-lg ${agent.color.split(' ')[1]}`}>
                      <agent.icon className={`w-4 h-4 ${agent.color.split(' ')[0]}`} />
                      <div className="min-w-0">
                        <p className={`text-[11px] font-semibold ${agent.color.split(' ')[0]}`}>{agent.label}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{agent.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-muted/30 rounded-lg p-2.5 flex items-center gap-2">
                  <FiDownload className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <p className="text-[10px] text-muted-foreground">Output: Downloadable ZIP with complete monorepo</p>
                </div>
                {!canGenerate && (
                  <div className="bg-primary/10 border border-primary/30 rounded-lg p-3 flex items-start gap-2">
                    <FiLock className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="text-primary font-medium">Pro subscription required</p>
                      <p className="text-muted-foreground mt-0.5">Your free trial has been used. Subscribe for $9.99/mo for unlimited generations.</p>
                    </div>
                  </div>
                )}
                <button
                  onClick={handleGenerateApp}
                  disabled={isGenerating}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 px-6 rounded-xl transition-all disabled:opacity-40 flex items-center justify-center gap-2 glow-primary"
                >
                  {!canGenerate ? (
                    <><FiCreditCard className="w-5 h-5" /> Upgrade to Pro</>
                  ) : (
                    <><FiCpu className="w-5 h-5" /> Generate App</>
                  )}
                </button>
                {isSubscribed && (
                  <div className="flex items-center gap-1.5 justify-center text-xs text-green-400">
                    <FiUnlock className="w-3 h-3" /> Pro plan active
                  </div>
                )}
                {errorMsg && (
                  <div className="text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-lg p-3">{errorMsg}</div>
                )}
              </div>
            )}

            <AgentStatusPanel agents={AGENTS} activeAgentId={activeAgentId} />
          </div>
        </div>
      </div>
    )
  }

  function renderOutputScreen() {
    const result = generationResult
    if (!result) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-12 text-center animate-fade-in">
          <p className="text-muted-foreground">No generation output yet.</p>
          <button onClick={() => setScreen('input')} className="mt-4 bg-primary text-primary-foreground px-6 py-2 rounded-lg text-sm">Start New Project</button>
        </div>
      )
    }
    const treeNodes = parseProjectTree(result.project_tree)
    const hasTree = treeNodes.length > 0

    return (
      <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
        {/* Success Hero Banner */}
        <div className="bg-gradient-to-r from-green-500/10 via-primary/5 to-cyan-500/10 border border-green-500/20 rounded-2xl p-6 mb-6 animate-slide-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
                <FiCheckCircle className="w-7 h-7 text-green-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                  Full-Stack Project Generated
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {specification?.app_name || 'Your project'} -- complete monorepo with frontend, backend, database, and deployment configs
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                onClick={() => { setScreen('input'); setSessionId(generateId()); setGenerationResult(null); setSpecification(null); setGenerationPhase(0); setChatMessages([]); setSpecComplete(false); setIdeaText('') }}
                className="bg-card hover:bg-muted border border-border text-foreground font-medium py-2.5 px-5 rounded-xl transition-all flex items-center gap-2 text-sm"
              >
                <FiPlus className="w-4 h-4" /> New Project
              </button>
              {result.downloadUrl && (
                <button
                  onClick={() => window.open(result.downloadUrl, '_blank')}
                  className="bg-green-500 hover:bg-green-600 text-white font-bold py-2.5 px-6 rounded-xl transition-all flex items-center gap-2 glow-accent shadow-lg shadow-green-500/20 text-sm"
                >
                  <FiDownload className="w-5 h-5" /> Download ZIP
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tech stack + metadata cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-card rounded-xl border border-border p-3 space-y-1">
            <div className="flex items-center gap-2">
              <FiClock className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">Generated</span>
            </div>
            <p className="text-sm font-semibold text-foreground">{generatedDate || 'Just now'}</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 space-y-1">
            <div className="flex items-center gap-2">
              <FiFileText className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">Total Files</span>
            </div>
            <p className="text-sm font-semibold text-foreground">{result.file_count || 'N/A'}</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 space-y-1">
            <div className="flex items-center gap-2">
              <FiDownload className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">Format</span>
            </div>
            <p className="text-sm font-semibold text-foreground">ZIP Monorepo</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 space-y-1">
            <div className="flex items-center gap-2">
              <FiCheckCircle className="w-3.5 h-3.5 text-green-400" />
              <span className="text-[11px] text-muted-foreground">Status</span>
            </div>
            <p className="text-sm font-semibold text-green-400">Ready to Deploy</p>
          </div>
        </div>

        {/* Tech stack badges */}
        <div className="bg-card rounded-xl border border-border p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <HiOutlineChip className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Generated Tech Stack</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(result.tech_stack_summary || specification?.tech_stack || '').split(/[,|]/).filter(Boolean).map((tech, i) => {
              const trimmed = tech.trim().replace(/^(Frontend|Backend|Database|Auth|Payments|Real-time|Email|Deployment):\s*/i, '')
              if (!trimmed) return null
              const colors = ['bg-blue-500/10 text-blue-400 border-blue-500/20', 'bg-green-500/10 text-green-400 border-green-500/20', 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', 'bg-pink-500/10 text-pink-400 border-pink-500/20', 'bg-purple-500/10 text-purple-400 border-purple-500/20', 'bg-orange-500/10 text-orange-400 border-orange-500/20']
              return (
                <span key={i} className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${colors[i % colors.length]}`}>
                  {trimmed}
                </span>
              )
            })}
          </div>
        </div>

        {/* Main content: file tree + code preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* File tree */}
          <div className="bg-card rounded-2xl border border-border overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <VscFolder className="w-4 h-4 text-yellow-400" />
                <span className="text-sm font-semibold text-foreground">Project Files</span>
              </div>
              {hasTree && <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{result.file_count || ''} files</span>}
            </div>
            <div className="p-2 max-h-[600px] overflow-y-auto">
              {hasTree ? (
                treeNodes.map((node, i) => (
                  <TreeNodeItem key={`${node.name}-${i}`} node={node} onSelect={(n) => setSelectedTreeFile(n.name)} selectedFile={selectedTreeFile} />
                ))
              ) : (
                <div className="p-4 text-sm text-muted-foreground">
                  {result.project_tree ? (
                    <pre className="font-mono text-xs whitespace-pre-wrap text-foreground/70">{result.project_tree}</pre>
                  ) : (
                    <div className="text-center py-6">
                      <VscFolder className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                      <p className="text-xs">File tree will appear here</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Code preview + Architecture */}
          <div className="lg:col-span-2 space-y-6">
            {/* Code viewer with syntax-style display */}
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
                <div className="flex items-center gap-2">
                  {selectedTreeFile ? getFileIcon(selectedTreeFile) : <VscCode className="w-4 h-4 text-primary" />}
                  <span className="text-sm font-semibold text-foreground">
                    {selectedTreeFile || 'Generation Summary'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-destructive/40" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/40" />
                  <div className="w-3 h-3 rounded-full bg-green-500/40" />
                </div>
              </div>
              <div className="p-4 max-h-[500px] overflow-y-auto bg-[hsl(231_18%_12%)]">
                {result.message ? (
                  <div className="space-y-4 font-mono text-sm">
                    {renderMarkdown(result.message)}
                  </div>
                ) : (
                  <SkeletonLoader />
                )}
              </div>
            </div>

            {/* Architecture overview */}
            {result.architecture_overview && (
              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
                  <FiLayers className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">Architecture Overview</span>
                </div>
                <div className="p-4 max-h-[400px] overflow-y-auto">
                  {renderMarkdown(result.architecture_overview)}
                </div>
              </div>
            )}

            {/* Full-stack layers breakdown */}
            <div className="bg-card rounded-2xl border border-border p-5">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
                <FiCode className="w-4 h-4 text-primary" /> Generated Layers
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-blue-500/5 border border-blue-500/15 rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <FiSmartphone className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-semibold text-blue-400">Frontend</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-muted-foreground">
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-blue-400" /> React components</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-blue-400" /> Page routes + layouts</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-blue-400" /> GraphQL client queries</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-blue-400" /> Responsive styling</li>
                  </ul>
                </div>
                <div className="bg-green-500/5 border border-green-500/15 rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <VscServer className="w-4 h-4 text-green-400" />
                    <span className="text-xs font-semibold text-green-400">Backend & DB</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-muted-foreground">
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-green-400" /> GraphQL resolvers</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-green-400" /> PostgreSQL migrations</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-green-400" /> Auth + JWT service</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-green-400" /> Payoneer integration</li>
                  </ul>
                </div>
                <div className="bg-cyan-500/5 border border-cyan-500/15 rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <FiLayers className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-semibold text-cyan-400">Infrastructure</span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-muted-foreground">
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-cyan-400" /> Monorepo config</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-cyan-400" /> Shared TS types</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-cyan-400" /> Docker + compose</li>
                    <li className="flex items-center gap-1.5"><FiCheck className="w-2.5 h-2.5 text-cyan-400" /> CI/CD pipeline</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Download bar (sticky bottom) */}
            {result.downloadUrl && (
              <div className="bg-card rounded-2xl border-2 border-green-500/30 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-500/15 flex items-center justify-center">
                    <FiDownload className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{specification?.app_name || 'Project'}.zip</p>
                    <p className="text-[11px] text-muted-foreground">Complete monorepo -- {result.file_count || 'all'} files, ready to deploy</p>
                  </div>
                </div>
                <button
                  onClick={() => window.open(result.downloadUrl, '_blank')}
                  className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-xl transition-all flex items-center gap-2 glow-accent shadow-lg shadow-green-500/20"
                >
                  <FiDownload className="w-5 h-5" /> Download Full Project
                </button>
              </div>
            )}

            <AgentStatusPanel agents={AGENTS} activeAgentId={activeAgentId} />
          </div>
        </div>
      </div>
    )
  }

  function renderPricingScreen() {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 animate-fade-in">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-xs font-medium text-primary mb-4">
            <FiCreditCard className="w-4 h-4" /> Powered by Payoneer
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3 tracking-tight">
            Simple, transparent pricing
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Generate unlimited full-stack apps with our AI agents for one flat monthly price.
          </p>
        </div>

        {/* Success banner */}
        {paymentSuccess && isSubscribed && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-8 flex items-center gap-3 animate-slide-up">
            <FiCheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-green-400">Subscription active!</p>
              <p className="text-xs text-foreground/70">Your Pro plan is active. You now have unlimited access to all generation features.</p>
            </div>
            <button onClick={() => setPaymentSuccess(false)} className="text-muted-foreground hover:text-foreground">
              <FiXCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto mb-10">
          {/* Free plan */}
          <div className={`bg-card rounded-2xl border p-6 space-y-5 ${subscription.plan === 'free' ? 'border-border' : 'border-border opacity-70'}`}>
            <div>
              <h3 className="text-lg font-bold text-foreground mb-1">Free</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-foreground">$0</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Get started with idea refinement</p>
            </div>
            <ul className="space-y-3">
              {PLAN_FEATURES.free.map((feature, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
                  <FiCheck className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="pt-2">
              {subscription.plan === 'free' ? (
                <div className="w-full bg-muted text-muted-foreground font-medium py-3 px-6 rounded-xl text-sm text-center">
                  Current Plan
                </div>
              ) : (
                <button
                  onClick={handleCancelSubscription}
                  className="w-full bg-muted hover:bg-muted/80 text-foreground font-medium py-3 px-6 rounded-xl text-sm transition-all"
                >
                  Downgrade to Free
                </button>
              )}
            </div>
          </div>

          {/* Pro plan */}
          <div className={`bg-card rounded-2xl border-2 p-6 space-y-5 relative ${isSubscribed ? 'border-green-500/50' : 'border-primary/50'} shadow-xl shadow-primary/5`}>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                <FiStar className="w-3 h-3" /> {isSubscribed ? 'Active' : 'Most Popular'}
              </span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground mb-1">Pro</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-foreground">$9.99</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Full-stack generation, unlimited projects</p>
            </div>
            <ul className="space-y-3">
              {PLAN_FEATURES.pro.map((feature, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
                  <FiCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="pt-2">
              {isSubscribed ? (
                <div className="space-y-3">
                  <div className="w-full bg-green-500/15 text-green-400 font-medium py-3 px-6 rounded-xl text-sm text-center flex items-center justify-center gap-2">
                    <FiCheckCircle className="w-4 h-4" /> Subscribed
                  </div>
                  <div className="text-xs text-muted-foreground text-center space-y-1">
                    <p>Renews: {new Date(subscription.expiresAt).toLocaleDateString()}</p>
                    <p>Payment ID: {subscription.payoneerPaymentId}</p>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => { setShowCheckout(true); setPaymentError(''); setPaymentSuccess(false) }}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 glow-primary"
                >
                  <FiCreditCard className="w-4 h-4" /> Subscribe with Payoneer
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active subscription management */}
        {isSubscribed && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <FiShield className="w-4 h-4 text-primary" /> Subscription Management
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-muted/30 rounded-xl p-4">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  <p className="text-sm font-medium text-green-400 flex items-center gap-1.5">
                    <FiCheckCircle className="w-3.5 h-3.5" /> Active
                  </p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4">
                  <p className="text-xs text-muted-foreground mb-1">Billing Email</p>
                  <p className="text-sm font-medium text-foreground truncate">{subscription.payoneerEmail}</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4">
                  <p className="text-xs text-muted-foreground mb-1">Next Payment</p>
                  <p className="text-sm font-medium text-foreground">{new Date(subscription.expiresAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => { setScreen('input'); setSessionId(generateId()) }}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2"
                >
                  <FiZap className="w-4 h-4" /> Start Generating
                </button>
                <button
                  onClick={handleCancelSubscription}
                  className="bg-destructive/10 hover:bg-destructive/20 text-destructive px-5 py-2.5 rounded-xl text-sm font-medium transition-all"
                >
                  Cancel Subscription
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payoneer Checkout Modal */}
        {showCheckout && !isSubscribed && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={(e) => { if (e.target === e.currentTarget) setShowCheckout(false) }}>
            <div className="bg-card border border-border rounded-2xl w-full max-w-md mx-4 shadow-2xl animate-slide-up overflow-hidden">
              {/* Checkout header */}
              <div className="bg-muted/30 border-b border-border px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                    <FiCreditCard className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Payoneer Checkout</h3>
                    <p className="text-xs text-muted-foreground">MyAIBBot Pro - $9.99/month</p>
                  </div>
                </div>
                <button onClick={() => setShowCheckout(false)} className="text-muted-foreground hover:text-foreground p-1">
                  <FiXCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Checkout form */}
              <div className="p-6 space-y-4">
                {paymentError && (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-start gap-2">
                    <FiAlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-destructive">{paymentError}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1.5">First Name</label>
                    <input
                      type="text"
                      value={checkoutForm.firstName}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, firstName: e.target.value }))}
                      placeholder="John"
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1.5">Last Name</label>
                    <input
                      type="text"
                      value={checkoutForm.lastName}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, lastName: e.target.value }))}
                      placeholder="Doe"
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Email</label>
                  <input
                    type="email"
                    value={checkoutForm.email}
                    onChange={(e) => setCheckoutForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="john@example.com"
                    className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Card Number</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={checkoutForm.cardNumber}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, cardNumber: formatCardNumber(e.target.value) }))}
                      placeholder="4242 4242 4242 4242"
                      maxLength={19}
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono tracking-wider"
                    />
                    <FiCreditCard className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1.5">Month</label>
                    <select
                      value={checkoutForm.expiryMonth}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, expiryMonth: e.target.value }))}
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="">MM</option>
                      {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1.5">Year</label>
                    <select
                      value={checkoutForm.expiryYear}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, expiryYear: e.target.value }))}
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="">YY</option>
                      {Array.from({ length: 10 }, (_, i) => String(26 + i)).map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1.5">CVV</label>
                    <input
                      type="text"
                      value={checkoutForm.cvv}
                      onChange={(e) => setCheckoutForm(prev => ({ ...prev, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                      placeholder="123"
                      maxLength={4}
                      className="w-full bg-input border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono"
                    />
                  </div>
                </div>

                <div className="bg-muted/30 rounded-lg p-3 flex items-center gap-2">
                  <FiLock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <p className="text-[11px] text-muted-foreground">
                    Payment processed securely via Payoneer. Your card details are encrypted and never stored on our servers.
                  </p>
                </div>

                <button
                  onClick={handlePayoneerCheckout}
                  disabled={isProcessingPayment}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3.5 px-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 glow-primary"
                >
                  {isProcessingPayment ? (
                    <><FiRefreshCw className="w-4 h-4 animate-spin" /> Processing Payment...</>
                  ) : (
                    <><FiLock className="w-4 h-4" /> Pay $9.99 / month</>
                  )}
                </button>

                <p className="text-[11px] text-center text-muted-foreground">
                  By subscribing, you agree to recurring monthly billing of $9.99 via Payoneer. Cancel anytime.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Payoneer trust badges */}
        <div className="max-w-3xl mx-auto mt-10">
          <div className="flex flex-wrap items-center justify-center gap-6 text-muted-foreground">
            <div className="flex items-center gap-2 text-xs">
              <FiLock className="w-4 h-4" />
              <span>SSL Encrypted</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <FiShield className="w-4 h-4" />
              <span>PCI DSS Compliant</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <FiCreditCard className="w-4 h-4" />
              <span>Payoneer Verified</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <FiRefreshCw className="w-4 h-4" />
              <span>Cancel Anytime</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  function renderHistoryScreen() {
    const displayHistory = sampleMode && projectHistory.length === 0 ? SAMPLE_HISTORY : projectHistory

    return (
      <div className="max-w-5xl mx-auto px-4 py-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Project History</h2>
            <p className="text-sm text-muted-foreground">Your previously generated projects</p>
          </div>
          <button onClick={() => { setScreen('input'); setSessionId(generateId()) }} className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2">
            <FiPlus className="w-4 h-4" /> New Project
          </button>
        </div>

        {displayHistory.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border p-12 text-center">
            <VscHistory className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No projects yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Describe your first app to get started.</p>
            <button onClick={() => setScreen('input')} className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 rounded-lg text-sm font-medium transition-all">
              Create Your First App
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {displayHistory.map(project => {
              const techColors = ['bg-blue-500/10 text-blue-400 border-blue-500/20', 'bg-green-500/10 text-green-400 border-green-500/20', 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', 'bg-pink-500/10 text-pink-400 border-pink-500/20', 'bg-purple-500/10 text-purple-400 border-purple-500/20']
              return (
                <div key={project.id} className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <FiCode className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-foreground">{project.appName}</h3>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${project.status === 'completed' ? 'bg-green-500/15 text-green-400' : 'bg-yellow-500/15 text-yellow-400'}`}>
                          {project.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">{project.description}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                        <span className="flex items-center gap-1.5"><FiClock className="w-3 h-3" /> {project.date}</span>
                        <span className="flex items-center gap-1.5"><FiFileText className="w-3 h-3" /> {project.fileCount} files</span>
                        <span className="flex items-center gap-1.5"><FiDownload className="w-3 h-3" /> ZIP monorepo</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {project.techStack.split(/[,|]/).filter(Boolean).map((tech, i) => (
                          <span key={i} className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${techColors[i % techColors.length]}`}>
                            {tech.trim().replace(/^(Frontend|Backend|Database|Auth|Payments|Real-time|Email|Deployment):\s*/i, '')}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {project.downloadUrl && (
                        <button
                          onClick={() => window.open(project.downloadUrl, '_blank')}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 transition-colors text-xs font-medium"
                          title="Download ZIP"
                        >
                          <FiDownload className="w-3.5 h-3.5" /> Download
                        </button>
                      )}
                      <button
                        onClick={() => {
                          const updated = displayHistory.filter(p => p.id !== project.id)
                          saveHistory(updated)
                        }}
                        className="p-2 rounded-lg bg-muted/50 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        title="Remove"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  // ── Main Render ──────────────────────────────────────────────────────

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <NavBar screen={screen} onNavigate={(s) => {
          if (s === 'input') setSessionId(generateId())
          setScreen(s)
          setErrorMsg('')
        }} />

        {/* Sample data toggle */}
        <div className="fixed top-20 right-4 z-40 flex items-center gap-2 bg-card border border-border rounded-full px-3 py-1.5 shadow-lg">
          <span className="text-xs text-muted-foreground">Sample Data</span>
          <button
            onClick={() => handleSampleToggle(!sampleMode)}
            className={`relative w-10 h-5 rounded-full transition-colors ${sampleMode ? 'bg-primary' : 'bg-muted'}`}
            aria-label="Toggle sample data"
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${sampleMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>

        {/* Screen router */}
        {screen === 'input' && renderInputScreen()}
        {screen === 'chat' && renderChatScreen()}
        {screen === 'review' && renderReviewScreen()}
        {screen === 'output' && renderOutputScreen()}
        {screen === 'pricing' && renderPricingScreen()}
        {screen === 'history' && renderHistoryScreen()}
      </div>
    </ErrorBoundary>
  )
}
