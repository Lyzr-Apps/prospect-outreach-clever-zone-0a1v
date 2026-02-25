'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import {
  FiTarget,
  FiClock,
  FiSend,
  FiChevronDown,
  FiChevronUp,
  FiChevronRight,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiLoader,
  FiEdit3,
  FiMail,
  FiUsers,
  FiBriefcase,
  FiMapPin,
  FiSearch,
  FiMenu,
  FiActivity,
  FiCheckCircle,
  FiXCircle,
  FiTrash2,
  FiRefreshCw,
  FiCopy,
  FiInfo,
  FiZap,
  FiHash,
  FiFileText,
  FiArrowLeft,
  FiInbox,
  FiGrid,
  FiList
} from 'react-icons/fi'

// ---- CONSTANTS ----
const COORDINATOR_AGENT_ID = '699ee7c0ff3015f83d7a81bc'
const EMAIL_DELIVERY_AGENT_ID = '699ee7c1fb33c8866e14f1e1'

const AGENTS_INFO = [
  { id: COORDINATOR_AGENT_ID, name: 'Outreach Campaign Coordinator', role: 'Manager', desc: 'Coordinates prospect discovery, enrichment, and email personalization' },
  { id: '699ee7a2ff3015f83d7a81a8', name: 'Prospect Finder Agent', role: 'Sub-agent', desc: 'Discovers matching prospects' },
  { id: '699ee7a3d2c10f41b6ff14e0', name: 'Lead Enrichment Agent', role: 'Sub-agent', desc: 'Enriches lead data with company details' },
  { id: '699ee7888c35cfd5b5590cd9', name: 'Email Personalization Agent', role: 'Sub-agent', desc: 'Generates personalized email drafts' },
  { id: EMAIL_DELIVERY_AGENT_ID, name: 'Email Delivery Agent', role: 'Independent', desc: 'Sends approved outreach emails via Gmail' },
]

const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']

const LOADING_MESSAGES = [
  'Finding prospects...',
  'Enriching lead data...',
  'Drafting personalized emails...',
  'Finalizing campaign...',
]

// ---- THEME ----
const THEME_VARS = {
  '--background': '20 30% 4%',
  '--foreground': '35 20% 90%',
  '--card': '20 25% 7%',
  '--card-foreground': '35 20% 90%',
  '--popover': '20 25% 10%',
  '--popover-foreground': '35 20% 90%',
  '--primary': '35 20% 90%',
  '--primary-foreground': '20 30% 8%',
  '--secondary': '20 20% 12%',
  '--secondary-foreground': '35 20% 90%',
  '--accent': '36 60% 31%',
  '--accent-foreground': '35 20% 95%',
  '--destructive': '0 63% 31%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '20 18% 15%',
  '--muted-foreground': '35 15% 55%',
  '--border': '20 18% 16%',
  '--input': '20 20% 20%',
  '--ring': '36 60% 31%',
  '--sidebar-background': '20 28% 6%',
  '--sidebar-foreground': '35 20% 90%',
  '--sidebar-border': '20 18% 12%',
  '--sidebar-primary': '36 60% 31%',
  '--sidebar-primary-foreground': '35 20% 95%',
  '--sidebar-accent': '20 18% 12%',
  '--sidebar-accent-foreground': '35 20% 90%',
  '--radius': '0.5rem',
} as React.CSSProperties

// ---- TYPES ----
interface Prospect {
  name: string
  email: string
  job_title: string
  company: string
  company_size: string
  industry: string
  location: string
  company_description: string
  pain_points: string
  subject_line: string
  email_body: string
}

interface DeliveryResult {
  recipient_name: string
  recipient_email: string
  subject: string
  status: string
  error: string
}

interface CampaignRecord {
  id: string
  date: string
  criteria: {
    industry: string
    jobTitle: string
    companySize: string
    location: string
    keywords: string
  }
  prospects: Prospect[]
  summary: string
  totalProspects: number
  status: 'draft' | 'sent' | 'partial'
  deliveryReport?: DeliveryResult[]
  totalSent?: number
  totalFailed?: number
  deliverySummary?: string
}

// ---- SAMPLE DATA ----
const SAMPLE_PROSPECTS: Prospect[] = [
  {
    name: 'Sarah Chen',
    email: 'sarah.chen@techvista.io',
    job_title: 'VP of Engineering',
    company: 'TechVista Solutions',
    company_size: '201-500',
    industry: 'SaaS / Cloud Computing',
    location: 'San Francisco, CA',
    company_description: 'TechVista builds cloud-native developer tools for enterprise teams, focusing on CI/CD pipeline optimization and infrastructure automation.',
    pain_points: 'Scaling engineering teams while maintaining code quality; high developer onboarding time; fragmented toolchain across teams.',
    subject_line: 'Cutting onboarding time for your growing eng team',
    email_body: 'Hi Sarah,\n\nI noticed TechVista has been expanding its engineering org rapidly -- congratulations on the growth. Teams scaling at your pace often struggle with onboarding friction and toolchain fragmentation.\n\nWe help engineering leaders like you reduce onboarding time by up to 40% through unified developer environments. Would you be open to a brief conversation next week?\n\nBest regards',
  },
  {
    name: 'Marcus Rivera',
    email: 'marcus.r@datapulse.com',
    job_title: 'CTO',
    company: 'DataPulse Analytics',
    company_size: '51-200',
    industry: 'Data Analytics',
    location: 'Austin, TX',
    company_description: 'DataPulse provides real-time analytics dashboards and data pipeline management for mid-market e-commerce companies.',
    pain_points: 'Data pipeline reliability issues; need for real-time processing at scale; limited ML engineering capacity.',
    subject_line: 'Scaling your data pipelines without scaling your team',
    email_body: 'Hi Marcus,\n\nDataPulse is doing impressive work in real-time analytics for e-commerce. As you scale, pipeline reliability and ML capacity often become bottlenecks.\n\nOur platform helps CTOs like you achieve 99.9% pipeline uptime with automated anomaly detection -- without needing a dedicated ML team. I would love to show you how.\n\nAre you available for a quick 15-minute call this Thursday?\n\nBest',
  },
  {
    name: 'Emily Nakamura',
    email: 'e.nakamura@greenshift.co',
    job_title: 'Head of Operations',
    company: 'GreenShift Logistics',
    company_size: '501-1000',
    industry: 'Supply Chain / Logistics',
    location: 'Seattle, WA',
    company_description: 'GreenShift is a sustainability-focused logistics company optimizing last-mile delivery for carbon-neutral supply chains.',
    pain_points: 'Route optimization complexity; balancing delivery speed with carbon targets; driver scheduling inefficiencies.',
    subject_line: 'Carbon-neutral routes without sacrificing delivery speed',
    email_body: 'Hi Emily,\n\nGreenShift is leading a necessary shift in logistics -- balancing sustainability with operational efficiency is no small feat.\n\nWe work with operations leaders tackling exactly this challenge. Our route optimization engine has helped similar companies reduce emissions by 28% while improving delivery times by 15%.\n\nWould you be open to exploring how this could work for GreenShift?\n\nWarm regards',
  },
]

