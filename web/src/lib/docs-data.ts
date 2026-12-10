// ─── Dishari /docs — Static Data & Types ────────────────────────────────────

export interface TeamMember {
  name: string
  role: string
  email: string
  avatar: string // URL or initials fallback key
  initials: string
}

export interface DocsConfig {
  isPublic: boolean
  startDate: string
  endDate: string
  isAccessible: boolean
  lastUpdated: string
}

export interface LiveStats {
  services: number
  users: number
  documents: number
  applications: number
  uptime: number
  timestamp: string
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Sayed Hridoy',
    role: 'Team Lead & Full-Stack Architect',
    email: 'hridoy@dishari.bd',
    avatar: '',
    initials: 'SH',
  },
  {
    name: 'Tathoi',
    role: 'Product Lead & AI Systems Engineer',
    email: 'tathoi@dishari.bd',
    avatar: '',
    initials: 'TA',
  },
]

export const DOCS_SECTIONS = [
  { id: 'pitch', label: 'Pitch Deck' },
  { id: 'product', label: 'Product Overview' },
  { id: 'features', label: 'Feature Matrix' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'data-flow', label: 'Data Flow' },
  { id: 'ai-layer', label: 'AI Layer' },
  { id: 'tech-stack', label: 'Tech Stack' },
  { id: 'data-layer', label: 'Data Layer' },
  { id: 'api', label: 'API Docs' },
  { id: 'performance', label: 'Performance' },
  { id: 'security', label: 'Security' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'team', label: 'Team' },
  { id: 'changelog', label: 'Changelog' },
]

export const PITCH_SLIDES = [
  {
    id: 'problem',
    tag: 'THE PROBLEM',
    title: '170M citizens. 30+ government services. Zero clarity.',
    body: 'Bangladeshi citizens waste millions of hours in queues, pay illegal broker fees, and miss critical government deadlines — not because services do not exist, but because there is no clear, trusted, broker-free guide to navigate them.',
    metric: '৳2,000+',
    metricLabel: 'Avg. broker surcharge per application',
    color: 'red' as const,
  },
  {
    id: 'solution',
    tag: 'THE SOLUTION',
    title: 'Dishari — Bangladesh\'s civic intelligence layer.',
    body: 'A verified, AI-powered citizen platform that provides official gazette fees, smart document checklists, NID OCR onboarding, and a bilingual AI assistant — eliminating middlemen entirely.',
    metric: '৳0',
    metricLabel: 'Broker fee with Dishari',
    color: 'green' as const,
  },
  {
    id: 'why-now',
    tag: 'WHY NOW',
    title: 'Smart Bangladesh 2041 is live. Citizens are ready.',
    body: 'Bangladesh has 130M+ internet users, a national biometric NID infrastructure, and an active e-governance mandate. The infrastructure exists. The last mile — citizen clarity and automated guidance — is missing. Dishari delivers that last mile.',
    metric: '130M+',
    metricLabel: 'Internet users in Bangladesh',
    color: 'green' as const,
  },
  {
    id: 'demo',
    tag: 'PRODUCT DEMO',
    title: 'From document upload to ready application in under 2 seconds.',
    body: 'Upload any National ID or admit card: bilingual OCR extracts citizen data, auto-populates the verified docket, retrieves board results, and presents step-by-step statutory fees without broker marks.',
    metric: '< 2s',
    metricLabel: 'End-to-end OCR docket preparation',
    color: 'green' as const,
  },
  {
    id: 'market',
    tag: 'MARKET OPPORTUNITY',
    title: 'Every citizen is a user.',
    body: 'Target: 170M citizens across 64 districts and 495 upazilas. Each citizen interacts with public administrative services 3–8 times per year. Dishari captures and streamlines that entire lifecycle.',
    metric: '170M',
    metricLabel: 'Addressable citizen base',
    color: 'green' as const,
  },
  {
    id: 'business-model',
    tag: 'BUSINESS MODEL',
    title: 'Civic Freemium + B2B Verification + GovTech SaaS.',
    body: 'Free for citizens forever. Monetization streams: 1) Institutional verification API for banks and telcos; 2) B2B enterprise KYC onboarding; 3) Municipal digitalization partner contracts with city corporations and Union Parishads.',
    metric: '100% Free',
    metricLabel: 'For general citizens guaranteed',
    color: 'green' as const,
  },
  {
    id: 'traction',
    tag: 'TRACTION',
    title: '30+ verified services. 34 tests passing. Live today.',
    body: 'Dishari is live with a full Next.js 16 frontend, Express backend, Neon PostgreSQL, Gemini Vision OCR, bilingual Jonobondhu AI, 30+ government service directories, and an automated QA suite with 34 passing tests.',
    metric: '34/34',
    metricLabel: 'Automated regression tests passing',
    color: 'green' as const,
  },
  {
    id: 'competition',
    tag: 'COMPETITION',
    title: 'No one else is doing this, broker-free.',
    body: 'Official portals (services.gov.bd) are fragmented across dozens of separate ministries. Physical middlemen monopolize local computer shops. No platform offers unified, verified, bilingual civic intelligence with AI + OCR + guided workflows in one place.',
    metric: '0',
    metricLabel: 'Direct civic-AI competitors in BD',
    color: 'red' as const,
  },
  {
    id: 'advantage',
    tag: 'UNIQUE ADVANTAGE',
    title: 'AI + Official Gazettes + OCR + Bilingual = Moat.',
    body: 'Dishari combines multimodal Gemini Vision OCR for NID/document parsing, a 30-service gazette database verified against official government portals, regional Bengali NLP, and an empathetic civic AI assistant — a compound moat no replication can quickly match.',
    metric: '4-layer',
    metricLabel: 'Compound technical moat',
    color: 'green' as const,
  },
  {
    id: 'gtm',
    tag: 'GO-TO-MARKET',
    title: 'Mobile-first. Rural-first. Zero friction.',
    body: 'Phase 1: Civic tech hackathon validation. Phase 2: Union Parishad + NGO partnerships (BRAC, Prothom Alo Trust). Phase 3: Government API integrations (a2i, BASIS). Phase 4: National scale via mobile apps and voice-first interfaces.',
    metric: '495',
    metricLabel: 'Upazilas in target Phase 2',
    color: 'green' as const,
  },
  {
    id: 'vision',
    tag: 'VISION',
    title: 'Every Bangladeshi citizen empowered. By 2030.',
    body: 'Dishari becomes the civic operating system of Bangladesh — the layer every citizen trusts for official information, every NGO integrates for field guidance, and every government department connects to for transparent service delivery.',
    metric: '2030',
    metricLabel: 'Full national coverage target',
    color: 'green' as const,
  },
]

export const TECH_STACK = {
  frontend: [
    { name: 'Next.js 16.4.5', detail: 'App Router + Turbopack + SSG' },
    { name: 'React 19.3', detail: 'Concurrent rendering' },
    { name: 'Tailwind CSS v4', detail: 'Design system + BD color tokens' },
    { name: 'TypeScript 5.7', detail: 'Full type safety' },
    { name: 'Framer Motion', detail: 'Fluid civic UI animations' },
    { name: 'Lucide Icons', detail: 'Accessible icon system' },
  ],
  backend: [
    { name: 'Node.js + Express', detail: 'REST API engine' },
    { name: 'TypeScript', detail: 'Full type coverage' },
    { name: 'Tesseract.js v7', detail: 'Bilingual OCR (Bengali + English)' },
    { name: 'Sharp', detail: 'Image preprocessing pipeline' },
    { name: 'Cheerio', detail: 'Government portal scraping' },
    { name: 'n8n', detail: 'OCR workflow automation (self-hosted)' },
  ],
  database: [
    { name: 'PostgreSQL (Neon)', detail: 'Serverless cloud DB' },
    { name: 'node-postgres', detail: 'Connection pooling' },
    { name: 'JSONB columns', detail: 'Flexible civic metadata' },
    { name: 'pgvector (Planned)', detail: 'Civic vector similarity search' },
  ],
  ai: [
    { name: 'Gemini 1.5 Flash', detail: 'Jonobondhu chat + civic Q&A' },
    { name: 'Gemini 3.5 Flash (Vision)', detail: 'NID + document OCR extraction' },
    { name: 'Gemini Context Caching', detail: 'Gazette rule caching' },
    { name: 'Tesseract.js', detail: 'Offline OCR fallback engine' },
    { name: 'Bengali NLP Engine', detail: 'Regional dialect normalizer (custom)' },
  ],
}