const SAMPLE_CAMPAIGNS: CampaignRecord[] = [
  {
    id: 'sample-1',
    date: '2025-02-24T14:30:00Z',
    criteria: { industry: 'SaaS', jobTitle: 'VP Engineering', companySize: '201-500', location: 'San Francisco', keywords: 'developer tools, CI/CD' },
    prospects: SAMPLE_PROSPECTS,
    summary: 'Generated 3 high-quality prospects in the SaaS and technology sector, targeting engineering leadership roles. Each prospect has been enriched with company data and personalized outreach emails.',
    totalProspects: 3,
    status: 'sent',
    totalSent: 3,
    totalFailed: 0,
    deliverySummary: 'All 3 emails delivered successfully.',
    deliveryReport: [
      { recipient_name: 'Sarah Chen', recipient_email: 'sarah.chen@techvista.io', subject: 'Cutting onboarding time for your growing eng team', status: 'delivered', error: '' },
      { recipient_name: 'Marcus Rivera', recipient_email: 'marcus.r@datapulse.com', subject: 'Scaling your data pipelines without scaling your team', status: 'delivered', error: '' },
      { recipient_name: 'Emily Nakamura', recipient_email: 'e.nakamura@greenshift.co', subject: 'Carbon-neutral routes without sacrificing delivery speed', status: 'delivered', error: '' },
    ],
  },
]

// ---- HELPERS ----
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr
  }
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8)
}

// ---- ERROR BOUNDARY ----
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
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- INLINE COMPONENTS ----

function StatusBanner({ type, message, onDismiss }: { type: 'success' | 'error' | 'info'; message: string; onDismiss?: () => void }) {
  const bgMap = { success: 'bg-green-900/40 border-green-700/50', error: 'bg-red-900/40 border-red-700/50', info: 'bg-blue-900/40 border-blue-700/50' }
  const iconMap = { success: <FiCheckCircle className="w-4 h-4 text-green-400 shrink-0" />, error: <FiAlertCircle className="w-4 h-4 text-red-400 shrink-0" />, info: <FiInfo className="w-4 h-4 text-blue-400 shrink-0" /> }
  return (
    <div className={cn('flex items-center gap-3 px-4 py-3 rounded-lg border text-sm', bgMap[type])}>
      {iconMap[type]}
      <span className="flex-1 text-foreground">{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="text-muted-foreground hover:text-foreground transition-colors">
          <FiX className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

function LoadingOverlay({ messageIndex }: { messageIndex: number }) {
  const msg = LOADING_MESSAGES[Math.min(messageIndex, LOADING_MESSAGES.length - 1)]
  return (
    <div className="flex flex-col items-center justify-center py-16 space-y-8">
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-muted" />
        <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-t-accent animate-spin" />
      </div>
      <div className="text-center space-y-2">
        <p className="text-foreground font-serif font-semibold text-lg">{msg}</p>
        <p className="text-muted-foreground text-sm">This may take a moment as our AI agents work together</p>
      </div>
      <div className="w-full max-w-md space-y-3">
        <Skeleton className="h-4 w-full bg-muted" />
        <Skeleton className="h-4 w-4/5 bg-muted" />
        <Skeleton className="h-4 w-3/5 bg-muted" />
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Skeleton className="h-24 w-full rounded-lg bg-muted" />
          <Skeleton className="h-24 w-full rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  )
}

function ProspectExpandedRow({
  prospect,
  editedSubject,
  editedBody,
  onSubjectChange,
  onBodyChange,
}: {
  prospect: Prospect
  editedSubject: string
  editedBody: string
  onSubjectChange: (val: string) => void
  onBodyChange: (val: string) => void
}) {
  return (
    <div className="px-6 py-5 bg-secondary/30 border-t border-border space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Company</span>
          <p className="text-sm text-foreground font-medium">{prospect?.company ?? 'N/A'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Industry</span>
          <p className="text-sm text-foreground">{prospect?.industry ?? 'N/A'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Company Size</span>
          <p className="text-sm text-foreground">{prospect?.company_size ?? 'N/A'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Location</span>
          <p className="text-sm text-foreground">{prospect?.location ?? 'N/A'}</p>
        </div>
        <div className="md:col-span-2 space-y-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Company Description</span>
          <p className="text-sm text-foreground">{prospect?.company_description ?? 'N/A'}</p>
        </div>
        <div className="md:col-span-3 space-y-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">Pain Points</span>
          <p className="text-sm text-foreground">{prospect?.pain_points ?? 'N/A'}</p>
        </div>
      </div>

      <Separator className="bg-border" />

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <FiEdit3 className="w-4 h-4 text-accent" />
          <h4 className="font-serif font-semibold text-sm text-foreground">Email Draft</h4>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">Subject Line</Label>
            <Input
              value={editedSubject}
              onChange={(e) => onSubjectChange(e.target.value)}
              className="bg-input border-border text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wider">Email Body</Label>
            <Textarea
              value={editedBody}
              onChange={(e) => onBodyChange(e.target.value)}
              rows={8}
              className="bg-input border-border text-foreground font-sans text-sm leading-relaxed"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function CampaignHistoryCard({
  campaign,
  isExpanded,
  onToggle,
}: {
  campaign: CampaignRecord
  isExpanded: boolean
  onToggle: () => void
}) {
  const statusColors: Record<string, string> = {
    draft: 'bg-yellow-900/40 text-yellow-400 border-yellow-700/50',
    sent: 'bg-green-900/40 text-green-400 border-green-700/50',
    partial: 'bg-orange-900/40 text-orange-400 border-orange-700/50',
  }
  const prospects = Array.isArray(campaign?.prospects) ? campaign.prospects : []
  const report = Array.isArray(campaign?.deliveryReport) ? campaign.deliveryReport : []

  return (
    <Card className="bg-card border-border shadow-lg overflow-hidden">
      <button onClick={onToggle} className="w-full text-left px-6 py-4 flex items-center justify-between hover:bg-secondary/20 transition-colors">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="shrink-0">
            <FiMail className="w-5 h-5 text-accent" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-serif font-semibold text-foreground text-sm">
                {campaign?.criteria?.industry || 'Campaign'} - {campaign?.criteria?.jobTitle || 'Outreach'}
              </span>
              <Badge className={cn('text-xs border', statusColors[campaign?.status ?? 'draft'] ?? statusColors.draft)}>
                {campaign?.status ?? 'draft'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatDate(campaign?.date ?? '')} -- {campaign?.totalProspects ?? 0} prospects
              {(campaign?.totalSent ?? 0) > 0 && `, ${campaign.totalSent} sent`}
            </p>
          </div>
        </div>
        {isExpanded ? <FiChevronUp className="w-5 h-5 text-muted-foreground shrink-0" /> : <FiChevronDown className="w-5 h-5 text-muted-foreground shrink-0" />}
      </button>

      {isExpanded && (
        <div className="border-t border-border">
          {campaign?.summary && (
            <div className="px-6 py-4 bg-secondary/20">
              <p className="text-sm text-muted-foreground">{campaign.summary}</p>
            </div>
          )}
          <div className="px-6 py-4 space-y-3">
            <h4 className="font-serif font-semibold text-sm text-foreground">Prospects</h4>
            {prospects.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{p?.name ?? 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">{p?.job_title ?? ''} at {p?.company ?? ''}</p>
                </div>
                <div className="text-right ml-4">
                  <p className="text-xs text-muted-foreground">{p?.email ?? ''}</p>
                  {report.length > 0 && (() => {
                    const r = report.find(dr => dr?.recipient_email === p?.email)
                    if (!r) return null
                    const isOk = r.status === 'delivered' || r.status === 'sent' || r.status === 'success'
                    return (
                      <Badge className={cn('text-xs mt-1 border', isOk ? 'bg-green-900/40 text-green-400 border-green-700/50' : 'bg-red-900/40 text-red-400 border-red-700/50')}>
                        {r.status}
                      </Badge>
                    )
                  })()}
                </div>
              </div>
            ))}
          </div>
          {campaign?.deliverySummary && (
            <div className="px-6 py-3 bg-secondary/20 border-t border-border">
              <p className="text-xs text-muted-foreground">{campaign.deliverySummary}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="bg-card border-border shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-serif font-semibold flex items-center gap-2">
          <FiActivity className="w-4 h-4 text-accent" />
          AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {AGENTS_INFO.map((agent) => (
          <div key={agent.id} className={cn('flex items-center gap-3 px-3 py-2 rounded-lg transition-colors', activeAgentId === agent.id ? 'bg-accent/20 border border-accent/30' : 'bg-secondary/30')}>
            <div className={cn('w-2 h-2 rounded-full shrink-0', activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40')} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
              <p className="text-xs text-muted-foreground">{agent.role}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ---- MAIN PAGE ----
export default function Page() {
  // Navigation
  const [currentScreen, setCurrentScreen] = useState<'builder' | 'review' | 'history'>('builder')
  const [sidebarExpanded, setSidebarExpanded] = useState(false)

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    industry: '',
    jobTitle: '',
    companySize: '',
    location: '',
    keywords: '',
    personalNotes: '',
  })

  // Campaign generation
  const [loading, setLoading] = useState(false)
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0)
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [campaignSummary, setCampaignSummary] = useState('')
  const [totalProspects, setTotalProspects] = useState(0)
  const [generateError, setGenerateError] = useState('')

  // Review state
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set())
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)
  const [editedEmails, setEditedEmails] = useState<Record<number, { subject: string; body: string }>>({})

  // Sending
  const [sending, setSending] = useState(false)
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false)
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null)
  const [deliveryReport, setDeliveryReport] = useState<DeliveryResult[]>([])

  // History
  const [campaignHistory, setCampaignHistory] = useState<CampaignRecord[]>([])
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)

  // Agents
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Status messages
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

  // Loading message timer
  const loadingTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('prospectflow_campaigns')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setCampaignHistory(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Save history to localStorage whenever it changes
  const saveHistory = useCallback((records: CampaignRecord[]) => {
    setCampaignHistory(records)
    try {
      localStorage.setItem('prospectflow_campaigns', JSON.stringify(records))
    } catch {
      // ignore storage errors
    }
  }, [])

  // Loading message cycling
  useEffect(() => {
    if (loading) {
      setLoadingMsgIndex(0)
      loadingTimerRef.current = setInterval(() => {
        setLoadingMsgIndex(prev => Math.min(prev + 1, LOADING_MESSAGES.length - 1))
      }, 3000)
    } else {
      if (loadingTimerRef.current) {
        clearInterval(loadingTimerRef.current)
        loadingTimerRef.current = null
      }
    }
    return () => {
      if (loadingTimerRef.current) {
        clearInterval(loadingTimerRef.current)
      }
    }
  }, [loading])

  // Get effective prospects (sample or real)
  const effectiveProspects = useMemo(() => {
    if (showSample && prospects.length === 0) return SAMPLE_PROSPECTS
    return prospects
  }, [showSample, prospects])

  // Get effective history
  const effectiveHistory = useMemo(() => {
    if (showSample && campaignHistory.length === 0) return SAMPLE_CAMPAIGNS
    return campaignHistory
  }, [showSample, campaignHistory])

  // Get edited email for a prospect
  const getEditedSubject = (idx: number): string => {
    return editedEmails[idx]?.subject ?? effectiveProspects[idx]?.subject_line ?? ''
  }
  const getEditedBody = (idx: number): string => {
    return editedEmails[idx]?.body ?? effectiveProspects[idx]?.email_body ?? ''
  }

  // ---- HANDLERS ----
  const handleGenerateCampaign = useCallback(async () => {
    const { industry, jobTitle, companySize, location, keywords, personalNotes } = formData
    if (!industry && !jobTitle && !location) {
      setStatusMessage({ type: 'error', message: 'Please provide at least an industry, job title, or location to generate a campaign.' })
      return
    }

    setLoading(true)
    setGenerateError('')
    setStatusMessage(null)
    setSendResult(null)
    setActiveAgentId(COORDINATOR_AGENT_ID)

    const message = `Find prospects and generate a personalized outreach campaign with the following criteria:
Industry: ${industry || 'Any'}
Job Title: ${jobTitle || 'Any'}
Company Size: ${companySize || 'Any'}
Location: ${location || 'Any'}
Keywords: ${keywords || 'None'}
${personalNotes ? `Personalization Notes: ${personalNotes}` : ''}

Search for matching prospects, enrich their data, and generate personalized email drafts for each prospect.`

    try {
      const res = await callAIAgent(message, COORDINATOR_AGENT_ID)
      setActiveAgentId(null)

      if (res?.success) {
        const data = res?.response?.result
        const prospectList = Array.isArray(data?.campaign_prospects)
          ? data.campaign_prospects
          : Array.isArray(data?.result?.campaign_prospects)
          ? data.result.campaign_prospects
          : []
        const summary = data?.campaign_summary ?? data?.result?.campaign_summary ?? ''
        const total = data?.total_prospects ?? data?.result?.total_prospects ?? prospectList.length

        setProspects(prospectList)
        setCampaignSummary(summary)
        setTotalProspects(total)
        setSelectedIndices(new Set(prospectList.map((_: Prospect, i: number) => i)))
        setEditedEmails({})
        setExpandedIndex(null)
        setDeliveryReport([])
        setSendResult(null)

        // Save as draft in history
        const newCampaign: CampaignRecord = {
          id: generateId(),
          date: new Date().toISOString(),
          criteria: { industry, jobTitle, companySize, location, keywords },
          prospects: prospectList,
          summary,
          totalProspects: total,
          status: 'draft',
        }
        saveHistory([newCampaign, ...campaignHistory])

        if (prospectList.length > 0) {
          setCurrentScreen('review')
          setStatusMessage({ type: 'success', message: `Campaign generated with ${prospectList.length} prospect${prospectList.length === 1 ? '' : 's'}. Review and edit emails before sending.` })
        } else {
          setStatusMessage({ type: 'info', message: 'No prospects found for the given criteria. Try broadening your search.' })
        }
      } else {
        setGenerateError('Failed to generate campaign. Please try again.')
        setStatusMessage({ type: 'error', message: 'Failed to generate campaign. The agent returned an error.' })
      }
    } catch (err) {
      setActiveAgentId(null)
      setGenerateError('An unexpected error occurred.')
      setStatusMessage({ type: 'error', message: 'An unexpected error occurred while generating the campaign.' })
    } finally {
      setLoading(false)
    }
  }, [formData, campaignHistory, saveHistory])

  const handleToggleSelect = useCallback((idx: number) => {
    setSelectedIndices(prev => {
      const next = new Set(prev)
      if (next.has(idx)) {
        next.delete(idx)
      } else {
        next.add(idx)
      }
      return next
    })
  }, [])

  const handleSelectAll = useCallback(() => {
    if (selectedIndices.size === effectiveProspects.length) {
      setSelectedIndices(new Set())
    } else {
      setSelectedIndices(new Set(effectiveProspects.map((_, i) => i)))
    }
  }, [selectedIndices.size, effectiveProspects])

  const handleSendEmails = useCallback(async () => {
    setSendConfirmOpen(false)
    setSending(true)
    setSendResult(null)
    setStatusMessage(null)
    setActiveAgentId(EMAIL_DELIVERY_AGENT_ID)

    const selected = Array.from(selectedIndices).map(i => {
      const p = effectiveProspects[i]
      return {
        ...p,
        subject_line: getEditedSubject(i),
        email_body: getEditedBody(i),
      }
    })

    const message = `Send the following approved outreach emails:
${selected.map(p => `
- To: ${p?.email ?? ''}
  Name: ${p?.name ?? ''}
  Subject: ${p?.subject_line ?? ''}
  Body: ${p?.email_body ?? ''}
`).join('\n')}

Send each email via Gmail. Report the delivery status for each.`

    try {
      const res = await callAIAgent(message, EMAIL_DELIVERY_AGENT_ID)
      setActiveAgentId(null)

      if (res?.success) {
        const data = res?.response?.result
        const report = Array.isArray(data?.delivery_report)
          ? data.delivery_report
          : Array.isArray(data?.result?.delivery_report)
          ? data.result.delivery_report
          : []
        const totalSent = data?.total_sent ?? data?.result?.total_sent ?? 0
        const totalFailed = data?.total_failed ?? data?.result?.total_failed ?? 0
        const summary = data?.summary ?? data?.result?.summary ?? ''

        setDeliveryReport(report)
        setSendResult({ success: true, message: `${totalSent} email${totalSent === 1 ? '' : 's'} sent, ${totalFailed} failed. ${summary}` })
        setStatusMessage({ type: totalFailed > 0 ? 'info' : 'success', message: `Delivery complete: ${totalSent} sent, ${totalFailed} failed.` })

        // Update campaign history
        const updatedHistory = campaignHistory.map(c => {
          if (c.id === campaignHistory[0]?.id && c.status === 'draft') {
            return {
              ...c,
              status: (totalFailed > 0 ? 'partial' : 'sent') as 'draft' | 'sent' | 'partial',
              deliveryReport: report,
              totalSent,
              totalFailed,
              deliverySummary: summary,
            }
          }
          return c
        })
        saveHistory(updatedHistory)
      } else {
        setSendResult({ success: false, message: 'Failed to send emails. Please try again.' })
        setStatusMessage({ type: 'error', message: 'Email delivery failed. The agent returned an error.' })
      }
    } catch {
      setActiveAgentId(null)
      setSendResult({ success: false, message: 'An unexpected error occurred while sending emails.' })
      setStatusMessage({ type: 'error', message: 'An unexpected error occurred during email delivery.' })
    } finally {
      setSending(false)
    }
  }, [selectedIndices, effectiveProspects, editedEmails, campaignHistory, saveHistory])

  const handleBackToBuilder = useCallback(() => {
    setCurrentScreen('builder')
    setStatusMessage(null)
    setSendResult(null)
  }, [])

  // ---- RENDER ----
  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside
          className={cn(
            'fixed left-0 top-0 h-full z-40 flex flex-col transition-all duration-300 ease-in-out border-r',
            sidebarExpanded ? 'w-56' : 'w-16'
          )}
          style={{ backgroundColor: 'hsl(20 28% 6%)', borderColor: 'hsl(20 18% 12%)' }}
          onMouseEnter={() => setSidebarExpanded(true)}
          onMouseLeave={() => setSidebarExpanded(false)}
        >
          {/* Sidebar Header */}
          <div className="flex items-center gap-3 px-4 h-16 border-b" style={{ borderColor: 'hsl(20 18% 12%)' }}>
            <button onClick={() => setSidebarExpanded(!sidebarExpanded)} className="p-1">
              <FiMenu className="w-5 h-5 text-foreground" />
            </button>
            {sidebarExpanded && (
              <span className="font-serif font-semibold text-sm text-foreground whitespace-nowrap">ProspectFlow</span>
            )}
          </div>

          {/* Nav Items */}
          <nav className="flex-1 py-4 space-y-1 px-2">
            <button
              onClick={() => { setCurrentScreen('builder'); setStatusMessage(null) }}
              className={cn(
                'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg transition-colors text-sm',
                currentScreen === 'builder' || currentScreen === 'review'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
              )}
              style={(currentScreen === 'builder' || currentScreen === 'review') ? { backgroundColor: 'hsl(20 18% 12%)' } : undefined}
            >
              <FiTarget className="w-5 h-5 shrink-0" style={{ color: currentScreen === 'builder' || currentScreen === 'review' ? 'hsl(36 60% 31%)' : undefined }} />
              {sidebarExpanded && <span className="whitespace-nowrap">Campaign Builder</span>}
            </button>
            <button
              onClick={() => { setCurrentScreen('history'); setStatusMessage(null) }}
              className={cn(
                'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg transition-colors text-sm',
                currentScreen === 'history'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
              )}
              style={currentScreen === 'history' ? { backgroundColor: 'hsl(20 18% 12%)' } : undefined}
            >
              <FiClock className="w-5 h-5 shrink-0" style={{ color: currentScreen === 'history' ? 'hsl(36 60% 31%)' : undefined }} />
              {sidebarExpanded && <span className="whitespace-nowrap">Campaign History</span>}
            </button>
          </nav>

          {/* Sidebar Footer */}
          {sidebarExpanded && (
            <div className="px-4 py-4 border-t" style={{ borderColor: 'hsl(20 18% 12%)' }}>
              <p className="text-xs text-muted-foreground">AI-Powered Prospecting</p>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className={cn('flex-1 min-h-screen transition-all duration-300', sidebarExpanded ? 'ml-56' : 'ml-16')}>
          {/* Top Header */}
          <header className="sticky top-0 z-30 h-16 flex items-center justify-between px-6 border-b border-border bg-background/95 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <FiZap className="w-5 h-5" style={{ color: 'hsl(36 60% 31%)' }} />
              <div>
                <h1 className="font-serif font-semibold text-foreground text-base tracking-wide">ProspectFlow</h1>
                <p className="text-xs text-muted-foreground -mt-0.5">AI-Powered Prospecting & Outreach Engine</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </header>

          {/* Content Area */}
          <div className="p-6 pb-32">
            {/* Status Banner */}
            {statusMessage && (
              <div className="mb-6 max-w-4xl mx-auto">
                <StatusBanner
                  type={statusMessage.type}
                  message={statusMessage.message}
                  onDismiss={() => setStatusMessage(null)}
                />
              </div>
            )}

            {/* ====== CAMPAIGN BUILDER SCREEN ====== */}
            {currentScreen === 'builder' && (
              <div className="max-w-2xl mx-auto space-y-6">
                {loading ? (
                  <Card className="bg-card border-border shadow-xl">
                    <CardContent className="pt-6">
                      <LoadingOverlay messageIndex={loadingMsgIndex} />
                    </CardContent>
                  </Card>
                ) : (
                  <>
                    <div className="text-center space-y-2 mb-8">
                      <h2 className="font-serif font-semibold text-2xl text-foreground">Build Your Campaign</h2>
                      <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                        Define your target audience below. Our AI agents will find matching prospects, enrich their profiles, and draft personalized outreach emails.
                      </p>
                    </div>

                    <Card className="bg-card border-border shadow-xl">
                      <CardHeader>
                        <CardTitle className="font-serif text-lg flex items-center gap-2">
                          <FiSearch className="w-5 h-5" style={{ color: 'hsl(36 60% 31%)' }} />
                          Audience Criteria
                        </CardTitle>
                        <CardDescription className="text-muted-foreground">
                          Specify who you want to reach. The more details you provide, the better the targeting.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="industry" className="text-sm text-foreground flex items-center gap-1.5">
                              <FiBriefcase className="w-3.5 h-3.5 text-muted-foreground" />
                              Industry
                            </Label>
                            <Input
                              id="industry"
                              placeholder={showSample ? 'SaaS / Cloud Computing' : 'e.g. SaaS, FinTech, Healthcare'}
                              value={showSample && !formData.industry ? 'SaaS / Cloud Computing' : formData.industry}
                              onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
                              className="bg-input border-border text-foreground"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="jobTitle" className="text-sm text-foreground flex items-center gap-1.5">
                              <FiUsers className="w-3.5 h-3.5 text-muted-foreground" />
                              Job Title
                            </Label>
                            <Input
                              id="jobTitle"
                              placeholder={showSample ? 'VP of Engineering' : 'e.g. CTO, VP Engineering, Head of Sales'}
                              value={showSample && !formData.jobTitle ? 'VP of Engineering' : formData.jobTitle}
                              onChange={(e) => setFormData(prev => ({ ...prev, jobTitle: e.target.value }))}
                              className="bg-input border-border text-foreground"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="companySize" className="text-sm text-foreground flex items-center gap-1.5">
                              <FiHash className="w-3.5 h-3.5 text-muted-foreground" />
                              Company Size
                            </Label>
                            <Select
                              value={showSample && !formData.companySize ? '201-500' : formData.companySize}
                              onValueChange={(val) => setFormData(prev => ({ ...prev, companySize: val }))}
                            >
                              <SelectTrigger className="bg-input border-border text-foreground">
                                <SelectValue placeholder="Select company size" />
                              </SelectTrigger>
                              <SelectContent className="bg-popover border-border">
                                {COMPANY_SIZES.map(size => (
                                  <SelectItem key={size} value={size} className="text-popover-foreground">{size} employees</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="location" className="text-sm text-foreground flex items-center gap-1.5">
                              <FiMapPin className="w-3.5 h-3.5 text-muted-foreground" />
                              Location
                            </Label>
                            <Input
                              id="location"
                              placeholder={showSample ? 'San Francisco, CA' : 'e.g. New York, London, Remote'}
                              value={showSample && !formData.location ? 'San Francisco, CA' : formData.location}
                              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                              className="bg-input border-border text-foreground"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="keywords" className="text-sm text-foreground flex items-center gap-1.5">
                            <FiGrid className="w-3.5 h-3.5 text-muted-foreground" />
                            Keywords
                          </Label>
                          <Input
                            id="keywords"
                            placeholder={showSample ? 'developer tools, CI/CD, DevOps' : 'Comma-separated keywords, e.g. AI, automation, growth'}
                            value={showSample && !formData.keywords ? 'developer tools, CI/CD, DevOps' : formData.keywords}
                            onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value }))}
                            className="bg-input border-border text-foreground"
                          />
                        </div>

                        <Separator className="bg-border" />

                        <div className="space-y-2">
                          <Label htmlFor="personalNotes" className="text-sm text-foreground flex items-center gap-1.5">
                            <FiFileText className="w-3.5 h-3.5 text-muted-foreground" />
                            Personalization Notes
                            <span className="text-xs text-muted-foreground font-normal">(optional)</span>
                          </Label>
                          <Textarea
                            id="personalNotes"
                            placeholder={showSample ? 'Focus on pain points around scaling engineering teams. Use a consultative, peer-to-peer tone.' : 'Optional: Provide guidance on tone, angle, value propositions, or specific talking points...'}
                            value={showSample && !formData.personalNotes ? 'Focus on pain points around scaling engineering teams. Use a consultative, peer-to-peer tone.' : formData.personalNotes}
                            onChange={(e) => setFormData(prev => ({ ...prev, personalNotes: e.target.value }))}
                            rows={3}
                            className="bg-input border-border text-foreground"
                          />
                        </div>

                        {generateError && (
                          <StatusBanner type="error" message={generateError} onDismiss={() => setGenerateError('')} />
                        )}

                        <Button
                          onClick={handleGenerateCampaign}
                          disabled={loading}
                          className="w-full h-12 text-sm font-semibold transition-all duration-200"
                          style={{ backgroundColor: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}
                        >
                          {loading ? (
                            <span className="flex items-center gap-2"><FiLoader className="w-4 h-4 animate-spin" /> Generating...</span>
                          ) : (
                            <span className="flex items-center gap-2"><FiTarget className="w-4 h-4" /> Generate Campaign</span>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </>
                )}

                {/* Agent Status */}
                <AgentStatusPanel activeAgentId={activeAgentId} />
              </div>
            )}

            {/* ====== CAMPAIGN REVIEW SCREEN ====== */}
            {currentScreen === 'review' && (
              <div className="max-w-5xl mx-auto space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <button onClick={handleBackToBuilder} className="p-2 rounded-lg hover:bg-secondary/40 transition-colors">
                      <FiArrowLeft className="w-5 h-5 text-foreground" />
                    </button>
                    <div>
                      <h2 className="font-serif font-semibold text-xl text-foreground">Campaign Review</h2>
                      <p className="text-sm text-muted-foreground">
                        {effectiveProspects.length} prospect{effectiveProspects.length === 1 ? '' : 's'} found
                        {campaignSummary ? ' -- ' : ''}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="border-border text-foreground text-xs px-3 py-1">
                    {selectedIndices.size} of {effectiveProspects.length} selected
                  </Badge>
                </div>

                {campaignSummary && (
                  <Card className="bg-card border-border shadow-lg">
                    <CardContent className="py-4">
                      <div className="text-sm text-muted-foreground">{renderMarkdown(campaignSummary)}</div>
                    </CardContent>
                  </Card>
                )}

                {/* Send Result */}
                {sendResult && (
                  <StatusBanner
                    type={sendResult.success ? 'success' : 'error'}
                    message={sendResult.message}
                    onDismiss={() => setSendResult(null)}
                  />
                )}

                {/* Delivery Report */}
                {deliveryReport.length > 0 && (
                  <Card className="bg-card border-border shadow-lg">
                    <CardHeader className="pb-3">
                      <CardTitle className="font-serif text-sm flex items-center gap-2">
                        <FiInbox className="w-4 h-4 text-accent" />
                        Delivery Report
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {deliveryReport.map((r, idx) => {
                        const isOk = r?.status === 'delivered' || r?.status === 'sent' || r?.status === 'success'
                        return (
                          <div key={idx} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {isOk ? <FiCheckCircle className="w-4 h-4 text-green-400 shrink-0" /> : <FiXCircle className="w-4 h-4 text-red-400 shrink-0" />}
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{r?.recipient_name ?? 'Unknown'}</p>
                                <p className="text-xs text-muted-foreground truncate">{r?.recipient_email ?? ''}</p>
                              </div>
                            </div>
                            <div className="text-right ml-4">
                              <Badge className={cn('text-xs border', isOk ? 'bg-green-900/40 text-green-400 border-green-700/50' : 'bg-red-900/40 text-red-400 border-red-700/50')}>
                                {r?.status ?? 'unknown'}
                              </Badge>
                              {r?.error && <p className="text-xs text-red-400 mt-1">{r.error}</p>}
                            </div>
                          </div>
                        )
                      })}
                    </CardContent>
                  </Card>
                )}

                {/* Prospect Table */}
                {effectiveProspects.length === 0 ? (
                  <Card className="bg-card border-border shadow-lg">
                    <CardContent className="py-16 text-center">
                      <FiUsers className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                      <p className="text-foreground font-serif font-semibold mb-2">No prospects yet</p>
                      <p className="text-sm text-muted-foreground mb-4">Generate a campaign first to see prospects here.</p>
                      <Button onClick={handleBackToBuilder} variant="outline" className="border-border text-foreground">
                        <FiArrowLeft className="w-4 h-4 mr-2" /> Back to Builder
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-card border-border shadow-xl overflow-hidden">
                    <ScrollArea className="max-h-[calc(100vh-320px)]">
                      {/* Table Header */}
                      <div className="sticky top-0 z-10 flex items-center gap-4 px-6 py-3 border-b border-border text-xs text-muted-foreground uppercase tracking-wider bg-card">
                        <div className="w-8 shrink-0">
                          <Checkbox
                            checked={selectedIndices.size === effectiveProspects.length && effectiveProspects.length > 0}
                            onCheckedChange={handleSelectAll}
                          />
                        </div>
                        <div className="flex-1 min-w-0 grid grid-cols-12 gap-4">
                          <span className="col-span-3">Name</span>
                          <span className="col-span-3">Company</span>
                          <span className="col-span-2">Role</span>
                          <span className="col-span-3">Email Preview</span>
                          <span className="col-span-1 text-right">Status</span>
                        </div>
                        <div className="w-8 shrink-0" />
                      </div>

                      {/* Table Rows */}
                      {effectiveProspects.map((prospect, idx) => {
                        const isSelected = selectedIndices.has(idx)
                        const isExpanded = expandedIndex === idx
                        const deliveryItem = deliveryReport.find(r => r?.recipient_email === prospect?.email)
                        const deliveryStatus = deliveryItem?.status

                        return (
                          <div key={idx} className="border-b border-border/50 last:border-0">
                            <div
                              className={cn(
                                'flex items-center gap-4 px-6 py-4 cursor-pointer transition-colors',
                                isExpanded ? 'bg-secondary/20' : 'hover:bg-secondary/10',
                                isSelected ? '' : 'opacity-70'
                              )}
                              onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                            >
                              <div className="w-8 shrink-0" onClick={(e) => e.stopPropagation()}>
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => handleToggleSelect(idx)}
                                />
                              </div>
                              <div className="flex-1 min-w-0 grid grid-cols-12 gap-4 items-center">
                                <div className="col-span-3 min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">{prospect?.name ?? 'Unknown'}</p>
                                  <p className="text-xs text-muted-foreground truncate">{prospect?.email ?? ''}</p>
                                </div>
                                <div className="col-span-3 min-w-0">
                                  <p className="text-sm text-foreground truncate">{prospect?.company ?? 'N/A'}</p>
                                  <p className="text-xs text-muted-foreground truncate">{prospect?.industry ?? ''}</p>
                                </div>
                                <div className="col-span-2 min-w-0">
                                  <p className="text-sm text-foreground truncate">{prospect?.job_title ?? 'N/A'}</p>
                                </div>
                                <div className="col-span-3 min-w-0">
                                  <p className="text-xs text-muted-foreground truncate">{getEditedSubject(idx)}</p>
                                </div>
                                <div className="col-span-1 text-right">
                                  {deliveryStatus ? (
                                    <Badge className={cn('text-xs border', (deliveryStatus === 'delivered' || deliveryStatus === 'sent' || deliveryStatus === 'success') ? 'bg-green-900/40 text-green-400 border-green-700/50' : 'bg-red-900/40 text-red-400 border-red-700/50')}>
                                      {deliveryStatus}
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-xs border-border text-muted-foreground">Draft</Badge>
                                  )}
                                </div>
                              </div>
                              <div className="w-8 shrink-0 flex justify-center">
                                {isExpanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
                              </div>
                            </div>

                            {/* Expanded Row */}
                            {isExpanded && (
                              <ProspectExpandedRow
                                prospect={prospect}
                                editedSubject={getEditedSubject(idx)}
                                editedBody={getEditedBody(idx)}
                                onSubjectChange={(val) => setEditedEmails(prev => ({
                                  ...prev,
                                  [idx]: { subject: val, body: prev[idx]?.body ?? prospect?.email_body ?? '' }
                                }))}
                                onBodyChange={(val) => setEditedEmails(prev => ({
                                  ...prev,
                                  [idx]: { subject: prev[idx]?.subject ?? prospect?.subject_line ?? '', body: val }
                                }))}
                              />
                            )}
                          </div>
                        )
                      })}
                    </ScrollArea>
                  </Card>
                )}

                {/* Agent Status */}
                <AgentStatusPanel activeAgentId={activeAgentId} />

                {/* Fixed Bottom Action Bar */}
                {effectiveProspects.length > 0 && deliveryReport.length === 0 && (
                  <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur-sm">
                    <div className={cn('flex items-center justify-between px-6 py-4 max-w-5xl mx-auto transition-all duration-300', sidebarExpanded ? 'ml-56' : 'ml-16')}>
                      <div className="flex items-center gap-4">
                        <Checkbox
                          checked={selectedIndices.size === effectiveProspects.length && effectiveProspects.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                        <span className="text-sm text-muted-foreground">
                          {selectedIndices.size} prospect{selectedIndices.size === 1 ? '' : 's'} selected
                        </span>
                      </div>
                      <Button
                        onClick={() => setSendConfirmOpen(true)}
                        disabled={selectedIndices.size === 0 || sending}
                        className="px-6 h-10 text-sm font-semibold"
                        style={{ backgroundColor: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}
                      >
                        {sending ? (
                          <span className="flex items-center gap-2"><FiLoader className="w-4 h-4 animate-spin" /> Sending...</span>
                        ) : (
                          <span className="flex items-center gap-2"><FiSend className="w-4 h-4" /> Approve & Send ({selectedIndices.size})</span>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ====== CAMPAIGN HISTORY SCREEN ====== */}
            {currentScreen === 'history' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-serif font-semibold text-xl text-foreground">Campaign History</h2>
                    <p className="text-sm text-muted-foreground">Review past campaigns and their delivery statuses</p>
                  </div>
                  <Badge variant="outline" className="border-border text-muted-foreground text-xs">
                    {effectiveHistory.length} campaign{effectiveHistory.length === 1 ? '' : 's'}
                  </Badge>
                </div>

                {effectiveHistory.length === 0 ? (
                  <Card className="bg-card border-border shadow-lg">
                    <CardContent className="py-16 text-center">
                      <FiClock className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                      <p className="text-foreground font-serif font-semibold mb-2">No campaigns yet</p>
                      <p className="text-sm text-muted-foreground mb-4">
                        Your campaign history will appear here after you generate your first campaign.
                      </p>
                      <Button onClick={() => setCurrentScreen('builder')} variant="outline" className="border-border text-foreground">
                        <FiTarget className="w-4 h-4 mr-2" /> Create Campaign
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {effectiveHistory.map((campaign) => (
                      <CampaignHistoryCard
                        key={campaign?.id ?? 'unknown'}
                        campaign={campaign}
                        isExpanded={expandedHistoryId === campaign?.id}
                        onToggle={() => setExpandedHistoryId(expandedHistoryId === campaign?.id ? null : campaign?.id ?? null)}
                      />
                    ))}
                  </div>
                )}

                {/* Agent Status */}
                <AgentStatusPanel activeAgentId={activeAgentId} />
              </div>
            )}
          </div>
        </main>

        {/* Confirmation Dialog */}
        <Dialog open={sendConfirmOpen} onOpenChange={setSendConfirmOpen}>
          <DialogContent className="bg-card border-border text-card-foreground">
            <DialogHeader>
              <DialogTitle className="font-serif text-lg">Confirm Email Delivery</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                You are about to send personalized outreach emails to {selectedIndices.size} prospect{selectedIndices.size === 1 ? '' : 's'}. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-2 max-h-48 overflow-y-auto">
              {Array.from(selectedIndices).map(i => {
                const p = effectiveProspects[i]
                if (!p) return null
                return (
                  <div key={i} className="flex items-center gap-3 py-1.5 text-sm">
                    <FiMail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="text-foreground font-medium">{p?.name ?? 'Unknown'}</span>
                    <span className="text-muted-foreground text-xs truncate">{p?.email ?? ''}</span>
                  </div>
                )
              })}
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setSendConfirmOpen(false)} className="border-border text-foreground">
                Cancel
              </Button>
              <Button
                onClick={handleSendEmails}
                disabled={sending}
                style={{ backgroundColor: 'hsl(36 60% 31%)', color: 'hsl(35 20% 95%)' }}
              >
                {sending ? (
                  <span className="flex items-center gap-2"><FiLoader className="w-4 h-4 animate-spin" /> Sending...</span>
                ) : (
                  <span className="flex items-center gap-2"><FiSend className="w-4 h-4" /> Send {selectedIndices.size} Email{selectedIndices.size === 1 ? '' : 's'}</span>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