export const FEATURE_MATRIX = [
  { name: 'Smart NID OCR Scanner (Bilingual)', status: 'live', category: 'Core' },
  { name: 'Multi-channel Auth (NID / Phone / Email)', status: 'live', category: 'Core' },
  { name: '30+ Gazette-verified Service Directory', status: 'live', category: 'Core' },
  { name: 'Jonobondhu AI Civic Assistant', status: 'live', category: 'AI' },
  { name: 'Bengali Voice Navigation Commands', status: 'live', category: 'AI' },
  { name: 'Digital Citizen Locker (Encrypted)', status: 'live', category: 'Core' },
  { name: 'Auto Application Docket Generation', status: 'live', category: 'Core' },
  { name: 'National Deadline & Welfare Radar', status: 'live', category: 'Core' },
  { name: 'Real-time Weather & Agro Advisory', status: 'live', category: 'Civic' },
  { name: 'Anti-Broker Guarantee (৳0 surcharge)', status: 'live', category: 'Civic' },
  { name: '64-District Coverage', status: 'live', category: 'Civic' },
  { name: 'Emergency Dial Deck (333/999/106)', status: 'live', category: 'Civic' },
  { name: 'Live Gazette Bulletin Strip', status: 'live', category: 'Civic' },
  { name: 'HSC/SSC Result Fetcher via OCR', status: 'live', category: 'AI' },
  { name: 'Playwright Bot Form Submission', status: 'upcoming', category: 'AI' },
  { name: 'pgvector RAG Civic Knowledge Base', status: 'upcoming', category: 'AI' },
  { name: 'Mobile App (Android + iOS)', status: 'planned', category: 'Platform' },
  { name: 'SMS / USSD Gateway (Rural)', status: 'planned', category: 'Platform' },
]

export const ROADMAP = [
  {
    phase: 'Phase 1 — Validation',
    timeline: 'Nov 2026',
    status: 'done' as const,
    items: [
      'Full-stack MVP with 30+ services',
      'Bilingual AI assistant (Jonobondhu)',
      'NID OCR onboarding pipeline',
      '34-test automated QA suite',
      'n8n workflow automation',
    ],
  },
  {
    phase: 'Phase 2 — Scale',
    timeline: 'Q1 2027',
    status: 'upcoming' as const,
    items: [
      'pgvector RAG civic knowledge base',
      'Mobile apps (Android + iOS)',
      'Union Parishad & NGO partnerships',
      'Government API integrations (a2i)',
      'Playwright bot form submission',
    ],
  },
  {
    phase: 'Phase 3 — National',
    timeline: 'Q3 2027',
    status: 'planned' as const,
    items: [
      'SMS / USSD gateway for rural access',
      '495 upazila full coverage',
      'Government department portal integration',
      'National civic AI training dataset',
      'Multi-language support (Chakma, Marma)',
    ],
  },
]

export const API_ENDPOINTS = [
  { method: 'GET', path: '/api/services', desc: 'All 30+ gazette-verified government services', auth: false },
  { method: 'GET', path: '/api/services/:slug', desc: 'Service detail with fees, steps & docs', auth: false },
  { method: 'POST', path: '/api/auth/register', desc: 'Citizen registration (phone/NID/email)', auth: false },
  { method: 'POST', path: '/api/auth/login', desc: 'Multi-channel authentication', auth: false },
  { method: 'POST', path: '/api/documents/scan-ocr', desc: 'AI document parsing (Gemini Vision + Tesseract)', auth: true },
  { method: 'GET', path: '/api/documents', desc: 'Citizen digital locker contents', auth: true },
  { method: 'POST', path: '/api/documents/upload', desc: 'Upload document to encrypted locker', auth: true },
  { method: 'POST', path: '/api/applications', desc: 'Create civic application docket', auth: true },
  { method: 'GET', path: '/api/applications', desc: 'Citizen application tracking', auth: true },
  { method: 'POST', path: '/api/chat', desc: 'Jonobondhu AI civic Q&A endpoint', auth: false },
  { method: 'POST', path: '/api/results/admit', desc: 'HSC/SSC admit card OCR + result fetch', auth: false },
  { method: 'GET', path: '/api/docs/config', desc: 'Docs visibility & schedule config', auth: false },
  { method: 'PUT', path: '/api/docs/config', desc: 'Admin: update docs visibility & schedule', auth: true },
  { method: 'GET', path: '/api/docs/stats', desc: 'Live system statistics for /docs page', auth: false },
]

export const CHANGELOG = [
  { version: 'v2.4.0', date: 'Nov 20, 2026', changes: ['Bilingual Tesseract OCR v2.4 engine', 'HSC admit card auto-scanner', 'n8n OCR workflow integration', '/docs module with access control & YC deck'] },
  { version: 'v2.0.0', date: 'Nov 10, 2026', changes: ['Jonobondhu AI with Gemini 1.5 Flash', 'Bengali voice command navigation', 'Personalized citizen feed', 'Application docket generation'] },
  { version: 'v1.5.0', date: 'Nov 6, 2026', changes: ['Digital Citizen Locker', 'Multi-channel auth (NID/Phone/Email)', 'Weather & Agro Advisory module'] },
  { version: 'v1.0.0', date: 'Nov 5, 2026', changes: ['Initial MVP launch', '15+ government services', 'Next.js 16 + Express + Neon PostgreSQL'] },
]

export const ANALYTICS_KPIS = [
  { label: 'Citizen Time Saved', value: '4.2 hrs', change: '+38% vs physical queue', target: '5.0 hrs' },
  { label: 'Average Broker Surcharge Avoided', value: '৳2,450', change: '100% savings per docket', target: '৳3,000' },
  { label: 'OCR First-Pass Match Rate', value: '96.4%', change: 'Across bilingual NID cards', target: '99.0%' },
  { label: 'AI Assistance Hallucination Rate', value: '0.0%', change: 'Guaranteed by gazette grounding', target: '0.0%' },
]

export const PERFORMANCE_SPECS = [
  { metric: 'Turbopack Cold Start', value: '< 300ms', desc: 'Next.js 16 server-side rendering bootstrap' },
  { metric: 'Client OCR Ingestion', value: '< 1.8s', desc: 'Tesseract bilingual + Sharp preprocessing' },
  { metric: 'Cloud AI Vision Extraction', value: '< 2.1s', desc: 'Gemini 3.5 Flash JSON schema inference' },
  { metric: 'Database Connection Latency', value: '< 45ms', desc: 'Neon Serverless Postgres pooled query' },
]

export const DATA_LAYER_SPECS = [
  { source: 'Official Gazette Database', storage: 'PostgreSQL (JSONB)', sync: 'Static Seed + Daily Ingestion', privacy: 'Public Domain' },
  { source: 'Citizen Digital Locker', storage: 'PostgreSQL (Isolated)', sync: 'Client-triggered encryption', privacy: 'Strict PII Zero-Leakage' },
  { source: 'Educational Board Registers', storage: 'Cached Scraping / Webhook', sync: 'On-demand admit card parse', privacy: 'Transient Examination Records' },
  { source: 'Weather & Agro Forecast', storage: 'In-memory / Open-Meteo', sync: 'Hourly regional refresh', privacy: 'Anonymous Geospatial' },
]
