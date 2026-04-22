'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from '@google/genai';
import { 
  LucideLayoutDashboard, 
  LucideCpu, 
  LucideDatabase, 
  LucideShare2, 
  LucideSettings, 
  LucideSearch, 
  LucideBell, 
  LucideChevronRight,
  LucidePlus,
  LucideWorkflow,
  LucideActivity,
  LucideLayers,
  LucideTerminal,
  LucideZap,
  LucideCode2,
  LucideGlobe,
  LucideShieldCheck,
  LucideCopy,
  LucideCheck,
  LucideLoader2,
  LucideEye,
  LucideShoppingCart,
  LucideMessageSquare,
  LucideGithub,
  LucidePalette,
  LucideSparkles,
  LucideFileText,
  LucideBookOpen,
  LucideFileCode,
  LucideDownload,
  LucideSliders,
  LucideBox,
  LucidePipette,
  LucideWind,
  LucideGlassWater,
  LucideSparkles as LucideLumina,
  LucideX,
  LucideTrophy,
  LucideBarChart3,
  LucideMegaphone,
  LucideNetwork,
  LucideLayout,
  LucideUserCheck,
  LucideHelpCircle,
  LucideArrowUpCircle,
  LucideHistory,
  LucideRadar,
  LucideGlobe2,
  LucidePieChart,
  LucideLineChart,
  LucideTarget,
  LucideShieldAlert,
  LucideBriefcase,
  LucideImage,
  LucideType,
  LucideGitPullRequest,
  LucideGitBranch,
  LucideGitCommit,
  LucideRocket,
  LucideUsers,
  LucideHistory as LucideLog,
  LucideClipboardList,
  LucideComponent,
  LucideLink,
  LucideFastForward,
  LucideCheckCircle2,
  LucideAlertTriangle
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Stage, Layer, Rect, Text, Group, Circle } from 'react-konva';
import { cn } from '@/lib/utils';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc,
  deleteDoc,
  orderBy,
  limit
} from 'firebase/firestore';

// --- Types ---
type Screen = 'dashboard' | 'builder' | 'vault' | 'connect' | 'market' | 'docs' | 'lumina' | 'export' | 'mutation' | 'install' | 'palette' | 'gradient_lab' | 'figma_bridge' | 'ad_suite' | 'palette_visualizer' | 'creative' | 'partner_studio' | 'sitemap' | 'seo_suite' | 'active_nodes' | 'collaboration' | 'activity_log' | 'typesetting' | 'inventory' | 'deploy_success';

interface DesignComponent {
  name: string;
  category: string;
  description: string;
  architecture: {
    layout: string;
    elements: string[];
    styling: {
      base: string;
      accents: string;
    };
  };
  tokens: {
    color: string;
    density: string;
    motion: string;
    typography?: { primary: string; scale: string };
  };
  codeSnippet: string;
}

interface ProjectLicense {
  id: string;
  domain: string;
  status: 'active' | 'expired' | 'pending';
  plan: string;
  expiry: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface User {
  email: string;
  role: 'admin' | 'tester';
}

interface Project {
  id: string;
  name: string;
  status: 'active' | 'deploying' | 'idle';
  latency: string;
  components: number;
  lastSync?: string;
  ownerId: string;
}

interface SynthesisResult {
  id: string;
  name: string;
  category: string;
  description: string;
  architecture: any;
  tokens: any;
  codeSnippet: string;
  projectId: string;
  authorId: string;
  notes?: string;
  createdAt: any;
}

export default function AetherPlatform() {
  const [activeScreen, setActiveScreen] = useState<Screen>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // --- Live State ---
  const [projects, setProjects] = useState<Project[]>([]);
  const [results, setResults] = useState<SynthesisResult[]>([]);
  const [licenses, setLicenses] = useState<ProjectLicense[]>([]);
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Retry logic for newly created users where the doc might not be instant
        let userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        
        if (!userDoc.exists()) {
           await new Promise(resolve => setTimeout(resolve, 1000));
           userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        }

        if (userDoc.exists()) {
          setUser({
            email: firebaseUser.email!,
            role: (userDoc.data().role as 'admin' | 'tester') || 'tester'
          });
        }
      } else {
        setUser(null);
      }
      setIsInitializing(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // --- Data Sync ---
  useEffect(() => {
    if (!auth.currentUser) return;

    const projectsQuery = query(
      collection(db, 'projects'),
      where('ownerId', '==', auth.currentUser.uid)
    );

    const resultsQuery = query(
      collection(db, 'synthesis_results'),
      where('authorId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const licensesQuery = query(
      collection(db, 'licenses'),
      where('ownerId', '==', auth.currentUser.uid)
    );

    const unsubProjects = onSnapshot(projectsQuery, (snapshot) => {
      setProjects(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Project)));
    });

    const unsubResults = onSnapshot(resultsQuery, (snapshot) => {
      setResults(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SynthesisResult)));
    });

    const unsubLicenses = onSnapshot(licensesQuery, (snapshot) => {
      setLicenses(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ProjectLicense)));
    });

    return () => {
      unsubProjects();
      unsubResults();
      unsubLicenses();
    };
  }, [user]);

  const createProject = async () => {
    if (!auth.currentUser) return;
    setIsCreatingProject(true);
    try {
      await addDoc(collection(db, 'projects'), {
        name: `New Project ${projects.length + 1}`,
        status: 'active',
        latency: '32ms',
        components: 0,
        ownerId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Project Creation Failed:", err);
    } finally {
      setIsCreatingProject(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#0A0A0B]">
        <div className="flex flex-col items-center gap-4">
          <LucideLoader2 className="w-10 h-10 text-blue-600 animate-spin" />
          <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Waking Neural Engine...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#0A0A0B] font-sans selection:bg-blue-600 selection:text-white">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-[#1F1F22] flex flex-col p-4 bg-[#0D0D0E] relative z-20">
        <div className="flex items-center gap-3 px-2 mb-10 group cursor-pointer">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center shadow-[0_0_15px_rgba(79,70,229,0.4)] group-hover:scale-110 transition-transform">
            <LucideCpu className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold tracking-tight text-lg text-white">Aether<span className="text-indigo-500">Studio</span></span>
        </div>

        <nav className="flex-1 space-y-1">
          <NavItem 
            icon={<LucideLayoutDashboard className="w-4 h-4" />} 
            label="Dashboard" 
            active={activeScreen === 'dashboard'} 
            onClick={() => setActiveScreen('dashboard')} 
          />
          <NavItem 
            icon={<LucideWorkflow className="w-4 h-4" />} 
            label="Innovation Studio" 
            active={activeScreen === 'builder'} 
            onClick={() => setActiveScreen('builder')} 
          />
          <NavItem 
            icon={<LucideDatabase className="w-4 h-4" />} 
            label="Intelligence Vault" 
            active={activeScreen === 'vault'} 
            onClick={() => setActiveScreen('vault')} 
          />
          <NavItem 
            icon={<LucideShare2 className="w-4 h-4" />} 
            label="Deployment Hub" 
            active={activeScreen === 'connect'} 
            onClick={() => setActiveScreen('connect')} 
          />
          <NavItem 
            icon={<LucideShoppingCart className="w-4 h-4" />} 
            label="Marketplace" 
            active={activeScreen === 'market'} 
            onClick={() => setActiveScreen('market')} 
          />
          <NavItem 
            icon={<LucideBookOpen className="w-4 h-4" />} 
            label="Developer Docs" 
            active={activeScreen === 'docs'} 
            onClick={() => setActiveScreen('docs')} 
          />
          
          <div className="pt-4 pb-2 px-4">
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-600">Lumina Engine</span>
          </div>
          
          <NavItem 
            icon={<LucideLumina className="w-4 h-4 text-cyan-400" />} 
            label="Design System" 
            active={activeScreen === 'lumina'} 
            onClick={() => setActiveScreen('lumina')} 
          />
          <NavItem 
            icon={<LucideWind className="w-4 h-4 text-orange-400" />} 
            label="Gradient Lab" 
            active={activeScreen === 'gradient_lab'} 
            onClick={() => setActiveScreen('gradient_lab')} 
          />
          <NavItem 
            icon={<LucidePalette className="w-4 h-4 text-emerald-400" />} 
            label="Palette Visualizer" 
            active={activeScreen === 'palette_visualizer'} 
            onClick={() => setActiveScreen('palette_visualizer')} 
          />
          <NavItem 
            icon={<LucideSliders className="w-4 h-4 text-amber-400" />} 
            label="Mutation Control" 
            active={activeScreen === 'mutation'} 
            onClick={() => setActiveScreen('mutation')} 
          />
          <NavItem 
            icon={<LucideType className="w-4 h-4 text-purple-400" />} 
            label="Neural Typesetting" 
            active={activeScreen === 'typesetting'} 
            onClick={() => setActiveScreen('typesetting')} 
          />
          
          <div className="pt-4 pb-2 px-4">
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-600">Ecosystem</span>
          </div>
          
          <NavItem 
            icon={<LucideTrophy className="w-4 h-4 text-amber-500" />} 
            label="Partner Studio" 
            active={activeScreen === 'partner_studio'} 
            onClick={() => setActiveScreen('partner_studio')} 
          />
          <NavItem 
            icon={<LucideNetwork className="w-4 h-4 text-blue-500" />} 
            label="Project Sitemap" 
            active={activeScreen === 'sitemap'} 
            onClick={() => setActiveScreen('sitemap')} 
          />
          <NavItem 
            icon={<LucideTarget className="w-4 h-4 text-red-500" />} 
            label="SEO Suite" 
            active={activeScreen === 'seo_suite'} 
            onClick={() => setActiveScreen('seo_suite')} 
          />
          <NavItem 
            icon={<LucideUsers className="w-4 h-4 text-sky-400" />} 
            label="Global Team" 
            active={activeScreen === 'collaboration'} 
            onClick={() => setActiveScreen('collaboration')} 
          />

          <div className="pt-4 pb-2 px-4">
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-600">Operations</span>
          </div>
          
          <NavItem 
            icon={<LucideDownload className="w-4 h-4 text-blue-400" />} 
            label="Style Export" 
            active={activeScreen === 'export'} 
            onClick={() => setActiveScreen('export')} 
          />
          <NavItem 
            icon={<LucideGitPullRequest className="w-4 h-4 text-emerald-400" />} 
            label="Git Nodes" 
            active={activeScreen === 'active_nodes'} 
            onClick={() => setActiveScreen('active_nodes')} 
          />
          <NavItem 
            icon={<LucideComponent className="w-4 h-4 text-indigo-400" />} 
            label="Asset Inventory" 
            active={activeScreen === 'inventory'} 
            onClick={() => setActiveScreen('inventory')} 
          />
          <NavItem 
            icon={<LucideLog className="w-4 h-4 text-zinc-400" />} 
            label="Activity Log" 
            active={activeScreen === 'activity_log'} 
            onClick={() => setActiveScreen('activity_log')} 
          />
          <NavItem 
            icon={<LucideShare2 className="w-4 h-4 text-indigo-400" />} 
            label="Figma Sync" 
            active={activeScreen === 'figma_bridge'} 
            onClick={() => setActiveScreen('figma_bridge')} 
          />
          <NavItem 
            icon={<LucideSparkles className="w-4 h-4 text-pink-400" />} 
            label="Ad Block Studio" 
            active={activeScreen === 'ad_suite'} 
            onClick={() => setActiveScreen('ad_suite')} 
          />
          <NavItem 
            icon={<LucideWind className="w-4 h-4 text-cyan-400" />} 
            label="Creative Horizon" 
            active={activeScreen === 'creative'} 
            onClick={() => setActiveScreen('creative')} 
          />
          <NavItem 
            icon={<LucideBox className="w-4 h-4 text-purple-400" />} 
            label="Installation" 
            active={activeScreen === 'install'} 
            onClick={() => setActiveScreen('install')} 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-[#1F1F22] space-y-1">
          <NavItem icon={<LucideSettings className="w-4 h-4" />} label="Foundry Settings" onClick={() => {}} />
          <NavItem icon={<LucideX className="w-4 h-4" />} label="Disconnect" onClick={() => signOut(auth)} />
          <div className="px-3 py-4 mt-4 bg-[#161618] rounded-lg border border-[#232326]">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Plan: Pro</span>
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]"></div>
            </div>
            <div className="w-full bg-[#232326] h-1.5 rounded-full overflow-hidden">
              <div className="w-3/4 h-full bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.5)]"></div>
            </div>
            <p className="text-[10px] text-zinc-400 mt-2">7.4k / 10k AI Tokens used</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-cyan-200 via-zinc-400 to-stone-900">
        {/* Header Bar */}
        <header className="h-16 border-b border-[#1F1F22] flex items-center justify-between px-8 bg-[#0D0D0E]/80 backdrop-blur-sm z-10">
          <div className="flex items-center gap-4">
            <span className="text-zinc-500 text-[10px] font-mono tracking-widest uppercase truncate max-w-[200px]">ROOT / {activeScreen}</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="relative group hidden md:block">
              <LucideSearch className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Search resources..." 
                className="bg-[#161618] border border-[#232326] rounded-md py-1.5 pl-10 pr-4 text-xs focus:outline-none focus:border-blue-500/50 w-64 transition-all"
              />
            </div>
            <button className="text-zinc-500 hover:text-white transition-colors relative">
              <LucideBell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-600 rounded-full border-2 border-[#0D0D0E]"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-[#1F1F22]">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] font-bold text-white uppercase tracking-tighter leading-none">Foundry Admin</p>
                <p className="text-[9px] text-zinc-500 font-mono mt-1">@aurora_ember</p>
              </div>
              <div className="w-8 h-8 rounded bg-[#161618] border border-[#232326] flex items-center justify-center font-mono text-[10px] font-bold text-blue-500">
                AE
              </div>
            </div>
          </div>
        </header>

        {/* Screen Content Wrapper */}
        <div className="flex-1 overflow-y-auto p-8 bg-[#0A0A0B] relative overflow-x-hidden">
          {/* Background Grid Pattern */}
          <div className="absolute inset-0 bg-[radial-gradient(#1f1f22_1px,transparent_1px)] [background-size:32px_32px] opacity-10 pointer-events-none"></div>
          
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScreen}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: 'circOut' }}
              className="max-w-7xl mx-auto h-full relative z-0"
            >
              {activeScreen === 'dashboard' && <DashboardView projects={projects} createProject={createProject} isCreating={isCreatingProject} />}
              {activeScreen === 'builder' && <BuilderView projects={projects} />}
              {activeScreen === 'vault' && <VaultView results={results} />}
              {activeScreen === 'connect' && <ConnectView licenses={licenses} />}
              {activeScreen === 'market' && <MarketView />}
              {activeScreen === 'docs' && <DocsView />}
              {activeScreen === 'lumina' && <LuminaView />}
              {activeScreen === 'palette' && <PaletteView />}
              {activeScreen === 'gradient_lab' && <GradientLabView />}
              {activeScreen === 'palette_visualizer' && <PaletteVisualizerView />}
              {activeScreen === 'figma_bridge' && <FigmaBridgeView />}
              {activeScreen === 'ad_suite' && <AdSuiteView />}
              {activeScreen === 'creative' && <CreativeHorizonView />}
              {activeScreen === 'partner_studio' && <PartnerStudioView />}
              {activeScreen === 'sitemap' && <SitemapView />}
              {activeScreen === 'seo_suite' && <SeoSuiteView />}
              {activeScreen === 'mutation' && <MutationView />}
              {activeScreen === 'export' && <ExportView />}
              {activeScreen === 'install' && <InstallView />}
              {activeScreen === 'active_nodes' && <ActiveNodesView />}
              {activeScreen === 'collaboration' && <CollaborationView />}
              {activeScreen === 'activity_log' && <ActivityLogView />}
              {activeScreen === 'typesetting' && <NeuralTypesettingView />}
              {activeScreen === 'inventory' && <AssetInventoryView />}
              {activeScreen === 'deploy_success' && <DeploymentSuccessView />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Floating AI Assistant */}
        <AiAssistant />
      </main>
    </div>
  );
}

function MarketView() {
  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 text-white">Marketplace</h1>
          <p className="text-zinc-500 max-w-xl font-medium">The central hub for headless logic and neural capabilities. Discover architectural templates, logic control plugins, and generative assets.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-[#161618] border border-[#232326] px-4 py-2 rounded-lg flex items-center gap-3">
             <LucideGithub className="w-4 h-4 text-white" />
             <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Git Integrated</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <MarketCard 
          title="WooCommerce Neural Pack" 
          platform="WordPress" 
          price="$49"
          description="Adaptive blocks for WooCommerce that morph UI based on user conversion signals."
          tags={['Plugin', 'Shopify', 'Shop Market']}
        />
        <MarketCard 
          title="Shopify Edge Sync" 
          platform="Shopify" 
          price="Subscription"
          description="Direct bridge between Shopify theme store and Aether deployment nodes."
          tags={['Integration', 'Wix', 'Vendor']}
        />
        <MarketCard 
          title="Monotype Neural Fonts" 
          platform="Typography" 
          price="Premium"
          description="AI-generated font variants inspired by Chinese, Japanese, and Monotype aesthetics."
          tags={['Fonts', 'China', 'Japan']}
        />
        <MarketCard 
          title="Figma Aether Bridge" 
          platform="Aether" 
          price="Free"
          description="Export Figma frames directly to Aether schemas as functional Tailwind components."
          tags={['Mod', 'Plugin', 'Templates']}
        />
        <MarketCard 
          title="Headless Commerce Core" 
          platform="Node.js" 
          price="OSS" 
          description="Optimization boilerplate for headless commerce and logic control. High-performance architecture with seamless integration."
          tags={['Template', 'WordPress', 'Git']}
        />
      </div>
    </div>
  );
}

function MarketCard({ title, platform, price, description, tags }: { title: string, platform: string, price: string, description: string, tags: string[] }) {
  const commission = 18;
  return (
    <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-xl hover:border-white/40 transition-all group shadow-2xl">
      <div className="flex justify-between items-start mb-4">
        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/60 group-hover:text-cyan-400">{platform}</span>
        <div className="text-right">
          <span className="text-sm font-bold text-white block">{price}</span>
          <span className="text-[8px] font-mono text-cyan-400 uppercase font-black">-{commission}% Fee</span>
        </div>
      </div>
      <h3 className="text-lg font-bold text-white mb-2 group-hover:translate-x-1 transition-transform">{title}</h3>
      <p className="text-white/60 text-xs mb-6 leading-relaxed line-clamp-2">{description}</p>
      <div className="flex flex-wrap gap-2">
        {tags.map(t => (
          <span key={t} className="px-2 py-0.5 bg-white/5 border border-white/10 text-[8px] font-mono text-white/50 uppercase rounded">{t}</span>
        ))}
      </div>
    </div>
  );
}

function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: 'Design Partner active. How can I assist with your Aether synthesis today?' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [...messages, userMsg].map(m => ({
          role: m.role,
          parts: [{ text: m.content }]
        })),
        config: {
          systemInstruction: "You are the Aether AI Assistant, an expert in ethereal AI design systems, logic control orchestration, high-performance canvas manipulation, and multi-platform integration (WordPress, Shopify, Figma). Provide technical guidance on neural weights, template generation, and code synthesis."
        }
      });
      
      const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: response.text || "Apologies, neural connection failed." };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(10px)' }}
            className="mb-4 w-96 h-[500px] bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl shadow-[0_40px_100px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col"
          >
            <div className="p-4 border-b border-[#1F1F22] flex justify-between items-center bg-[#0F0F11]">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                <span className="text-[10px] font-black uppercase tracking-widest text-white">Aether Partner API v1.2</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                <LucideX className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 CustomScrollbar bg-[#0A0A0B]/50">
              {messages.map(m => (
                <div key={m.id} className={cn("flex flex-col", m.role === 'user' ? "items-end" : "items-start")}>
                  <div className={cn(
                    "max-w-[85%] p-3 rounded-xl text-xs leading-relaxed",
                    m.role === 'user' ? "bg-blue-600 text-white" : "bg-[#161618] border border-[#232326] text-zinc-300"
                  )}>
                    <div className="prose prose-invert prose-xs">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              {isTyping && <div className="text-[10px] text-blue-500 font-mono animate-pulse">Neural processing...</div>}
            </div>

            <div className="p-4 border-t border-[#1F1F22] bg-[#0F0F11]">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="How do I optimize logic control for headless commerce?"
                  className="flex-1 bg-[#161618] border border-[#232326] rounded-lg px-4 py-2 text-xs focus:outline-none focus:border-blue-500/50 text-white"
                />
                <button 
                  onClick={handleSend}
                  className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-500 transition-all"
                >
                  <LucideSparkles className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-[0_20px_50px_rgba(37,99,235,0.4)] hover:scale-110 active:scale-95 transition-all group"
      >
        <LucideMessageSquare className={cn("w-6 h-6 transition-transform group-hover:rotate-12", isOpen && "scale-0 absolute")} />
        <LucideSparkles className={cn("w-6 h-6 scale-0 absolute transition-transform", isOpen && "scale-100 rotate-0")} />
      </button>
    </div>
  );
}

// --- View Components ---

function LoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setError('');

    try {
      // Magic Credential Orchestration
      const isMagicUser = (email === 'auroraember7112@gmail.com' && (password === 'aurora ember gmail.' || password === 'aurora' || password === 'aurora ember gmail')) || 
                        (email === 'testuser@gmail.com' && password === 'password');

      if (isMagicUser) {
        try {
          await signInWithEmailAndPassword(auth, email, password);
        } catch (signInError: any) {
          if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential' || signInError.code === 'auth/wrong-password') {
            try {
              const cred = await createUserWithEmailAndPassword(auth, email, password);
              const role = email.includes('auroraember') ? 'admin' : 'tester';
              await setDoc(doc(db, 'users', cred.user.uid), {
                email,
                role,
                createdAt: serverTimestamp()
              }, { merge: true });
            } catch (createError: any) {
              // If email in use, just try sign in again (maybe password was updated elsewhere)
              if (createError.code === 'auth/email-already-in-use') {
                await signInWithEmailAndPassword(auth, email, password);
              } else {
                throw createError;
              }
            }
          } else {
            throw signInError;
          }
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error("Auth Error:", err);
      setError(`Neural identity mismatch [${err.code || 'ERR_LINK'}]. Verify credentials.`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="h-screen w-full flex items-center justify-center bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-cyan-200 via-zinc-400 to-stone-900 relative overflow-hidden font-sans">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"></div>
      
      {/* Decorative Elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>

      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-md p-10 bg-white/5 border border-white/10 backdrop-blur-3xl rounded-[32px] shadow-[0_40px_100px_rgba(0,0,0,0.6)] relative z-10"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-blue-600 rounded-[20px] flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.4)] mb-6 ring-4 ring-white/5">
            <LucideShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase text-center leading-none">AetherStudio</h1>
          <p className="text-blue-400 text-[10px] uppercase font-black tracking-[0.4em] mt-3">Aurora Ember-Cyber Architecture</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-1">Universal Identity (Gmail)</label>
            <div className="relative">
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="auroraember7112@gmail.com"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-white/20"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-1">Neural Passphrase</label>
            <div className="relative">
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white text-sm focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:text-white/20"
              />
            </div>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-[10px] font-bold text-red-400 uppercase tracking-widest bg-red-500/10 p-3 rounded-lg border border-red-500/20 text-center"
            >
              {error}
            </motion.div>
          )}

          <button 
            type="submit"
            disabled={isLoggingIn}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white py-5 rounded-2xl font-black uppercase tracking-[.25em] text-xs shadow-[0_20px_40px_rgba(37,99,235,0.2)] hover:shadow-[0_20px_50px_rgba(37,99,235,0.4)] transition-all active:scale-95 disabled:opacity-50 disabled:grayscale flex items-center justify-center"
          >
            {isLoggingIn ? <LucideLoader2 className="w-5 h-5 animate-spin" /> : 'Authorize Connection'}
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-white/10 flex flex-col items-center gap-4">
          <div className="flex gap-4">
            <button 
              type="button"
              onClick={() => { setEmail('auroraember7112@gmail.com'); setPassword('aurora ember gmail.'); }}
              className="text-[8px] font-black text-white/30 uppercase tracking-widest hover:text-blue-400 transition-colors"
            >
              Master Key
            </button>
            <button 
              type="button"
              onClick={() => { setEmail('testuser@gmail.com'); setPassword('password'); }}
              className="text-[8px] font-black text-white/30 uppercase tracking-widest hover:text-blue-400 transition-colors"
            >
              Tester Key
            </button>
          </div>
          <p className="text-[9px] text-white/20 font-mono text-center uppercase tracking-tighter">
            System Identity: Aurora Ember-Cyber <br />
            © 2026 AetherStudio Global
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function DashboardView({ projects, createProject, isCreating }: { projects: Project[], createProject: () => void, isCreating: boolean }) {
  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-3">Systems Overview</h1>
          <p className="text-zinc-500 max-w-xl">Orchestrate your global neural architecture. Real-time metrics and intelligent automation for high-performance delivery nodes.</p>
        </div>
        <button 
          onClick={createProject}
          disabled={isCreating}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-md text-sm font-bold flex items-center gap-2.5 transition-all shadow-[0_0_25px_rgba(37,99,235,0.25)] hover:shadow-[0_0_35px_rgba(37,99,235,0.4)] active:scale-95 disabled:opacity-50"
        >
          {isCreating ? <LucideLoader2 className="w-4 h-4 animate-spin" /> : <LucidePlus className="w-4 h-4" />} New Design Cluster
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Live Streams" value={projects.filter(p => p.status === 'active').length.toString()} icon={<LucideActivity className="w-4 h-4 text-green-500" />} trend="+24%" />
        <StatCard label="Avg. Generation" value="1.2s" icon={<LucideZap className="w-4 h-4 text-amber-500" />} trend="-0.4s" />
        <StatCard label="Total Nodes" value={projects.length.toString()} icon={<LucideLayers className="w-4 h-4 text-blue-500" />} trend="+12" />
        <StatCard label="Uptime" value="99.98%" icon={<LucideShieldCheck className="w-4 h-4 text-indigo-500" />} status="Optimal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 bg-[#0D0D0E] border border-[#1F1F22] rounded-xl overflow-hidden shadow-2xl">
          <div className="p-5 border-b border-[#1F1F22] flex justify-between items-center bg-[#0F0F11]">
            <h3 className="font-bold text-sm tracking-tight flex items-center gap-2">
              <LucideLayoutDashboard className="w-4 h-4 text-zinc-500" /> Active Design Clusters
            </h3>
            <button className="text-[10px] text-zinc-500 uppercase font-black tracking-widest hover:text-blue-500 transition-colors">View All</button>
          </div>
          <div className="divide-y divide-[#1F1F22]">
            {projects.length === 0 ? (
              <div className="p-20 flex flex-col items-center justify-center text-zinc-600 gap-4">
                <LucideDatabase className="w-10 h-10 opacity-20" />
                <p className="text-[10px] uppercase font-black tracking-widest">No Active Clusters Found</p>
              </div>
            ) : projects.map((p) => (
              <div key={p.id} className="p-5 flex items-center justify-between hover:bg-[#161618] transition-colors group cursor-pointer">
                <div className="flex items-center gap-5">
                  <div className="w-12 h-12 bg-[#161618] rounded border border-[#232326] flex items-center justify-center group-hover:border-blue-500/50 group-hover:bg-blue-500/5 transition-all">
                    <LucideTerminal className="w-5 h-5 text-zinc-400 group-hover:text-blue-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold group-hover:text-white transition-colors">{p.name}</h4>
                    <span className="text-[10px] text-zinc-500 font-mono tracking-tighter mt-1 block uppercase">{p.components} components synthesized</span>
                  </div>
                </div>
                <div className="flex items-center gap-10">
                  <div className="text-right hidden sm:block">
                    <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Latency</p>
                    <p className="text-xs font-mono font-bold text-zinc-300">{p.latency}</p>
                  </div>
                  <div className={cn(
                    "px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest",
                    p.status === 'active' ? "bg-green-500/10 text-green-500" : 
                    p.status === 'deploying' ? "bg-blue-500/10 text-blue-500" : "bg-zinc-500/10 text-zinc-500"
                  )}>
                    {p.status}
                  </div>
                  <LucideChevronRight className="w-4 h-4 text-zinc-700 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <LucideTerminal className="w-32 h-32" />
          </div>
          <h3 className="font-bold text-sm tracking-tight mb-8 text-white">Recent Intelligence Logs</h3>
          <div className="space-y-6 relative z-10">
            <LogItem time="12:44:02" action="Weights updated: Obsidian v2" type="info" />
            <LogItem time="11:30:15" action="Cluster [Alpha] deployment success" type="success" />
            <LogItem time="10:15:00" action="AI synthesis: 48 tokens refined" type="info" />
            <LogItem time="09:12:44" action="New endpoint registered: api.aether.io" type="info" />
            <LogItem time="08:00:21" action="System heart-beat: Healthy" type="success" />
            <LogItem time="07:45:12" action="Threshold warning: Latency spikes" type="warning" />
          </div>
          <button className="w-full mt-10 py-2 border border-[#232326] rounded-md text-[10px] uppercase font-bold tracking-widest text-zinc-500 hover:text-white hover:border-[#1F1F22] transition-all">
            Load Full Archive
          </button>
        </div>
      </div>
    </div>
  );
}

function BuilderView({ projects }: { projects: Project[] }) {
  const [prompt, setPrompt] = useState('');
  const [notes, setNotes] = useState('');
  const [fontTheme, setFontTheme] = useState<'mono' | 'sans' | 'serif' | 'display'>('sans');
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'canvas' | 'schema'>('canvas');
  const [result, setResult] = useState<DesignComponent | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const currentProjectId = selectedProjectId || (projects.length > 0 ? projects[0].id : '');

  const handleSynthesize = async () => {
    if (!prompt.trim() || isSynthesizing) return;
    setIsSynthesizing(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Design a high-fidelity UI component based on this prompt: "${prompt}". 
        Apply a ${fontTheme} typography aesthetic.
        Return a detailed JSON object matching this schema:
        {
          "name": string,
          "category": string,
          "description": string,
          "architecture": {
            "layout": string,
            "elements": string[],
            "styling": { "base": string, "accents": string }
          },
          "tokens": { 
            "color": string, 
            "density": string, 
            "motion": string,
            "typography": { "primary": string, "scale": string } 
          },
          "codeSnippet": string
        }`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              architecture: { 
                type: Type.OBJECT,
                properties: {
                  layout: { type: Type.STRING },
                  elements: { type: Type.ARRAY, items: { type: Type.STRING } },
                  styling: { 
                    type: Type.OBJECT, 
                    properties: { 
                      base: { type: Type.STRING }, 
                      accents: { type: Type.STRING } 
                    } 
                  }
                }
              },
              tokens: {
                type: Type.OBJECT,
                properties: {
                  color: { type: Type.STRING },
                  density: { type: Type.STRING },
                  motion: { type: Type.STRING },
                  typography: {
                    type: Type.OBJECT,
                    properties: {
                      primary: { type: Type.STRING },
                      scale: { type: Type.STRING }
                    }
                  }
                }
              },
              codeSnippet: { type: Type.STRING }
            },
            required: ['name', 'category', 'description', 'architecture', 'tokens', 'codeSnippet']
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error('Empty AI response');
      const data = JSON.parse(text);
      setResult(data);
      if (activeTab !== 'canvas') setActiveTab('canvas');
    } catch (error) {
      console.error('Synthesis failed:', error);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const saveToVault = async () => {
    if (!result || !auth.currentUser || !currentProjectId) return;
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'synthesis_results'), {
        ...result,
        projectId: currentProjectId,
        authorId: auth.currentUser.uid,
        notes: notes.trim(),
        createdAt: serverTimestamp()
      });
      alert("Neural synthesis committed to vault with orchestration notes.");
      setNotes('');
    } catch (err) {
      console.error("Vault Save Failed:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const copyCode = () => {
    if (result) {
      navigator.clipboard.writeText(result.codeSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-white">Innovation Studio: Synthesis Builder</h1>
          <p className="text-zinc-500">Construct high-fidelity neural architectures and logic control patterns using intelligent automation.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-[#161618] border border-[#232326] rounded-lg p-1">
            <button 
              onClick={() => setActiveTab('canvas')}
              className={cn(
                "px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded transition-all",
                activeTab === 'canvas' ? "bg-[#232326] text-white shadow-lg" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              Canvas
            </button>
            <button 
              onClick={() => setActiveTab('schema')}
              className={cn(
                "px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded transition-all",
                activeTab === 'schema' ? "bg-[#232326] text-white shadow-lg" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              Schema
            </button>
          </div>
          <button 
            onClick={copyCode}
            disabled={!result}
            className="bg-white text-black px-5 py-2 rounded-md text-[11px] font-black uppercase tracking-widest flex items-center gap-2.5 hover:bg-zinc-200 transition-all active:scale-95 disabled:opacity-30"
          >
            {copied ? <LucideCheck className="w-3.5 h-3.5" /> : <LucideCopy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Export SDK'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-8 min-h-0">
        {/* Workspace Canvas / Schema */}
        <div className="flex-1 bg-[#0D0D0E] border border-[#1F1F22] rounded-xl overflow-hidden flex flex-col relative shadow-2xl">
          <div className="absolute inset-x-0 h-1 hidden lg:block bg-gradient-to-r from-transparent via-blue-500/20 to-transparent"></div>
          <div className="absolute inset-0 bg-[radial-gradient(#1f1f22_2px,transparent_2px)] [background-size:40px_40px] opacity-10"></div>
          
          <div className="flex-1 relative overflow-hidden z-10">
            <AnimatePresence mode="wait">
              {activeTab === 'canvas' ? (
                <motion.div 
                  key="canvas"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  className="w-full h-full p-8 flex items-center justify-center bg-[#070708]"
                >
                  <div className="w-full max-w-3xl aspect-video rounded-2xl border border-[#1F1F22] shadow-[0_40px_100px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col group">
                    {!result ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-zinc-600 bg-black/40">
                        <div className={cn(
                          "w-20 h-20 bg-blue-600/5 border border-blue-500/10 rounded-full flex items-center justify-center text-blue-500/40 mb-6",
                          isSynthesizing && "animate-spin border-t-blue-500"
                        )}>
                          {isSynthesizing ? <LucideLoader2 className="w-10 h-10" /> : <LucideWorkflow className="w-10 h-10" />}
                        </div>
                        <h3 className="text-xl font-bold text-zinc-400 mb-2">{isSynthesizing ? 'Synthesizing Architecture...' : 'Atelier Connection Idle'}</h3>
                        <p className="text-sm max-w-xs">{isSynthesizing ? 'Processing neural design weights from the AetherStudio...' : 'Provide a prompt below to initiate high-fidelity design synthesis.'}</p>
                      </div>
                    ) : (
                      <div className="flex-1 overflow-hidden bg-[#070708] relative group">
                        <div className="absolute top-4 left-4 z-20 flex gap-2">
                           <div className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[8px] font-mono text-blue-500">CANVAS_ORCHESTRATOR_ACTIVE</div>
                        </div>
                        <Stage width={800} height={400} className="mx-auto mt-4">
                          <Layer>
                            <Rect
                              x={250} y={50} width={300} height={300} fill="#0D0D0E" stroke="#1F1F22" strokeWidth={1} cornerRadius={16}
                              shadowBlur={50} shadowColor={`${result.tokens.color}20`}
                            />
                            <Rect
                              x={250} y={50} width={4} height={300} fill={result.tokens.color} cornerRadius={[16, 0, 0, 16]}
                            />
                            <Text
                              x={280} y={80} text={result.name} fontSize={22} fill="white" fontStyle="bold" fontFamily="Inter"
                            />
                            <Text
                              x={280} y={115} text={result.description} fontSize={12} fill="#71717A" fontFamily="Inter" width={240}
                            />
                            <Rect
                              x={280} y={280} width={240} height={40} fill={result.tokens.color} cornerRadius={8}
                            />
                            <Text
                              x={280} y={292} width={240} align="center" text="EXPLORE_NEURAL_NODE" fontSize={10} fill="white" fontStyle="bold" fontFamily="JetBrains Mono"
                            />
                            {/* Decorative Neural Elements */}
                            <Circle x={510} y={70} radius={3} fill={result.tokens.color} opacity={0.6} />
                            <Circle x={525} y={70} radius={3} fill="#232326" />
                            <Circle x={540} y={70} radius={3} fill="#232326" />
                          </Layer>
                        </Stage>
                        <div className="p-4 border-t border-[#1F1F22] bg-zinc-900/30 flex justify-between items-center absolute bottom-0 w-full z-20">
                          <div className="flex gap-4">
                            <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-tighter flex items-center gap-1.5">
                              <div className="w-1 h-1 rounded-full bg-blue-500"></div> Density: {result.tokens.density}
                            </span>
                            <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-tighter flex items-center gap-1.5">
                              <div className="w-1 h-1 rounded-full bg-amber-500"></div> Motion: {result.tokens.motion}
                            </span>
                          </div>
                          <LucideEye className="w-3 h-3 text-zinc-700" />
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 border border-white/5 pointer-events-none group-hover:border-blue-500/20 transition-all rounded-2xl"></div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="schema"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="w-full h-full bg-[#070708] font-mono text-[11px] p-8 overflow-auto CustomScrollbar"
                >
                  {!result ? (
                    <div className="flex items-center justify-center h-full opacity-20">
                      <span className="animate-pulse">Waiting for synthesis...</span>
                    </div>
                  ) : (
                    <pre className="text-blue-500/80 leading-relaxed whitespace-pre-wrap">
                      <code className="block">
                        <span className="text-zinc-500 italic">{"// Generated at Aether AI Synthesis Unit"}</span>
                        <br/>
                        <span className="text-amber-500 italic">export const</span> <span className="text-white font-bold">{result.name.replace(/\s+/g, '')}</span> = () =&gt; (
                        <br/>
                        {"  "}{result.codeSnippet.split('\n').map((line, i) => (
                          <div key={i} className="pl-4">
                            {line}
                          </div>
                        ))}
                        <br/>
                        );
                      </code>
                    </pre>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Prompt Area */}
          <div className="p-8 bg-[#0D0D0E]/80 backdrop-blur-md border-t border-[#1F1F22] z-20">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl blur-lg opacity-10 group-focus-within:opacity-40 transition-all duration-500"></div>
              <div className="relative flex items-center bg-[#161618] rounded-xl border border-[#232326] group-focus-within:border-blue-500/50 shadow-2xl transition-all overflow-hidden p-1">
                <div className="pl-5 pr-2">
                  <LucideZap className={cn("w-5 h-5 transition-all", isSynthesizing ? "text-amber-500 animate-pulse" : "text-blue-500")} />
                </div>
                <input 
                  type="text" 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSynthesize()}
                  placeholder="Design a futuristic navigation bar with glassmorphism and animated anchors..."
                  className="flex-1 bg-transparent py-5 px-3 text-sm focus:outline-none placeholder:text-zinc-700 text-white"
                />
                <button 
                  onClick={handleSynthesize}
                  disabled={isSynthesizing || !prompt.trim()}
                  className="bg-blue-600 text-white mx-2 px-6 py-3 rounded-lg text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-500 disabled:opacity-20 hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all active:scale-95"
                >
                  {isSynthesizing ? <LucideLoader2 className="w-4 h-4 animate-spin" /> : 'Synthesize'}
                </button>
              </div>
              <div className="flex flex-col sm:flex-row justify-between mt-4 px-1 gap-4">
                <div className="flex gap-4 flex-wrap">
                  <Suggestion label="Bento Admin Grid" setPrompt={setPrompt} />
                  <Suggestion label="Neural Auth Modal" setPrompt={setPrompt} />
                  <Suggestion label="Cyberpunk Charts" setPrompt={setPrompt} />
                </div>
                <span className="text-[9px] text-zinc-600 font-mono hidden sm:block uppercase">Engine: Gemini 3 Flash / Aether Studio v4.2</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Controls */}
        <aside className="w-full lg:w-80 space-y-6 overflow-y-auto pb-10 pr-2 CustomScrollbar">
          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl">
            <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 flex items-center justify-between">
              Project Context <LucideDatabase className="w-3 h-3 text-blue-500" />
            </h5>
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Select Cluster</span>
                <select 
                  value={currentProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="bg-[#161618] border border-[#232326] rounded-md py-2 px-3 text-xs text-white focus:outline-none focus:border-blue-500/50 w-full"
                >
                  {projects.length === 0 ? (
                    <option value="">No projects available</option>
                  ) : (
                    projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))
                  )}
                </select>
              </div>
              <button 
                onClick={saveToVault}
                disabled={!result || !currentProjectId || isSaving}
                className="w-full bg-blue-600/10 border border-blue-500/20 text-blue-500 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all active:scale-95 disabled:opacity-20 flex items-center justify-center gap-3"
              >
                {isSaving ? <LucideLoader2 className="w-4 h-4 animate-spin" /> : <LucideDatabase className="w-4 h-4" />}
                Commit to Vault
              </button>
            </div>
          </div>

          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl">
            <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 flex items-center justify-between">
              Neural Settings <LucideSettings className="w-3 h-3" />
            </h5>
            <div className="space-y-6">
              <RangeItem label="Fidelity" value="H-01" color="bg-blue-500" width="w-full" />
              <RangeItem label="Entropy" value="0.74" color="bg-amber-500" width="w-3/4" />
              <RangeItem label="Precision" value="Ultra" color="bg-green-500" width="w-full" />
              <div className="flex flex-col gap-2 pt-2">
                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Model Bias</span>
                <div className="grid grid-cols-2 gap-2">
                  <button className="bg-[#161618] border border-blue-500/30 text-[10px] text-blue-500 font-bold py-2 rounded-md transition-all hover:bg-blue-500/5">Modernist</button>
                  <button className="bg-[#161618] border border-[#232326] text-[10px] text-zinc-500 font-bold py-2 rounded-md transition-all hover:text-white">Neo-Brutal</button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl">
            <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 flex items-center justify-between">
              Neural Typography <LucidePalette className="w-3 h-3 text-emerald-500" />
            </h5>
            <div className="grid grid-cols-2 gap-2">
              <FontThemeBtn label="Sans" active={fontTheme === 'sans'} onClick={() => setFontTheme('sans')} />
              <FontThemeBtn label="Mono" active={fontTheme === 'mono'} onClick={() => setFontTheme('mono')} />
              <FontThemeBtn label="Serif" active={fontTheme === 'serif'} onClick={() => setFontTheme('serif')} />
              <FontThemeBtn label="Display" active={fontTheme === 'display'} onClick={() => setFontTheme('display')} />
            </div>
          </div>

          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl">
            <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 flex items-center justify-between">
              Intelligence Notes <LucideFileText className="w-3 h-3 text-amber-500" />
            </h5>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record synthesis insights, weight adjustments, or orchestration plans..."
              className="w-full bg-[#161618] border border-[#232326] rounded-md p-3 text-xs text-white focus:outline-none focus:border-blue-500/50 min-h-[120px] resize-none font-mono placeholder:text-zinc-700"
            />
          </div>

          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <LucideCode2 className="w-20 h-20" />
            </div>
            <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 leading-relaxed">Expert Export Map</h5>
            <div className="space-y-3 relative z-10">
              <ExportMapItem label="React Framework" ext=".tsx" icon={<LucideTerminal className="w-3 h-3" />} />
              <ExportMapItem label="Tailwind Configuration" ext=".json" icon={<LucideActivity className="w-3 h-3" />} />
              <ExportMapItem label="Abstract Composition" ext=".ast" icon={<LucideLayers className="w-3 h-3" />} />
              <ExportMapItem label="Neural Weights" ext=".bin" icon={<LucideCpu className="w-3 h-3" />} />
            </div>
            <button className="w-full mt-8 py-3 bg-[#161618] border border-[#232326] rounded-md text-[10px] uppercase font-black tracking-[0.2em] text-white hover:bg-[#1F1F22] hover:border-blue-600/50 transition-all duration-300">
              Download Artifact Bundle
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function FontThemeBtn({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "py-2 rounded-md text-[10px] font-bold transition-all border",
        active ? "bg-emerald-600/10 border-emerald-500/50 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]" : "bg-[#161618] border-[#232326] text-zinc-500 hover:text-white"
      )}
    >
      {label}
    </button>
  );
}

function Suggestion({ label, setPrompt }: { label: string, setPrompt: (v: string) => void }) {
  return (
    <button 
      onClick={() => setPrompt(label)}
      className="text-[9px] text-zinc-600 font-bold uppercase tracking-tighter hover:text-zinc-300 transition-colors bg-[#111112] px-2 py-1 rounded border border-transparent hover:border-[#232326]"
    >
      {label}
    </button>
  );
}

function VaultView({ results }: { results: SynthesisResult[] }) {
  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 text-white">Intelligence Vault</h1>
          <p className="text-zinc-500 max-w-xl font-medium">Manage and orchestrate proprietary neural architectures and logic control weights archived within the global Aether repository.</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button className="px-5 py-2.5 rounded-md text-xs font-black uppercase tracking-widest border border-[#1F1F22] hover:bg-[#161618] transition-all text-white">Import weights</button>
          <button className="bg-blue-600 text-white px-5 py-2.5 rounded-md text-xs font-black uppercase tracking-widest shadow-xl hover:bg-blue-500 active:scale-95 transition-all">Retrain core</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <VaultCard 
          title="Obsidian Core" 
          version="v2.4.1" 
          status="Primary" 
          icon={<LucideCpu className="w-8 h-8 text-blue-500" />} 
          description="The master dataset for minimalist dark-mode interfaces and dashboard architectures."
        />
        <VaultCard 
          title="Liquid Glass" 
          version="v1.0.8" 
          status="Beta" 
          icon={<LucideZap className="w-8 h-8 text-amber-500" />} 
          description="Specialized in translucent elements, glassmorphism, and complex refraction layers."
        />
        <VaultCard 
          title="Mono Grid" 
          version="v3.1.2" 
          status="Stable" 
          icon={<LucideLayers className="w-8 h-8 text-emerald-500" />} 
          description="High-precision grid mathematics for responsive layout synthesis across all viewports."
        />
      </div>

      <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl shadow-[0_30px_60px_rgba(0,0,0,0.5)] overflow-hidden">
        <div className="p-6 border-b border-[#1F1F22] flex items-center justify-between bg-[#0F0F11]">
          <h3 className="font-bold flex items-center gap-3 text-white truncate"><LucideDatabase className="w-4 h-4 text-zinc-500" /> Proprietary Synthesis Registry</h3>
          <div className="flex items-center gap-2 text-[10px] uppercase font-black tracking-widest text-zinc-500 shrink-0">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span> {results.length} Archived
          </div>
        </div>
        <div className="overflow-x-auto CustomScrollbar">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead>
              <tr className="text-zinc-600 border-b border-[#1F1F22] bg-[#0A0A0B]/50 font-black">
                <th className="px-8 py-5 text-[10px] tracking-[0.2em] uppercase">Dataset Identity</th>
                <th className="px-8 py-5 text-[10px] tracking-[0.2em] uppercase">Category</th>
                <th className="px-8 py-5 text-[10px] tracking-[0.2em] uppercase">Status</th>
                <th className="px-8 py-5 text-[10px] tracking-[0.2em] uppercase">Intelligence Notes</th>
                <th className="px-8 py-5 text-[10px] tracking-[0.2em] uppercase text-right">Ops</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F1F22]">
              {results.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-zinc-600">
                    <p className="text-[10px] uppercase font-black tracking-widest">No synthesized assets archived in vault</p>
                  </td>
                </tr>
              ) : results.map((r) => (
                <tr key={r.id} className="hover:bg-[#161618] transition-colors group cursor-pointer border-b border-[#1F1F22]/50 last:border-0 font-medium">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 group-hover:text-blue-500 transition-colors flex-shrink-0">
                        <LucideTerminal className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm tracking-tight text-zinc-300 group-hover:text-white transition-colors">{r.name}</span>
                        <span className="text-[9px] text-zinc-600 font-mono hidden sm:block uppercase">ID: {r.id.slice(0, 8)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-zinc-400 text-xs uppercase tracking-tight">{r.category}</td>
                  <td className="px-8 py-5">
                    <span className="bg-blue-500/10 text-blue-500 px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border border-blue-500/20">Archived</span>
                  </td>
                  <td className="px-8 py-5 max-w-xs">
                    <p className="text-[10px] text-zinc-500 font-mono leading-relaxed truncate group-hover:whitespace-normal group-hover:text-zinc-300 transition-all">
                      {r.notes || '---'}
                    </p>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex justify-end gap-5">
                      <button className="text-[10px] text-zinc-500 uppercase font-black tracking-widest hover:text-blue-500 transition-colors">Recall</button>
                      <button onClick={() => {
                        if (confirm("Decommission this neural asset?")) {
                          deleteDoc(doc(db, 'synthesis_results', r.id));
                        }
                      }} className="text-[10px] text-zinc-500 uppercase font-black tracking-widest hover:text-red-500 transition-colors">Decommission</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function LuminaView() {
  const [blurAmount, setBlurAmount] = useState(12);
  const [opacity, setOpacity] = useState(0.15);
  const [motionSpeed, setMotionSpeed] = useState(30);

  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 rounded-2xl flex items-center justify-center text-white shadow-[0_0_30px_rgba(6,182,212,0.4)] animate-pulse">
            <LucideLumina className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-white mb-1">Lumina Mesh System</h1>
            <p className="text-zinc-500 max-w-2xl font-medium uppercase text-[10px] tracking-[0.3em]">Aether Design Studio / Genesis v1.0 / Glassmorphic Archetype</p>
          </div>
        </div>
        <p className="text-zinc-400 max-w-3xl leading-relaxed mt-4">
          Established the creative foundation with vibrant mesh gradients, heavy glassmorphism tokens, and motion-focused style guidelines. LUMINA represents the pinnacle of translucent UI orchestration.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-10 relative overflow-hidden group shadow-2xl">
          <div className="absolute inset-0 z-0 opacity-40">
             <motion.div 
               animate={{ 
                 scale: [1, 1.2, 1],
                 rotate: [0, 90, 0],
                 x: [0, 50, 0],
                 y: [0, -50, 0]
               }}
               transition={{ duration: 20 / (motionSpeed / 10), repeat: Infinity, ease: "linear" }}
               className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-cyan-500/30 rounded-full blur-[120px]"
             />
             <motion.div 
               animate={{ 
                 scale: [1, 1.3, 1],
                 rotate: [0, -90, 0],
                 x: [0, -50, 0],
                 y: [0, 50, 0]
               }}
               transition={{ duration: 25 / (motionSpeed / 10), repeat: Infinity, ease: "linear" }}
               className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-purple-600/30 rounded-full blur-[120px]"
             />
          </div>
          
          <div className="relative z-10 flex flex-col h-full justify-between gap-12">
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                <LucideActivity className="w-5 h-5 text-cyan-400" />
                Adaptive Mesh Engine
              </h3>
              <p className="text-zinc-500 text-sm leading-relaxed max-w-md">Our neural mesh engine generates thousands of non-repeating vibrant waves calibrated for maximum depth perception behind glass layers.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
               <div className="bg-cyan-500/10 border border-cyan-500/20 px-3 py-4 rounded-xl text-center">
                  <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest mb-1">Cyan Drift</p>
                  <p className="text-[9px] text-zinc-600 font-mono">HEX #06B6D4</p>
               </div>
               <div className="bg-purple-600/10 border border-purple-600/20 px-3 py-4 rounded-xl text-center">
                  <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest mb-1">Violet Wave</p>
                  <p className="text-[9px] text-zinc-600 font-mono">HEX #9333EA</p>
               </div>
               <div className="bg-blue-600/10 border border-blue-600/20 px-3 py-4 rounded-xl text-center">
                  <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mb-1">Cobalt Deep</p>
                  <p className="text-[9px] text-zinc-600 font-mono">HEX #2563EB</p>
               </div>
            </div>
          </div>
        </div>

        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-10 flex flex-col gap-10 shadow-xl relative overflow-hidden">
          <div className="space-y-2 relative z-10">
            <h3 className="text-2xl font-bold text-white flex items-center gap-4">
              <LucideWind className="w-5 h-5 text-amber-500" />
              Motion Control Playground
            </h3>
            <p className="text-zinc-500 text-sm">Interactive control matrix for tweaking Lumina&apos;s real-time motion and refraction parameters.</p>
          </div>

          <div className="space-y-8 relative z-10">
            <div className="space-y-4">
              <div className="flex justify-between items-end mb-2">
                 <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Temporal Speed</span>
                 <span className="text-[10px] font-mono text-amber-500">{motionSpeed}% Vector</span>
              </div>
              <input 
                type="range" min="1" max="100" value={motionSpeed} 
                onChange={(e) => setMotionSpeed(parseInt(e.target.value))}
                className="w-full accent-amber-500 h-1 rounded-full cursor-pointer" 
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PaletteView() {
  const [selectedColor, setSelectedColor] = useState('#06B6D4');
  
  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight text-white flex items-center gap-4">
          <LucidePalette className="w-8 h-8 text-emerald-500" />
          Palette Lab Manager
        </h1>
        <p className="text-zinc-500 max-w-2xl font-medium">A visual studio for neural color blending, token generation, and high-fidelity accessibility audits.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-10 shadow-2xl">
          <div className="flex flex-col gap-10">
            <div className="flex justify-between items-start">
               <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Chromodynamics Studio</h3>
                  <p className="text-zinc-500 text-sm">Adjust blending modes and neural weight to generate consistent color families.</p>
               </div>
               <div className="flex gap-2">
                  <button className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-emerald-500 transition-all">Generate Variant</button>
               </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
               <PaletteSwatch color="#06B6D4" label="Cyan-500" active={selectedColor === '#06B6D4'} onClick={() => setSelectedColor('#06B6D4')} />
               <PaletteSwatch color="#2563EB" label="Blue-600" active={selectedColor === '#2563EB'} onClick={() => setSelectedColor('#2563EB')} />
               <PaletteSwatch color="#9333EA" label="Purple-600" active={selectedColor === '#9333EA'} onClick={() => setSelectedColor('#9333EA')} />
               <PaletteSwatch color="#10B981" label="Emerald-500" active={selectedColor === '#10B981'} onClick={() => setSelectedColor('#10B981')} />
            </div>

            <div className="bg-[#161618] border border-[#232326] rounded-2xl p-8 space-y-6">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <LucidePipette className="w-4 h-4 text-emerald-400" />
                     <span className="text-[10px] font-black uppercase text-white tracking-widest">Accessibility Audit</span>
                  </div>
                  <span className="text-[10px] font-black uppercase text-green-500 tracking-widest bg-green-500/10 px-2 py-1 rounded">AAA Compliant</span>
               </div>
               <div className="flex items-center gap-6">
                  <div className="flex-1 h-24 rounded-xl flex items-center justify-center font-bold text-xl" style={{ backgroundColor: selectedColor }}>
                     <span className={cn(selectedColor === '#06B6D4' ? 'text-black' : 'text-white')}>Preview Text</span>
                  </div>
                  <div className="space-y-2">
                     <div className="flex justify-between w-40 text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Contrast Ratio <span>7.2:1</span></div>
                     <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="w-[72%] h-full bg-green-500"></div>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        </div>

        <aside className="space-y-8">
           <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl">
              <h4 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6">Active Tokens</h4>
              <div className="space-y-4">
                 <TokenItem label="primary-main" value={selectedColor} />
                 <TokenItem label="primary-soft" value={`${selectedColor}1A`} />
                 <TokenItem label="primary-border" value={`${selectedColor}33`} />
              </div>
           </div>
        </aside>
      </div>
    </div>
  );
}

function PaletteSwatch({ color, label, active, onClick }: { color: string, label: string, active: boolean, onClick: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "cursor-pointer group space-y-3 transition-all",
        active ? "scale-105" : "hover:scale-102"
      )}
    >
      <div 
        className={cn(
          "w-full aspect-square rounded-2xl border-4 transition-all",
          active ? "border-emerald-500 shadow-xl" : "border-transparent group-hover:border-[#1F1F22]"
        )}
        style={{ backgroundColor: color }}
      />
      <div className="text-center">
        <p className="text-[10px] font-black uppercase text-white tracking-widest">{label}</p>
        <p className="text-[9px] font-mono text-zinc-600">{color.toUpperCase()}</p>
      </div>
    </div>
  );
}

function TokenItem({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-[#1F1F22]">
       <p className="text-[10px] font-bold text-white uppercase tracking-tighter leading-none">{label}</p>
       <p className="text-[9px] text-zinc-600 font-mono">{value}</p>
    </div>
  );
}

function MutationView() {
  const [entropy, setEntropy] = useState(74);
  const [precision, setPrecision] = useState(90);
  const [bias, setBias] = useState('modernist');

  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight text-white flex items-center gap-4">
          <LucideSliders className="w-8 h-8 text-amber-500" />
          Neural Mutation Control
        </h1>
        <p className="text-zinc-500 max-w-2xl font-medium">A high-precision dashboard for fine-tuning generative weights, entropy thresholds, and architectural bias.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-10 shadow-2xl flex flex-col gap-10">
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-white">Entropy Modulation</h3>
            <p className="text-zinc-500 text-sm">Determines the &quot;uniqueness&quot; of the synthesis. Higher entropy leads to non-standard architectural forms.</p>
          </div>

          <div className="space-y-10">
            <MutationSlider label="Variance Cluster" value={entropy} onChange={setEntropy} color="amber" />
            <MutationSlider label="Synthesis Precision" value={precision} onChange={setPrecision} color="blue" />
          </div>

          <div className="pt-6 border-t border-[#1F1F22] flex gap-4">
            <button className="flex-1 bg-amber-600 text-black py-4 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-500 transition-all">Apply Parameters</button>
            <button className="px-6 border border-[#232326] text-zinc-500 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest hover:text-white transition-all">Reset Default</button>
          </div>
        </div>

        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-10 shadow-2xl flex flex-col justify-between">
           <div className="space-y-6">
              <h3 className="text-xl font-bold text-white">Model Bias Calibration</h3>
              <div className="grid grid-cols-1 gap-3">
                 <BiasOption active={bias === 'modernist'} onClick={() => setBias('modernist')} label="Modernist" description="Prioritizes Swiss design principles and grid-based harmony." />
                 <BiasOption active={bias === 'neo-brutal'} onClick={() => setBias('neo-brutal')} label="Neo-Brutal" description="Emphasizes raw architectural elements and high-contrast typography." />
                 <BiasOption active={bias === 'glass-lumina'} onClick={() => setBias('glass-lumina')} label="Glass Lumina" description="Optimizes for heavy glassmorphism and refraction experiments." />
              </div>
           </div>

           <div className="bg-black/40 rounded-2xl p-6 border border-[#1F1F22] mt-10">
              <div className="flex items-center gap-3 mb-4">
                 <LucideCpu className="w-4 h-4 text-amber-500 animate-pulse" />
                 <span className="text-[10px] font-black uppercase text-white tracking-widest leading-none">Real-time Visualization</span>
              </div>
              <div className="h-24 flex items-end gap-1 px-4">
                 {[...Array(20)].map((_, i) => (
                   <motion.div 
                    key={i}
                    animate={{ height: `${((i * 17) % 80) + 20}%` }}
                    transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse', delay: i * 0.05 }}
                    className="flex-1 bg-amber-500/20 rounded-t-sm"
                   />
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function MutationSlider({ label, value, onChange, color }: { label: string, value: number, onChange: (v: number) => void, color: 'amber'|'blue' }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end">
        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">{label}</span>
        <span className={cn("text-[10px] font-mono", color === 'amber' ? 'text-amber-500' : 'text-blue-500')}>{value / 100} λ</span>
      </div>
      <input 
        type="range" min="0" max="100" value={value} 
        onChange={(e) => onChange(parseInt(e.target.value))}
        className={cn("w-full accent-slider h-1 rounded-full cursor-pointer", color === 'amber' ? 'accent-amber-500' : 'accent-blue-500')} 
      />
    </div>
  );
}

function BiasOption({ active, onClick, label, description }: { active: boolean, onClick: () => void, label: string, description: string }) {
  return (
     <button 
      onClick={onClick}
      className={cn(
        "text-left p-6 rounded-2xl border transition-all relative overflow-hidden group",
        active ? "bg-amber-500/5 border-amber-500/30 ring-1 ring-amber-500/20" : "bg-black/20 border-white/5 hover:border-white/10"
      )}
     >
       <div className="relative z-10">
          <p className={cn("text-sm font-black uppercase tracking-widest mb-1", active ? "text-amber-500" : "text-white")}>{label}</p>
          <p className="text-[11px] text-zinc-500 leading-relaxed font-medium">{description}</p>
       </div>
       {active && (
         <motion.div layoutId="bias-glow" className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 blur-3xl rounded-full" />
       )}
     </button>
  );
}

function ExportView() {
  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight text-white flex items-center gap-4">
          <LucideDownload className="w-8 h-8 text-blue-500" />
          Global Style Export
        </h1>
        <p className="text-zinc-500 max-w-2xl font-medium">A professional hub for exporting synthesized tokens, CSS variables, and architectural schemas for production scaling.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
           <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-[#1F1F22] bg-[#0F0F11] flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <LucideCode2 className="w-4 h-4 text-blue-500" />
                    <span className="text-[10px] font-black uppercase text-white tracking-widest">Tailwind CSS Variable Map</span>
                 </div>
                 <div className="flex gap-2">
                    <span className="px-2 py-1 rounded bg-blue-500/10 text-blue-500 text-[8px] font-black uppercase tracking-widest">JSON</span>
                    <span className="px-2 py-1 rounded bg-zinc-800 text-zinc-500 text-[8px] font-black uppercase tracking-widest">SCSS</span>
                 </div>
              </div>
              <div className="p-10 font-mono text-xs text-zinc-400 bg-black/20 overflow-x-auto CustomScrollbar">
                 <pre className="space-y-1">
                   <div className="text-blue-500 italic">{"/* Lumina System Design Tokens */"}</div>
                   <div><span className="text-purple-400">:root</span> <span className="text-zinc-600">{"{"}</span></div>
                   <div className="pl-6">--aether-cyan: <span className="text-cyan-400">#06B6D4</span>;</div>
                   <div className="pl-6">--aether-blue: <span className="text-blue-500">#2563EB</span>;</div>
                   <div className="pl-6">--aether-blur: <span className="text-amber-500">12px</span>;</div>
                   <div className="pl-6">--aether-alpha: <span className="text-zinc-500">0.15</span>;</div>
                   <div className="pl-6">--aether-noise: <span className="text-zinc-500">url(&apos;/assets/noise.png&apos;)</span>;</div>
                   <div><span className="text-zinc-600">{"}"}</span></div>
                 </pre>
              </div>
           </div>

           <div className="grid grid-cols-2 gap-4">
              <ExportCard title="Full Schema Export" format="JSON v2" icon={<LucideShare2 className="w-5 h-5" />} />
              <ExportCard title="Motion Signature" format="Framer Motion" icon={<LucideActivity className="w-5 h-5" />} />
           </div>
        </div>

        <aside className="space-y-6">
           <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-8 shadow-xl text-center space-y-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500" />
              <div className="w-16 h-16 bg-blue-600/10 rounded-full flex items-center justify-center mx-auto text-blue-500">
                 <LucideZap className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                 <h4 className="text-lg font-bold text-white">Production Ready</h4>
                 <p className="text-xs text-zinc-500 leading-relaxed font-medium">Your architectural tokens are verified against WCAG standards and ready for React integration.</p>
              </div>
              <button className="w-full bg-blue-600 text-white py-4 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-[0_15px_30px_rgba(37,99,235,0.3)] hover:translate-y-[-2px] transition-all">Download All Assets</button>
           </div>
        </aside>
      </div>
    </div>
  );
}

function ExportCard({ title, format, icon }: { title: string, format: string, icon: React.ReactNode }) {
  return (
    <button className="bg-[#0D0D0E] border border-[#1F1F22] p-8 rounded-3xl flex flex-col items-center justify-center gap-4 group hover:border-blue-500/30 transition-all shadow-xl">
       <div className="text-zinc-500 group-hover:text-blue-500 transition-colors">{icon}</div>
       <div className="text-center">
          <p className="text-[11px] text-white font-bold tracking-tight">{title}</p>
          <p className="text-[9px] text-zinc-600 font-mono mt-1 uppercase tracking-widest">{format}</p>
       </div>
    </button>
  );
}

function InstallView() {
  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight text-white flex items-center gap-4">
          <LucideBox className="w-8 h-8 text-purple-500" />
          Technical Installation Guide
        </h1>
        <p className="text-zinc-500 max-w-2xl font-medium">A step-by-step developer orchestration flow for integrating Aether plugins and the design SDK into your codebase.</p>
      </div>

      <div className="max-w-4xl space-y-6">
         <InstallStep 
            number="01" 
            title="Registry Authentication" 
            description="Initialize the secure design bridge by authenticating with your Aether identity token."
            command="npx aether-design@latest auth init --token <KEY>"
         />
         <InstallStep 
            number="02" 
            title="Core Library Installation" 
            description="Deploy the core Lumina Design System and motion engine dependencies to your project."
            command="npm i @aether-studio/core framer-motion lucide-react"
         />
         <InstallStep 
            number="03" 
            title="Architectural Handshake" 
            description="Establish the global design context and import your synthesized vault tokens."
            command="npx aether sync --vault aurora-ember-cyber"
         />
      </div>
    </div>
  );
}

function InstallStep({ number, title, description, command }: { number: string, title: string, description: string, command: string }) {
  return (
    <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-10 flex gap-10 shadow-xl group hover:border-[#232326] transition-all">
       <div className="text-4xl font-black text-zinc-800 tabular-nums border-r border-[#1F1F22] pr-10 flex items-center">
          {number}
       </div>
       <div className="flex-1 space-y-6">
          <div className="space-y-2">
             <h3 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors uppercase tracking-tight">{title}</h3>
             <p className="text-zinc-500 text-sm leading-relaxed max-w-lg">{description}</p>
          </div>
          <div className="bg-black/40 rounded-xl p-6 relative flex items-center justify-between border border-white/5">
             <code className="text-xs text-purple-400 font-mono">{command}</code>
             <button className="text-zinc-600 hover:text-white transition-colors">
                <LucideCopy className="w-4 h-4" />
             </button>
          </div>
       </div>
    </div>
  );
}

function DocsView() {
  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight text-white flex items-center gap-4">
          <LucideFileCode className="w-8 h-8 text-blue-500" />
          Developer Orchestration Manual
        </h1>
        <p className="text-zinc-500 max-w-2xl font-medium">Technical specifications and library archetypes for the Aurora Ember-Cyber neural design ecosystem.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-12">
          {/* Section: Architecture */}
          <DocSection 
            title="Core Architecture" 
            icon={<LucideCpu className="w-5 h-5 text-blue-500" />}
            content={`The AetherStudio operates on a decoupled neural-to-edge architecture.
            
### Headless Synthesis Engine
All design architectures are generated via the **Gemini 3 Flash** neural stage using custom-weighted design tokens.
            
### Persistence Layer
Real-time state synchronization is managed by **Firestore Enterprise**, utilizing regional clusters in \`europe-west2\` for low-latency retrieval.`} 
          />

          {/* Section: Lib Folder Documentation */}
          <DocSection 
            title="Infrastructure Library (/lib)" 
            icon={<LucideFileCode className="w-5 h-5 text-amber-500" />}
            content={`The \`/lib\` directory contains the primary orchestration gateways for the foundry.

### firebase.ts
The centralized initialization bridge for Firebase Auth and Firestore.
- **Initialization**: Automatically detects environment configurations.
- **Service Proxies**: Provides hardened exports for \`auth\` and \`db\`.
- **Error Orchestration**: Implements the \`handleFirestoreError\` wrapper for consistent security reporting.

### utils.ts
Contains high-fidelity utility functions for class naming composition (\`cn\`) and architectural string manipulation.`} 
          />

          {/* Section: Synthesis Workflow */}
          <DocSection 
            title="Synthesis Pipeline" 
            icon={<LucideWorkflow className="w-5 h-5 text-emerald-500" />}
            content={`Integrating synthesized assets requires the following orchestration steps:

1. **Prompt Injection**: Transmit high-fidelity design goals to the synthesis stage.
2. **Schema Verification**: Ensure the generated JSON matches the internal \`SynthesisResult\` archetype.
3. **Vault Commitment**: Archive the design with orchestration notes for long-term intelligence recovery.`} 
          />
        </div>

        <aside className="space-y-8">
          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-5">
               <LucideShieldCheck className="w-20 h-20" />
             </div>
             <h4 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 leading-relaxed">Security Fortress</h4>
             <div className="space-y-4">
                <p className="text-xs text-zinc-400 font-medium leading-relaxed">Access is controlled via **Zero-Trust Firestore Rules**.</p>
                <div className="flex flex-col gap-2">
                   <div className="flex items-center gap-2 text-[10px] text-blue-500 font-mono">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> OWNERSHIP_ISOLATION
                   </div>
                   <div className="flex items-center gap-2 text-[10px] text-amber-500 font-mono">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div> STRATIFIED_ROLES
                   </div>
                   <div className="flex items-center gap-2 text-[10px] text-green-500 font-mono">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> IMMUTABLE_TIMESTAMP
                   </div>
                </div>
             </div>
          </div>

          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6 shadow-xl">
             <h4 className="text-[10px] uppercase font-black text-zinc-500 tracking-widest mb-6 leading-relaxed">System Identities</h4>
             <div className="space-y-3">
                <div className="p-3 bg-black/40 rounded-lg border border-[#1F1F22]">
                   <p className="text-[10px] font-bold text-white mb-1 uppercase tracking-tighter leading-none">Primary Author</p>
                   <p className="text-[9px] text-zinc-600 font-mono">Aurora Ember-Cyber</p>
                </div>
                <div className="p-3 bg-black/40 rounded-lg border border-[#1F1F22]">
                   <p className="text-[10px] font-bold text-white mb-1 uppercase tracking-tighter leading-none">Target Environment</p>
                   <p className="text-[9px] text-zinc-600 font-mono">digitalpictureframe.shop</p>
                </div>
             </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function DocSection({ title, icon, content }: { title: string, icon: React.ReactNode, content: string }) {
  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-[#1F1F22]">
        {icon}
        <h2 className="text-sm font-black uppercase tracking-[0.2em] text-white/80">{title}</h2>
      </div>
      <div className="prose prose-invert max-w-none prose-sm prose-zinc">
         <ReactMarkdown 
           components={{
             h3: ({...props}) => <h3 className="text-white font-bold text-lg mb-2" {...props} />,
             p: ({...props}) => <p className="text-zinc-400 leading-relaxed mb-4" {...props} />,
             li: ({...props}) => <li className="text-zinc-400 mb-1" {...props} />,
             code: ({...props}) => <code className="bg-[#161618] px-1.5 py-0.5 rounded border border-[#232326] text-blue-400 font-mono text-[10px]" {...props} />,
             ul: ({...props}) => <ul className="list-disc pl-5 mb-4" {...props} />,
           }}
         >
           {content}
         </ReactMarkdown>
      </div>
    </section>
  );
}
function ConnectView({ licenses }: { licenses: ProjectLicense[] }) {
  return (
    <div className="space-y-12 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 text-center md:text-left">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 text-white">Deployment Hub</h1>
          <p className="text-zinc-500 max-w-xl font-medium">Securely connect and distribute your AI design nodes across global engineering infrastructure.</p>
        </div>
        <div className="flex items-center gap-2 bg-[#161618] border border-[#232326] px-4 py-2 rounded text-[10px] font-black uppercase tracking-widest text-[#D13C2D] shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-[#D13C2D] animate-ping"></div> Production Guard Active
        </div>
      </div>

      {/* Dynamic Authorization Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {licenses.length === 0 ? (
          <div className="lg:col-span-3 bg-blue-600/5 border border-blue-600/10 rounded-2xl p-12 text-center flex flex-col items-center gap-4">
             <LucideGlobe className="w-12 h-12 text-blue-500/20" />
             <p className="text-xs text-zinc-500 uppercase font-black tracking-widest">No active domain authorizations detected in registry.</p>
             <button className="bg-blue-600 text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-blue-500 transition-all">Issue Global License</button>
          </div>
        ) : licenses.map(lic => (
          <div key={lic.id} className="bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl p-6 hover:border-blue-500/50 transition-all group">
            <div className="flex justify-between items-start mb-6">
               <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-500">
                  <LucideGlobe className="w-5 h-5" />
               </div>
               <span className={cn(
                 "px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest",
                 lic.status === 'active' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
               )}>{lic.status}</span>
            </div>
            <h4 className="text-white font-bold mb-1">{lic.domain}</h4>
            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-4">{lic.id.slice(0, 12)}</p>
            <div className="flex justify-between items-center pt-4 border-t border-[#1F1F22]">
               <span className="text-[9px] text-zinc-500 font-black uppercase tracking-widest">{lic.plan} PLAN</span>
               <span className="text-[9px] text-zinc-400 font-mono">Expires: {lic.expiry}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl p-10 flex flex-col items-center text-center space-y-8 relative overflow-hidden shadow-2xl group">
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] scale-150 rotate-12 group-hover:scale-175 group-hover:opacity-[0.05] transition-all duration-700">
            <LucideGlobe className="w-40 h-40" />
          </div>
          <div className="w-24 h-24 bg-blue-600/10 rounded-3xl flex items-center justify-center text-blue-600 shadow-[0_0_50px_rgba(37,99,235,0.1)] relative z-10 ring-1 ring-blue-500/20">
            <LucideGlobe className="w-12 h-12" />
          </div>
          <div className="relative z-10">
            <h3 className="text-2xl font-bold tracking-tight text-white">Standard API Gateway</h3>
            <p className="text-zinc-500 mt-3 max-w-sm font-medium leading-relaxed">Connect via our global CDN endpoints for sub-50ms design retrieval via authenticated edge nodes.</p>
          </div>
          <div className="w-full bg-[#0A0A0B] border border-[#232326] p-5 rounded-xl font-mono text-[11px] text-zinc-400 flex justify-between items-center group/url relative z-10 hover:border-blue-500/30 transition-all shadow-inner overflow-hidden">
            <span className="truncate pr-4 select-all">https://api.aether.io/v1/design/alpha_node</span>
            <button className="text-blue-500 uppercase font-black tracking-widest text-[9px] opacity-0 group-hover/url:opacity-100 transition-opacity whitespace-nowrap bg-blue-500/10 px-2 py-1 rounded">Copy URL</button>
          </div>
          <button className="w-full bg-blue-600 text-white py-4 rounded-xl font-black uppercase tracking-[0.25em] text-xs shadow-[0_0_30px_rgba(37,99,235,0.2)] hover:bg-blue-500 transition-all active:scale-95 z-10">
            Activate Cluster Endpoint
          </button>
        </div>

        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl p-10 flex flex-col items-center text-center space-y-8 relative overflow-hidden shadow-2xl group">
          <div className="absolute bottom-0 left-0 p-8 opacity-[0.03] -rotate-12 group-hover:-rotate-24 group-hover:opacity-[0.05] transition-all duration-700">
            <LucideCode2 className="w-40 h-40" />
          </div>
          <div className="w-24 h-24 bg-green-600/10 rounded-3xl flex items-center justify-center text-green-600 shadow-[0_0_50px_rgba(34,197,94,0.1)] relative z-10 ring-1 ring-green-500/20">
            <LucideCode2 className="w-12 h-12" />
          </div>
          <div className="relative z-10">
            <h3 className="text-2xl font-bold tracking-tight text-white">SDK Distribution</h3>
            <p className="text-zinc-500 mt-3 max-w-sm font-medium leading-relaxed">Native implementation for React, Vue, and Mobile frameworks. Full TypeScript support included.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 w-full relative z-10">
            <ConnectionBadge label="@aether/react" status="Latest" />
            <ConnectionBadge label="@aether/native" status="Latest" />
            <ConnectionBadge label="@aether/vue" status="Soon" disabled />
            <ConnectionBadge label="@aether/figma" status="v0.9" />
          </div>
          <button className="w-full border border-[#232326] text-white py-4 rounded-xl font-black uppercase tracking-[0.25em] text-xs hover:bg-[#161618] hover:border-white/10 transition-all active:scale-95 z-10">
            Download SDK Bundle
          </button>
        </div>
      </div>
    </div>
  );
}

function ConnectionBadge({ label, status, disabled = false }: { label: string, status: string, disabled?: boolean }) {
  return (
    <div className={cn(
      "bg-[#0A0A0B] border border-[#232326] p-4 rounded-xl flex flex-col items-start gap-1 transition-all group cursor-pointer",
      disabled ? "opacity-30 grayscale cursor-not-allowed" : "hover:border-blue-500/30 hover:bg-[#111112]"
    )}>
      <span className={cn("text-[10px] font-bold transition-colors", disabled ? "text-zinc-600" : "text-zinc-300 group-hover:text-white")}>{label}</span>
      <span className="text-[8px] font-mono text-zinc-600 tracking-widest uppercase">{status}</span>
    </div>
  );
}

// --- Shared UI Components ---

function AdSuiteView() {
  const [headline, setHeadline] = useState('The Ethereal Collection');
  const [activePreset, setActivePreset] = useState('9:16');
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10 pb-24"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
           <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-500 text-[9px] font-black uppercase tracking-widest rounded">Workspace</span>
        </div>
        <h1 className="text-5xl font-black tracking-tight text-white leading-none mt-2 uppercase">Ad Block Studio</h1>
        <p className="text-zinc-500 max-w-xl font-medium mt-1">Create multi-platform visual assets with AI-driven performance optimization and batch processing.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-3 space-y-6">
          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl p-6 shadow-xl">
             <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-[0.2em] mb-6 flex items-center gap-2">
               <LucideLayoutDashboard className="w-3 h-3" /> Canvas Presets
             </h5>
             <div className="grid grid-cols-3 gap-3">
               <PresetCard label="9:16" sub="Story" active={activePreset === '9:16'} onClick={() => setActivePreset('9:16')} ratio="h-10 w-6" />
               <PresetCard label="1:1" sub="Feed" active={activePreset === '1:1'} onClick={() => setActivePreset('1:1')} ratio="h-8 w-8" />
               <PresetCard label="4:5" sub="Display" active={activePreset === '4:5'} onClick={() => setActivePreset('4:5')} ratio="h-9 w-7.5" />
             </div>
          </div>

          <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl p-6 shadow-xl space-y-8">
             <h5 className="text-[10px] uppercase font-black text-zinc-500 tracking-[0.2em] flex items-center gap-2">
               <LucideSettings className="w-3 h-3" /> Global Properties
             </h5>
             
             <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[9px] text-zinc-500 uppercase font-black tracking-widest">Headline Text</label>
                  <input 
                    type="text" 
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full bg-[#161618] border border-[#232326] rounded-xl px-4 py-3 text-white text-xs focus:outline-none focus:border-indigo-500/50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] text-zinc-500 uppercase font-black tracking-widest">Primary Visual</label>
                  <div className="aspect-video bg-[#161618] border border-[#232326] rounded-xl overflow-hidden relative group cursor-pointer">
                    <Image src="https://picsum.photos/seed/ethereal/800/600" fill className="object-cover opacity-60 group-hover:opacity-80 transition-opacity" alt="Vis" referrerPolicy="no-referrer" />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[#1F1F22]">
                   <div className="flex justify-between items-center">
                      <label className="text-[9px] text-zinc-500 uppercase font-black tracking-widest">AI CTA Suggestions</label>
                      <LucideSparkles className="w-3 h-3 text-indigo-500 animate-pulse" />
                   </div>
                   <div className="flex flex-wrap gap-2">
                      {['Shop Now', 'Discover More', 'Get Started'].map(label => (
                        <button key={label} className="px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-[#161618] text-zinc-500 border border-[#232326] hover:text-white transition-colors">{label}</button>
                      ))}
                   </div>
                </div>
             </div>
          </div>
        </div>

        <div className="xl:col-span-9 bg-[#0D0D0E] border border-[#1F1F22] rounded-[48px] p-12 overflow-hidden shadow-2xl relative min-h-[740px] flex items-center justify-center">
            <div className="absolute top-8 left-12 flex items-center gap-4">
              <div className="flex gap-1.5">
                 <div className="w-2.5 h-2.5 rounded-full bg-red-400 opacity-40" />
                 <div className="w-2.5 h-2.5 rounded-full bg-amber-400 opacity-40" />
                 <div className="w-2.5 h-2.5 rounded-full bg-green-400 opacity-40" />
              </div>
              <span className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">Live Preview: Instagram Story</span>
            </div>

            <div className="w-[300px] h-[600px] bg-black rounded-[48px] border-[6px] border-[#1F1F22] shadow-[0_40px_80px_rgba(0,0,0,0.9)] relative overflow-hidden ring-1 ring-white/5">
               <div className="h-full w-full relative">
                  <Image src="https://picsum.photos/seed/ethereal/900/1600" fill className="object-cover opacity-80" alt="Preview" referrerPolicy="no-referrer" />
                  <div className="absolute inset-x-8 bottom-12 space-y-5 text-center flex flex-col items-center">
                     <span className="text-[8px] font-black text-white/40 tracking-[0.5em] uppercase">Summer 2024</span>
                     <h2 className="text-3xl font-black text-white leading-none tracking-tighter uppercase">{headline}</h2>
                     <p className="text-white/60 text-[10px] leading-relaxed max-w-[200px]">Redefining modern aesthetics through technical precision and fluid form.</p>
                     <button className="w-full bg-white text-black py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2">
                        Shop Now <LucideChevronRight className="w-3.5 h-3.5" />
                     </button>
                  </div>
               </div>
            </div>

            <button className="absolute right-12 bottom-12 w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all">
               <LucidePlus className="w-6 h-6" />
            </button>
        </div>
      </div>
    </motion.div>
  );
}

function FigmaBridgeView() {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-12 pb-24"
    >
      <div className="flex flex-col gap-2">
        <span className="text-indigo-500 text-[10px] font-black uppercase tracking-[0.3em]">Asset Bridge</span>
        <h1 className="text-5xl font-black tracking-tight text-white leading-none mt-2 uppercase">Figma Sync Manager</h1>
        <p className="text-zinc-500 max-w-xl font-medium mt-1">Transition your intelligent generations into high-fidelity Figma components with structural integrity.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-8 space-y-8">
           <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-[#1F1F22] bg-[#0F0F11] flex justify-between items-center">
                 <h3 className="text-[11px] font-black text-white uppercase tracking-widest flex items-center gap-3">
                   Asset Queue <span className="text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded ml-2">12 NEW</span>
                 </h3>
                 <button className="text-[10px] text-zinc-500 uppercase font-black tracking-widest hover:text-white transition-colors">Select All</button>
              </div>
              <div className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-black/20">
                 <FigmaAssetCard title="Marketing Hero v2" sub="Auto-layout • 12 Layers" img="https://picsum.photos/seed/hero/400/300" selected />
                 <FigmaAssetCard title="Data Visualization Grid" sub="SVG • Individual Layers" img="https://picsum.photos/seed/chart/400/300" />
                 <FigmaAssetCard title="Typography System" sub="Manrope & Inter Sets" img="https://picsum.photos/seed/typo/400/300" />
                 <FigmaAssetCard title="Nav Blocks (Primary)" sub="Glassmorphism • Flex" img="https://picsum.photos/seed/nav/400/300" active />
              </div>
           </div>

           <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-2xl p-6">
              <h4 className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-6">Version History</h4>
              <div className="space-y-2">
                 <div className="p-4 bg-black/40 rounded-xl border border-white/5 flex items-center justify-between group hover:border-white/10 transition-colors">
                    <div className="flex items-center gap-4">
                       <LucideActivity className="w-5 h-5 text-zinc-500" />
                       <div>
                          <p className="text-xs font-bold text-white leading-none">Design System Core V2</p>
                          <p className="text-[9px] text-zinc-600 mt-1 uppercase">32 Assets • Color Styles, Typography</p>
                       </div>
                    </div>
                    <span className="text-[9px] text-zinc-600 font-mono">Oct 24, 2:15 PM</span>
                 </div>
              </div>
           </div>
        </div>

        <aside className="xl:col-span-4 space-y-6">
           <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-3xl p-8 shadow-2xl space-y-10">
              <div className="space-y-6">
                 <h5 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] flex items-center gap-3">
                   <LucideSettings className="w-4 h-4" /> Export Settings
                 </h5>
                 <div className="space-y-4">
                    <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Format Selection</p>
                    <div className="grid grid-cols-2 gap-2">
                       <button className="bg-indigo-600 text-white rounded-xl py-4 border border-indigo-500/50 shadow-xl text-[10px] font-black uppercase tracking-widest">SVG (Vector)</button>
                       <button className="bg-[#161618] text-zinc-500 rounded-xl py-4 border border-[#232326] text-[10px] font-black uppercase tracking-widest">PNG (3x)</button>
                    </div>
                 </div>
              </div>

              <div className="space-y-6">
                 <ExportToggle label="Auto-Layout Preservation" description="Keep flex containers intact" active />
                 <ExportToggle label="Individual Layer Export" description="Deconstruct grouped components" />
                 <ExportToggle label="Style Dictionary Sync" description="Export design tokens (JSON)" active />
              </div>

              <button className="w-full bg-indigo-600 text-white py-6 rounded-3xl font-black uppercase tracking-[0.3em] text-sm shadow-[0_20px_50px_rgba(79,70,229,0.4)] hover:shadow-[0_20px_60px_rgba(79,70,229,0.5)] transition-all flex flex-col items-center gap-2">
                 <LucideZap className="w-6 h-6 animate-pulse" />
                 Push to Figma
                 <span className="text-[9px] opacity-60 font-black">4 Assets Ready • Estimated time: 2s</span>
              </button>
           </div>

           <div className="bg-[#161618] border border-zinc-800 rounded-2xl p-6 flex items-center justify-between group cursor-pointer hover:border-indigo-500/30 transition-all">
              <div className="flex gap-3 items-center">
                 <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform">
                    <LucidePlus className="w-5 h-5" />
                 </div>
                 <span className="text-[10px] font-black uppercase text-zinc-500 group-hover:text-white transition-colors">Generate More Assets</span>
              </div>
           </div>
        </aside>
      </div>
    </motion.div>
  );
}

function PaletteVisualizerView() {
  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-2">
        <h1 className="text-6xl font-black tracking-tighter text-white uppercase leading-none">Palette Lab</h1>
        <p className="text-zinc-500 max-w-xl font-medium mt-2">Experimental chromodynamic utility for testing color synergies in production environments.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[600px]">
        <div className="bg-indigo-600 rounded-[64px] flex flex-col items-center justify-center p-12 text-center group cursor-pointer relative overflow-hidden">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-400 to-indigo-800 transition-transform duration-1000 group-hover:scale-110 opacity-50" />
           <div className="relative z-10 space-y-4">
              <h3 className="text-4xl font-black text-white tracking-widest uppercase">Deep Indigo</h3>
              <p className="font-mono text-indigo-200 uppercase tracking-widest">#4F46E5</p>
           </div>
        </div>
        <div className="bg-stone-900 rounded-[64px] border border-white/10 flex flex-col items-center justify-center p-12 text-center group cursor-pointer relative overflow-hidden">
           <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white/5 to-transparent" />
           <div className="relative z-10 space-y-4">
              <h3 className="text-4xl font-black text-white tracking-widest uppercase">Ethereal White</h3>
              <p className="font-mono text-zinc-500 uppercase tracking-widest">#F9FAFB</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
         {['#000000', '#1C1C1E', '#2C2C2E', '#3A3A3C', '#48484A', '#F2F2F7'].map(color => (
            <div key={color} className="aspect-square rounded-3xl p-4 flex flex-col justify-end border border-white/5 group hover:border-indigo-500 transition-all cursor-pointer" style={{ backgroundColor: color }}>
               <span className="text-[10px] font-black uppercase text-white tracking-widest mix-blend-difference">{color}</span>
            </div>
         ))}
      </div>
    </div>
  );
}

function GradientLabView() {
  return (
    <div className="space-y-12 pb-24">
      <div className="flex flex-col gap-2 text-center md:text-left">
        <h1 className="text-7xl font-black tracking-tighter text-white uppercase leading-none">Gradient Lab</h1>
        <p className="text-zinc-500 max-w-xl font-medium mt-4">Technical building blocks for Tailwind text gradients and architectural patterns.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <div className="space-y-6">
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 leading-tight">Architecting the future through iridescent logic.</h2>
            <div className="p-8 bg-[#161618] border border-[#232326] rounded-2xl">
               <code className="text-xs text-indigo-400 font-mono">bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500</code>
            </div>
         </div>
         <div className="aspect-video bg-indigo-600 rounded-[48px] shadow-[0_0_100px_rgba(79,70,229,0.3)] flex items-center justify-center overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-tr from-black via-transparent to-white/20" />
            <motion.div 
               animate={{ rotate: 360 }}
               transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
               className="w-[150%] h-[150%] bg-[conic-gradient(from_0deg,_indigo,_purple,_pink,_indigo)] opacity-20 blur-3xl"
            />
            <span className="relative z-10 text-white font-black uppercase tracking-[1em] text-sm group-hover:scale-125 transition-transform">Synthesis</span>
         </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
         <div className="p-10 bg-[#0D0D0E] border border-white/5 rounded-3xl text-center space-y-4 hover:border-indigo-500/30 transition-all group">
            <div className="w-16 h-1 bg-gradient-to-r from-indigo-500 to-pink-500 mx-auto rounded-full" />
            <p className="text-xs font-bold text-white group-hover:text-indigo-400">Iridescent Core</p>
         </div>
         <div className="p-10 bg-[#0D0D0E] border border-white/5 rounded-3xl text-center space-y-4 hover:border-purple-500/30 transition-all group">
            <div className="w-16 h-1 bg-gradient-to-r from-purple-500 to-amber-500 mx-auto rounded-full" />
            <p className="text-xs font-bold text-white group-hover:text-purple-400">Royal Drift</p>
         </div>
      </div>
    </div>
  );
}

function FigmaAssetCard({ title, sub, img, selected = false, active = false }: { title: string, sub: string, img: string, selected?: boolean, active?: boolean }) {
  return (
    <div className={cn(
      "p-6 rounded-2xl border-2 transition-all cursor-pointer relative group",
      selected ? "bg-indigo-600/5 border-indigo-600 shadow-xl" : "bg-[#111112] border-[#1F1F22] hover:border-[#232326]",
      active && "ring-2 ring-indigo-500 ring-offset-4 ring-offset-black"
    )}>
       <div className="aspect-video rounded-xl overflow-hidden mb-6 relative">
          <Image src={img} fill className="object-cover opacity-60 group-hover:opacity-100 transition-opacity" alt={title} referrerPolicy="no-referrer" />
          <div className="absolute inset-0 flex items-center justify-center">
             <div className="bg-black/80 px-3 py-1 rounded text-[8px] font-mono text-white/50 uppercase tracking-widest">{title.toUpperCase().replace(/\s+/g, '_')}</div>
          </div>
       </div>
       <div>
          <h5 className="text-xs font-bold text-white mb-1">{title}</h5>
          <p className="text-[10px] text-zinc-600 font-medium">{sub}</p>
       </div>
       <div className="absolute top-4 right-4">
          <div className={cn(
            "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all",
            selected ? "bg-indigo-600 border-indigo-600 text-white" : "border-[#1F1F22] bg-black"
          )}>
            {selected && <LucideCheck className="w-3 h-3" />}
          </div>
       </div>
    </div>
  );
}

function ExportToggle({ label, description, active = false }: { label: string, description: string, active?: boolean }) {
  return (
    <div className="flex items-center justify-between">
       <div className="space-y-1">
          <p className="text-[11px] font-bold text-white leading-none">{label}</p>
          <p className="text-[9px] text-zinc-600 font-medium">{description}</p>
       </div>
       <button className={cn(
         "w-10 h-5 rounded-full transition-all relative p-1 leading-none",
         active ? "bg-indigo-600" : "bg-zinc-800"
       )}>
          <div className={cn(
            "h-3 w-3 bg-white rounded-full transition-all",
            active ? "translate-x-5" : "translate-x-0"
          )} />
       </button>
    </div>
  );
}

function PresetCard({ label, sub, active, onClick, ratio }: { label: string, sub: string, active: boolean, onClick: () => void, ratio: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all gap-3",
        active ? "bg-indigo-600/5 border-indigo-600 shadow-xl" : "bg-[#161618] border-[#232326] hover:border-[#1F1F22]"
      )}
    >
      <div className={cn("bg-zinc-800 border border-zinc-700 rounded-sm mb-1", ratio, active && "border-indigo-500/50")} />
      <div className="text-center">
        <p className={cn("text-[10px] font-black uppercase tracking-widest mb-0.5", active ? "text-indigo-500" : "text-white")}>{label}</p>
        <p className="text-[9px] text-zinc-600 font-medium">{sub}</p>
      </div>
    </button>
  );
}

function CreativeHorizonView() {
  return (
    <div className="space-y-24 pb-24">
      {/* Header Section */}
      <div className="max-w-4xl space-y-8">
        <div className="space-y-4">
           <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[10px] font-black uppercase tracking-widest rounded">Step 03 • Plan Selection</span>
           </div>
           <h1 className="text-8xl font-black tracking-tight text-white leading-[0.9] flex flex-col">
              Define your
              <span className="text-blue-600 italic">creative horizon.</span>
           </h1>
        </div>
        <p className="text-xl text-zinc-500 font-medium max-w-2xl leading-relaxed">
          Select the architectural foundation for your AI journey. Transition from curious experimentation to professional-grade generation.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch pt-12">
         {/* Starter Plan */}
         <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-[40px] p-10 flex flex-col justify-between group hover:border-blue-500/20 transition-all shadow-xl">
            <div className="space-y-8">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Starter</h3>
                    <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Entry Tier</p>
                  </div>
                  <LucideWind className="w-6 h-6 text-zinc-700" />
               </div>
               <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black text-white">$0</span>
                  <span className="text-zinc-600 text-sm font-medium">/month</span>
               </div>
               <ul className="space-y-5">
                  <FeatureItem label="10 AI Generations / day" active />
                  <FeatureItem label="Basic Neural Styles" active />
                  <FeatureItem label="No Commercial License" />
               </ul>
            </div>
            <button className="w-full bg-[#161618] border border-[#232326] text-blue-400 py-4 rounded-xl text-xs font-black uppercase tracking-widest mt-12 hover:bg-white/5 transition-colors">Current Step</button>
         </div>

         {/* Pro Architect */}
         <div className="bg-[#0D0D0E] border-2 border-blue-600 rounded-[44px] p-12 flex flex-col justify-between relative shadow-[0_40px_100px_rgba(37,99,235,0.15)] ring-4 ring-blue-600/10">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">Most Selected</div>
            <div className="space-y-10">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-3xl font-black text-white mb-2">Pro Architect</h3>
                    <p className="text-[10px] text-blue-500 uppercase font-black tracking-widest">Professional Grade</p>
                  </div>
                  <LucideSparkles className="w-7 h-7 text-blue-500" />
               </div>
               <div className="flex items-baseline gap-2">
                  <span className="text-7xl font-black text-white tracking-tighter">$49</span>
                  <span className="text-zinc-500 text-lg font-medium">/month</span>
               </div>
               <ul className="space-y-6">
                  <FeatureItem label="Unlimited Font Generations" active highlight />
                  <FeatureItem label="Commercial License" active highlight />
                  <FeatureItem label="Priority Neural Queue" active highlight />
                  <FeatureItem label="8K Export Support" active highlight />
               </ul>
            </div>
            <button className="w-full bg-blue-600 text-white py-5 rounded-2xl text-xs font-black uppercase tracking-[0.2em] mt-16 shadow-[0_20px_40px_rgba(37,99,235,0.3)] hover:bg-blue-500 transition-all active:scale-95 leading-none">Select Architect Plan</button>
         </div>

         {/* Enterprise */}
         <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-[40px] p-10 flex flex-col justify-between group hover:border-zinc-700 transition-all shadow-xl">
            <div className="space-y-8">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Enterprise</h3>
                    <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Architect Studio</p>
                  </div>
                  <LucideBox className="w-6 h-6 text-zinc-700" />
               </div>
               <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black text-white">$199</span>
                  <span className="text-zinc-600 text-sm font-medium">/month</span>
               </div>
               <ul className="space-y-5">
                  <FeatureItem label="Dedicated GPU Node" active />
                  <FeatureItem label="Multi-user Workspace" active />
                  <FeatureItem label="Custom Neural Fine-tuning" active />
               </ul>
            </div>
            <button className="w-full bg-white text-black py-4 rounded-xl text-xs font-black uppercase tracking-widest mt-12 hover:bg-zinc-200 transition-colors">Contact Sales</button>
         </div>
      </div>

      {/* Checkout Preview */}
      <div className="max-w-4xl mx-auto bg-white rounded-[48px] p-16 shadow-2xl relative overflow-hidden flex flex-col md:flex-row gap-16">
         <div className="absolute inset-0 bg-gradient-to-br from-zinc-50/50 to-transparent pointer-events-none" />
         
         <div className="flex-1 space-y-12 relative z-10">
            <div className="space-y-4">
              <h2 className="text-4xl font-black text-black leading-none tracking-tight">Secure checkout</h2>
              <p className="text-zinc-500 text-sm leading-relaxed max-w-sm">Finalize your subscription to activate the <span className="text-blue-600 font-bold">Pro Architect</span> tools. Your billing cycle begins today.</p>
            </div>
            
            <div className="flex gap-4">
               <div className="w-12 h-8 bg-zinc-100 rounded-md border border-zinc-200" />
               <div className="w-12 h-8 bg-zinc-100 rounded-md border border-zinc-200" />
               <div className="w-12 h-8 bg-zinc-100 rounded-md border border-zinc-200" />
            </div>

            <div className="space-y-4 pt-8 border-t border-zinc-100">
               <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Pro Architect Plan</span>
                  <span className="font-bold text-black">$49.00</span>
               </div>
               <div className="flex justify-between text-sm">
                  <span className="text-zinc-500">Setup Fee</span>
                  <span className="text-blue-600 font-bold uppercase text-[10px] tracking-widest">Waived</span>
               </div>
               <div className="flex justify-between items-center pt-4">
                  <span className="text-lg font-black text-black uppercase tracking-tight">Total due today</span>
                  <span className="text-3xl font-black text-black">$49.00</span>
               </div>
            </div>
         </div>

         <div className="flex-1 space-y-8 relative z-10">
            <div className="space-y-2">
               <label className="text-[9px] uppercase font-black text-zinc-400 tracking-widest">Cardholder Name</label>
               <input type="text" placeholder="Johnathan Doe" className="w-full bg-blue-600/5 border border-blue-600/10 rounded-xl px-5 py-4 text-black text-sm outline-none focus:border-blue-600/20" />
            </div>
            <div className="space-y-2">
               <label className="text-[9px] uppercase font-black text-zinc-400 tracking-widest">Card Details</label>
               <div className="relative">
                  <LucideShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600" />
                  <input type="text" placeholder="0000 0000 0000 0000" className="w-full bg-blue-600/5 border border-blue-600/10 rounded-xl pl-12 pr-5 py-4 text-black text-sm outline-none focus:border-blue-600/20" />
               </div>
            </div>
            <button className="w-full bg-blue-700 text-white py-5 rounded-2xl text-sm font-black uppercase tracking-widest shadow-xl flex items-center justify-center gap-3">
               Confirm & Subscribe <LucideChevronRight className="w-4 h-4" />
            </button>
            <p className="text-[9px] text-zinc-400 text-center leading-relaxed italic">By subscribing, you agree to the Ethereal AI Terms of Service and Privacy Policy. Subscriptions recur monthly until cancelled.</p>
         </div>
      </div>

      {/* Advantages Section */}
      <div className="space-y-16">
         <div className="text-center space-y-4">
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-600">The Architect Advantage</span>
            <h2 className="text-6xl font-black text-white leading-[0.9] tracking-tighter">Infinite fonts. <br /> Zero compromises.</h2>
         </div>
         <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-4 space-y-8">
               <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-[32px] p-10 space-y-6">
                  <div className="w-12 h-12 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-600">
                     <LucideCode2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-white">Neural Fine-tuning</h4>
                    <p className="text-sm text-zinc-500 leading-relaxed">Adjust weights and biases in real-time to match your brand&apos;s unique stylistic DNA.</p>
                  </div>
               </div>
               <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-[32px] p-10 space-y-6">
                  <div className="w-12 h-12 bg-amber-600/10 rounded-2xl flex items-center justify-center text-amber-600">
                     <LucideShieldCheck className="w-6 h-6" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xl font-bold text-white">Full Ownership</h4>
                    <p className="text-sm text-zinc-500 leading-relaxed">Every vector generated on the Pro plan belongs 100% to you. Forever.</p>
                  </div>
               </div>
            </div>
            <div className="lg:col-span-8 aspect-video rounded-[64px] overflow-hidden border border-white/5 relative shadow-2xl">
               <Image src="https://picsum.photos/seed/crystal/1200/800" fill className="object-cover grayscale opacity-80" alt="Ethereal" referrerPolicy="no-referrer" />
               <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            </div>
         </div>
      </div>

      {/* Footer Branding */}
      <footer className="border-t border-[#1F1F22] pt-12 flex flex-col md:flex-row justify-between items-center gap-8">
         <div className="flex items-center gap-8">
            <span className="text-xl font-black text-white tracking-tighter uppercase whitespace-nowrap">Ethereal AI</span>
            <div className="flex gap-6 text-[10px] font-black uppercase tracking-widest text-zinc-500">
               <a href="#" className="hover:text-white">Support</a>
               <a href="#" className="hover:text-white">Privacy</a>
               <a href="#" className="hover:text-white">Security</a>
            </div>
         </div>
         <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">© 2024 Ethereal AI — Built for the next era of digital design</span>
      </footer>
    </div>
  );
}

function FeatureItem({ label, active = false, highlight = false }: { label: string, active?: boolean, highlight?: boolean }) {
  return (
    <li className="flex items-center gap-3">
       <div className={cn(
         "w-5 h-5 rounded-full flex items-center justify-center",
         active ? (highlight ? "bg-blue-600 text-white" : "bg-blue-600/20 text-blue-500") : "bg-zinc-800/10 text-zinc-800"
       )}>
          <LucideCheck className="w-3 h-3" />
       </div>
       <span className={cn(
         "text-[11px] font-bold tracking-tight",
         active ? "text-zinc-200" : "text-zinc-700 line-through"
       )}>{label}</span>
    </li>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-4 py-3 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95 group relative overflow-hidden",
        active ? "bg-blue-600 text-white shadow-[0_10px_20px_rgba(37,99,235,0.2)]" : "text-zinc-500 hover:text-zinc-200 hover:bg-[#161618]"
      )}
    >
      <div className={cn("transition-colors flex-shrink-0", active ? "text-white" : "text-zinc-500 group-hover:text-blue-500")}>
        {icon}
      </div>
      <span className="truncate">{label}</span>
      {active && (
        <motion.div 
          layoutId="nav-item-active" 
          className="absolute left-0 w-1 h-1/2 bg-white rounded-full ml-1"
        />
      )}
    </button>
  );
}

function StatCard({ label, value, icon, trend, status }: { label: string, value: string, icon: React.ReactNode, trend?: string, status?: string }) {
  return (
    <div className="bg-[#0D0D0E] border border-[#1F1F22] p-6 rounded-xl space-y-6 shadow-xl relative overflow-hidden group hover:border-blue-500/20 transition-all">
      <div className="absolute top-0 right-0 p-2 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity">
        {icon}
      </div>
      <div className="flex justify-between items-center relative z-10">
        <span className="text-[10px] text-zinc-500 uppercase font-black tracking-[0.2em]">{label}</span>
        <div className="w-8 h-8 bg-[#161618] rounded border border-[#232326] flex items-center justify-center group-hover:scale-110 transition-transform">
          {icon}
        </div>
      </div>
      <div className="flex items-baseline justify-between mt-2 relative z-10">
        <p className="text-3xl font-bold font-mono tracking-tighter text-white">{value}</p>
        {trend && <span className={cn("text-[10px] font-bold", trend.startsWith('+') ? "text-green-500" : "text-amber-500")}>{trend}</span>}
        {status && <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">{status}</span>}
      </div>
    </div>
  );
}

function LogItem({ time, action, type }: { time: string, action: string, type: 'info' | 'success' | 'warning' }) {
  return (
    <div className="flex gap-4 group cursor-pointer">
      <span className="text-[9px] font-mono text-zinc-700 min-w-[55px]">{time}</span>
      <div className="flex items-center gap-2.5">
        <div className={cn(
          "w-1 h-3 rounded-full flex-shrink-0",
          type === 'info' ? "bg-blue-500" : type === 'success' ? "bg-green-500" : "bg-amber-500"
        )}></div>
        <span className="text-[11px] text-zinc-400 group-hover:text-zinc-200 transition-colors tracking-tight line-clamp-1">{action}</span>
      </div>
    </div>
  );
}

function RangeItem({ label, value, color, width }: { label: string, value: string, color: string, width: string }) {
  return (
    <div className="space-y-2 group">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest group-hover:text-zinc-400 transition-all">{label}</span>
        <span className="text-[10px] font-mono bg-[#161618] px-2 py-0.5 rounded border border-[#232326] text-white whitespace-nowrap">{value}</span>
      </div>
      <div className="w-full bg-[#161618] h-1.5 rounded-full overflow-hidden border border-[#232326]">
        <div className={cn("h-full transition-all duration-500", color, width)}></div>
      </div>
    </div>
  );
}

function ExportMapItem({ label, ext, icon }: { label: string, ext: string, icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl hover:bg-[#161618] transition-all group cursor-pointer border border-transparent hover:border-blue-500/30">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-6 h-6 bg-zinc-900 rounded border border-zinc-800 flex items-center justify-center text-zinc-600 group-hover:text-blue-500 transition-colors flex-shrink-0">
          {icon}
        </div>
        <span className="text-[10px] font-bold text-zinc-400 group-hover:text-white transition-colors truncate uppercase tracking-tight">{label}</span>
      </div>
      <span className="text-[10px] font-mono text-zinc-600 tracking-tighter uppercase ml-2 flex-shrink-0">{ext}</span>
    </div>
  );
}

function VaultCard({ title, version, status, icon, description }: { title: string, version: string, status: string, icon: React.ReactNode, description: string }) {
  return (
    <div className="bg-[#0D0D0E] border border-[#1F1F22] p-8 rounded-2xl space-y-6 group hover:border-blue-500/50 hover:shadow-[0_20px_50px_rgba(37,99,235,0.05)] transition-all cursor-pointer relative overflow-hidden h-full">
      <div className="absolute top-0 right-0 p-4 opacity-[0.05] grayscale group-hover:grayscale-0 group-hover:scale-125 transition-all">
        {icon}
      </div>
      <div className="flex justify-between items-start relative z-10">
        <div className="w-14 h-14 bg-[#161618] rounded-2xl border border-[#232326] flex items-center justify-center group-hover:scale-110 transition-transform group-hover:shadow-[0_0_20px_rgba(0,0,0,0.5)]">
          {icon}
        </div>
        <span className="bg-blue-500/10 text-blue-500 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-blue-500/20">{status}</span>
      </div>
      <div className="relative z-10">
        <h4 className="text-xl font-bold tracking-tight text-white">{title}</h4>
        <p className="text-[10px] text-zinc-500 font-mono mt-1 uppercase tracking-widest">{version}_FINAL_WEIGHTS</p>
        <p className="text-xs text-zinc-400 mt-4 leading-relaxed line-clamp-3">{description}</p>
      </div>
      <div className="pt-4 flex gap-2 relative z-10">
        <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
        <div className="w-1.5 h-1.5 rounded-full bg-[#1F1F22]"></div>
        <div className="w-1.5 h-1.5 rounded-full bg-[#1F1F22]"></div>
      </div>
    </div>
  );
}

function DatasetRow({ name, date, acc, size }: { name: string, date: string, acc: number, size: string }) {
  return (
    <tr className="hover:bg-[#161618] transition-colors group cursor-pointer border-b border-[#1F1F22]/50 last:border-0 font-medium">
      <td className="px-8 py-5">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 group-hover:text-blue-500 transition-colors flex-shrink-0">
            <LucideTerminal className="w-4 h-4" />
          </div>
          <span className="text-sm tracking-tight text-zinc-300 group-hover:text-white transition-colors truncate max-w-[150px] sm:max-w-none">{name}</span>
        </div>
      </td>
      <td className="px-8 py-5 text-zinc-500 font-mono text-[11px] uppercase tracking-tighter">{date}</td>
      <td className="px-8 py-5">
        <div className="flex items-center gap-4">
          <div className="flex-1 max-w-[80px] bg-[#232326] h-1.5 rounded-full overflow-hidden ring-1 ring-white/5">
            <div 
              className={cn(
                "h-full transition-all duration-1000 ease-out shadow-[0_0_8px_currentColor]",
                acc > 95 ? "bg-blue-500 text-blue-500" : "bg-emerald-500 text-emerald-500"
              )} 
              style={{ width: `${acc}%` }}
            ></div>
          </div>
          <span className="font-mono text-[10px] font-bold text-zinc-400">{acc}%</span>
        </div>
      </td>
      <td className="px-8 py-5 text-zinc-500 font-mono text-[11px] uppercase tracking-tighter">{size}</td>
      <td className="px-8 py-5 text-right">
        <div className="flex justify-end gap-5">
          <button className="text-[10px] text-zinc-500 uppercase font-black tracking-widest hover:text-blue-500 transition-colors">Retrain</button>
          <button className="text-[10px] text-zinc-500 uppercase font-black tracking-widest hover:text-white transition-colors hidden sm:block">Export</button>
        </div>
      </td>
    </tr>
  );
}

function AdminView() {
  const licenses: ProjectLicense[] = [
    { id: 'LIC-9021', domain: 'digitalpictureframe.shop', status: 'active', plan: 'Enterprise Neural', expiry: 'Jan 2027' },
    { id: 'LIC-4412', domain: 'client.foundry.io', status: 'active', plan: 'Pro Builder', expiry: 'Oct 2026' },
  ];

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight mb-3 text-white">License & Plugins</h1>
          <p className="text-zinc-500 max-w-xl font-medium">Global management for WordPress plugin distribution, vendor licenses, and activation keys.</p>
        </div>
        <button className="bg-blue-600 text-white px-5 py-2.5 rounded-md text-xs font-black uppercase tracking-widest shadow-xl hover:bg-blue-500 transition-all">
          Generate New Key
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#1F1F22] bg-[#0F0F11] flex justify-between items-center">
            <h3 className="text-sm font-bold text-white uppercase tracking-tight">Active Licenses</h3>
            <span className="text-[10px] text-zinc-500 font-mono">Foundry-Auth-v4</span>
          </div>
          <div className="divide-y divide-[#1F1F22]">
            {licenses.map(lic => (
              <div key={lic.id} className="p-5 flex items-center justify-between hover:bg-[#161618] transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded border border-[#232326] flex items-center justify-center bg-zinc-900">
                    <LucideShieldCheck className="w-5 h-5 text-green-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{lic.domain}</h4>
                    <p className="text-[10px] text-zinc-500 font-mono tracking-tighter uppercase">{lic.plan}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-white">{lic.id}</p>
                  <p className="text-[10px] text-zinc-500 mt-1 uppercase">Expiry: {lic.expiry}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#0D0D0E] border border-[#1F1F22] rounded-xl p-6">
          <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-tight flex items-center gap-2">
            <LucidePlus className="w-4 h-4 text-blue-500" /> WordPress Plugin Installer
          </h3>
          <div className="space-y-4">
            <PluginItem name="Aether Core Builder" version="v1.4.2" status="Installed" />
            <PluginItem name="WooCommerce Neural Bridge" version="v2.0.1" status="Update Available" update />
            <PluginItem name="Headless Commerce Auth Node" version="v0.9.8" status="Inactive" />
            <div className="mt-8 pt-6 border-t border-[#1F1F22]">
               <div className="bg-[#161618] border border-blue-500/20 p-4 rounded-lg flex items-center gap-4">
                  <LucideGlobe className="w-6 h-6 text-blue-500" />
                  <div className="flex-1">
                    <p className="text-[10px] font-black text-white uppercase tracking-widest">Global Deploy Hub</p>
                    <p className="text-[9px] text-zinc-500 font-mono">Syncing with wp.digitalpictureframe.shop</p>
                  </div>
                  <button className="text-[10px] font-black text-blue-500 uppercase hover:text-blue-400">Sync</button>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PluginItem({ name, version, status, update = false }: { name: string, version: string, status: string, update?: boolean }) {
  return (
    <div className="flex items-center justify-between p-4 bg-[#161618] border border-[#232326] rounded-xl group hover:border-[#1F1F22] transition-all">
      <div className="flex items-center gap-3">
        <LucidePlus className={cn("w-4 h-4", update ? "text-amber-500" : "text-zinc-600")} />
        <div>
          <p className="text-[11px] font-bold text-white leading-none">{name}</p>
          <p className="text-[9px] text-zinc-500 mt-1 font-mono">{version}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
         <span className={cn(
           "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
           status === 'Installed' ? "bg-green-500/10 text-green-500" : "bg-zinc-800 text-zinc-500"
         )}>
           {status}
         </span>
         {update && <button className="text-[9px] font-black text-blue-500 uppercase underline decoration-2 underline-offset-4">Update Now</button>}
      </div>
    </div>
  );
}

function PartnerStudioView() {
  const [activePartnerTab, setActivePartnerTab] = useState('rewards');

  return (
    <div className="flex bg-[#F4F7FF] rounded-[32px] overflow-hidden min-h-[800px] border border-zinc-200 shadow-2xl">
      {/* Internal Sidebar */}
      <aside className="w-64 bg-white border-r border-zinc-100 p-8 flex flex-col">
        <div className="mb-12">
          <h2 className="text-xl font-bold text-zinc-900 leading-none">Partner Studio</h2>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">Technical Portal</p>
        </div>

        <nav className="space-y-1 flex-1">
          <PartnerNavItem icon={<LucideFileCode className="w-4 h-4" />} label="API Reference" />
          <PartnerNavItem icon={<LucideUserCheck className="w-4 h-4" />} label="Registration" />
          <PartnerNavItem 
            icon={<LucideTrophy className="w-4 h-4" />} 
            label="Rewards Hub" 
            active={activePartnerTab === 'rewards'} 
            onClick={() => setActivePartnerTab('rewards')} 
          />
          <PartnerNavItem icon={<LucideGlobe className="w-4 h-4" />} label="Google Cloud Perks" />
          <PartnerNavItem icon={<LucideSettings className="w-4 h-4" />} label="Settings" />
        </nav>

        <div className="pt-8 border-t border-zinc-100 space-y-4">
          <div className="space-y-4 px-2">
            <button className="flex items-center gap-3 text-zinc-500 hover:text-zinc-900 transition-colors text-xs font-medium">
              <LucideHelpCircle className="w-4 h-4" /> Support
            </button>
            <button className="flex items-center gap-3 text-zinc-500 hover:text-zinc-900 transition-colors text-xs font-medium">
              <LucideBookOpen className="w-4 h-4" /> Documentation
            </button>
          </div>
          <button className="w-full bg-[#E5EBFF] text-[#2563EB] py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#D9E3FF] transition-colors">
            Upgrade Tier
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-12 overflow-y-auto CustomScrollbarLight">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <RewardStat 
            label="REWARDS POINTS" 
            value="124,500" 
            trend="+12% from last month" 
            icon={<LucideStar className="w-10 h-10 text-[#FFD700]" strokeWidth={1} />}
          />
          <StatusCard 
            label="PARTNERSHIP STATUS" 
            tier="Silver" 
            subTier="Tier II" 
            progress={75} 
            nextTier="Approaching Gold Status" 
          />
          <BonusTracker 
            label="GOOGLE BONUS TRACKER" 
            value="$2,400.00" 
            projected="Projected Q4 Incentive" 
          />
        </div>

        {/* The Road to Gold Section */}
        <div className="bg-[#E5EBFF]/50 rounded-[40px] p-12 mb-8 border border-[#D9E3FF] flex items-center justify-between relative overflow-hidden group">
          <div className="space-y-8 relative z-10">
            <div className="space-y-4">
              <h3 className="text-4xl font-black text-zinc-900 leading-none">The Road to Gold</h3>
              <p className="text-zinc-500 max-w-sm font-medium leading-relaxed">
                Achieve Gold status to unlock zero-commission marketplace listings and direct access to Google Cloud&apos;s premier engineering support.
              </p>
            </div>
            <div className="flex gap-12">
              <StatMini label="PROJECTS" value="15/20" color="text-blue-600" />
              <StatMini label="REVENUE" value="$45k" color="text-blue-600" />
              <StatMini label="SLA" value="98%" color="text-blue-600" />
            </div>
          </div>
          <div className="w-48 h-48 relative">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="96" cy="96" r="80" stroke="white" strokeWidth="16" fill="transparent" />
              <circle cx="96" cy="96" r="80" stroke="#2563EB" strokeWidth="16" fill="transparent" strokeDasharray={502.4} strokeDashoffset={502.4 * (1 - 0.82)} strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-black text-zinc-900">82%</span>
              <span className="text-[8px] font-black uppercase text-zinc-400 tracking-widest mt-1">Complete</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex justify-between items-center">
              <h4 className="text-xl font-bold text-zinc-900">Claimable Perks</h4>
              <button className="text-[10px] font-black uppercase tracking-widest text-[#2563EB] hover:underline">View All Perks</button>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <PerkCard 
                title="$500 Google Cloud Credit" 
                desc="Applicable to any active instance" 
                icon={<LucideGlobe className="w-6 h-6 text-white" />} 
                active 
              />
              <PerkCard 
                title="Next-Gen AI Workshop" 
                desc="Unlock at Gold Tier" 
                icon={<LucideCpu className="w-6 h-6 text-zinc-300" />} 
              />
            </div>
          </div>
          <div className="lg:col-span-4">
             <div className="bg-white border border-zinc-100 rounded-[32px] p-8 shadow-sm">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h4 className="text-lg font-bold text-zinc-900">Referral Earnings</h4>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-widest mt-1">Marketplace Commissions</p>
                  </div>
                  <div className="bg-green-50 text-green-600 px-2 py-0.5 rounded text-[10px] font-bold">↑ 4.2%</div>
                </div>
                <div className="text-4xl font-black text-zinc-900 mb-8">$8,420</div>
                <div className="h-24 flex items-end gap-2 mb-8">
                  {[40, 60, 50, 80, 65, 100].map((h, i) => (
                    <div key={i} className={cn("flex-1 rounded-sm", i === 5 ? "bg-blue-600" : "bg-[#D9E3FF]")} style={{ height: `${h}%` }}></div>
                  ))}
                </div>
                <button className="w-full bg-[#E5EBFF] text-[#2563EB] py-4 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all">
                  Withdraw Funds
                </button>
             </div>
          </div>
        </div>
      </main>

      <style jsx global>{`
        .CustomScrollbarLight::-webkit-scrollbar {
          width: 4px;
        }
        .CustomScrollbarLight::-webkit-scrollbar-track {
          background: #f4f7ff;
        }
        .CustomScrollbarLight::-webkit-scrollbar-thumb {
          background: #d9e3ff;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}

function StatMini({ label, value, color }: { label: string, value: string, color: string }) {
  return (
    <div>
      <div className={cn("text-2xl font-black", color)}>{value}</div>
      <div className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">{label}</div>
    </div>
  );
}

function PartnerNavItem({ icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all",
        active ? "bg-[#F4F7FF] text-[#2563EB]" : "text-zinc-500 hover:bg-zinc-50"
      )}
    >
      <div className={cn("transition-colors", active ? "text-[#2563EB]" : "text-zinc-400 group-hover:text-zinc-600")}>
        {icon}
      </div>
      <span className="text-[11px] font-bold">{label}</span>
    </button>
  );
}

function RewardStat({ label, value, trend, icon }: { label: string, value: string, trend: string, icon: any }) {
  return (
    <div className="bg-white border border-zinc-100 p-8 rounded-[32px] relative overflow-hidden shadow-sm group hover:shadow-md transition-all">
      <div className="relative z-10 space-y-4">
        <div className="flex justify-between items-start">
          <p className="text-[10px] font-black text-[#2563EB] uppercase tracking-widest">{label}</p>
        </div>
        <div className="flex items-end gap-1">
          <span className="text-5xl font-black text-zinc-900">{value}</span>
        </div>
        <div className="flex items-center gap-2 text-green-600 text-[10px] font-bold">
           <LucideActivity className="w-3 h-3" /> {trend}
        </div>
      </div>
      <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-20 group-hover:opacity-40 transition-opacity">
        {icon}
      </div>
    </div>
  );
}

function StatusCard({ label, tier, subTier, progress, nextTier }: { label: string, tier: string, subTier: string, progress: number, nextTier: string }) {
  return (
    <div className="bg-white border border-zinc-100 p-8 rounded-[32px] shadow-sm flex flex-col justify-between">
      <div className="space-y-4">
        <p className="text-[10px] font-black text-[#2563EB] uppercase tracking-widest">{label}</p>
        <div className="flex items-baseline gap-3">
          <span className="text-4xl font-black text-zinc-900">{tier}</span>
          <span className="text-sm font-medium text-zinc-400">{subTier}</span>
        </div>
      </div>
      <div className="space-y-2 mt-auto">
        <div className="w-full bg-zinc-100 h-2 rounded-full overflow-hidden">
          <div className="bg-blue-600 h-full" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-zinc-400 font-medium italic">{nextTier}</span>
          <span className="text-[10px] font-black text-zinc-900">{progress}%</span>
        </div>
      </div>
    </div>
  );
}

function BonusTracker({ label, value, projected }: { label: string, value: string, projected: string }) {
  return (
    <div className="bg-[#2563EB] p-8 rounded-[32px] text-white shadow-[0_20px_50px_rgba(37,99,235,0.25)] relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-8 opacity-10 blur-sm group-hover:scale-110 transition-transform">
        <LucideShieldCheck className="w-32 h-32" />
      </div>
      <div className="relative z-10 flex flex-col h-full justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest opacity-60">{label}</p>
          <div className="text-5xl font-black mt-4 leading-none">{value}</div>
          <p className="text-[10px] mt-4 font-medium opacity-80">{projected}</p>
        </div>
        <div className="flex -space-x-3 mt-auto">
          {[1, 2, 3].map(i => (
            <div key={i} className="w-8 h-8 rounded-full border-2 border-[#2563EB] bg-[#4285F4] flex items-center justify-center overflow-hidden relative">
               <Image src={`https://i.pravatar.cc/100?u=${i + 10}`} fill className="object-cover" alt="User" referrerPolicy="no-referrer" />
            </div>
          ))}
          <div className="w-8 h-8 rounded-full border-2 border-[#2563EB] bg-[#5B8FF9] flex items-center justify-center text-[10px] font-bold">
            +8
          </div>
        </div>
      </div>
    </div>
  );
}

function PerkCard({ title, desc, icon, active = false }: { title: string, desc: string, icon: any, active?: boolean }) {
  return (
    <div className={cn(
      "p-6 rounded-[24px] border transition-all flex items-start gap-6",
      active ? "bg-white border-[#D9E3FF] shadow-sm" : "bg-zinc-50/50 border-zinc-100 opacity-60"
    )}>
      <div className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center",
        active ? "bg-blue-600 shadow-[0_10px_20px_rgba(37,99,235,0.2)]" : "bg-zinc-200"
      )}>
        {icon}
      </div>
      <div>
         <div className={cn(
           "text-[8px] font-black uppercase tracking-widest mb-1",
           active ? "text-green-500" : "text-zinc-400"
         )}>
           {active ? "READY" : "LOCKED"}
         </div>
         <h5 className="text-sm font-bold text-zinc-900 mb-1">{title}</h5>
         <p className="text-[10px] text-zinc-400 font-medium leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function LucideStar(props: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function SitemapView() {
  return (
    <div className="bg-[#F8F9FD] rounded-[48px] p-16 shadow-2xl border border-zinc-200">
      <div className="mb-16 space-y-4">
         <span className="text-[#2563EB] text-[10px] font-black uppercase tracking-[0.4em]">System Architecture</span>
         <h1 className="text-7xl font-black text-zinc-900 leading-none tracking-tighter">The Ethereal <br /> Project Sitemap</h1>
         <p className="text-zinc-400 max-w-2xl font-medium text-lg leading-relaxed mt-6">
            A technical visualization of the platform&apos;s multi-pillared ecosystem, spanning creative tools, commerce cycles, and developer infrastructure.
         </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 relative">
        {/* Connectors (Simulated with absolute lines/divs if needed, but keeping it clean for now) */}
        <SitemapColumn 
          icon={<LucidePalette className="w-5 h-5 text-white" />} 
          title="Creative Studio" 
          color="bg-[#2563EB]"
          items={[
            { label: 'AI Assistant Lab', desc: 'Neural prompt crafting', active: true },
            { label: 'Font Generator', desc: 'Variable font systems' },
            { label: 'Ad Suite', desc: 'Automated creative distribution' },
            { label: 'Sandbox', desc: 'Zero-stakes drafting area' }
          ]} 
        />
        <SitemapColumn 
          icon={<LucideShoppingCart className="w-5 h-5 text-white" />} 
          title="Commerce" 
          color="bg-[#4F46E5]"
          items={[
            { label: 'Nordic Templates', desc: 'Minimalist design systems' },
            { label: 'Merchant Dashboard', desc: 'Revenue analytics & inventory' },
            { label: 'Commission Manager', desc: 'Creator & affiliate payouts' },
            { label: 'Export Queue', desc: 'Automated packaging' }
          ]} 
        />
        <SitemapColumn 
          icon={<LucideTerminal className="w-5 h-5 text-white" />} 
          title="Developer" 
          color="bg-[#1F1F22]"
          items={[
            { label: 'API Reference', desc: 'REST & GraphQL endpoints' },
            { label: 'SDKs', desc: 'Native libraries for React, Rust' },
            { label: 'Service Connections', desc: 'Webhooks & integrations' },
            { label: 'Security Protocols', desc: 'MFA & OAuth2 implementation' }
          ]} 
        />
        <SitemapColumn 
          icon={<LucideBriefcase className="w-5 h-5 text-white" />} 
          title="Enterprise" 
          color="bg-[#991B1B]"
          items={[
            { label: 'White-label', desc: 'Custom domain & branding' },
            { label: 'Billing', desc: 'Usage tiers & tax profiles' },
            { label: 'Team Management', desc: 'RBAC & collaboration' },
            { label: 'Compliance', desc: 'GDPR, HIPAA & SOC2' }
          ]} 
        />

        {/* Live Overlay Badge */}
        <div className="absolute top-40 right-[-20px] bg-white border border-zinc-100 rounded-full px-4 py-2 shadow-xl flex items-center gap-3 z-20">
           <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
           <span className="text-[10px] font-black text-zinc-900 uppercase tracking-widest">Live Architecture Sync</span>
        </div>
      </div>

      <div className="mt-24 pt-12 border-t border-zinc-200 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex gap-8">
          <LegendItem color="bg-blue-600" label="Creative Core" />
          <LegendItem color="bg-[#4F46E5]" label="Fiscal Engine" />
          <LegendItem color="bg-zinc-900" label="Control Plane" />
        </div>
        <div className="flex gap-4">
           <button className="px-8 py-4 rounded-xl bg-[#E5EBFF] text-[#2563EB] text-[10px] font-black uppercase tracking-widest hover:bg-[#D9E3FF]">Export Schema</button>
           <button className="px-8 py-4 rounded-xl bg-[#2563EB] text-white text-[10px] font-black uppercase tracking-widest shadow-xl hover:shadow-2xl">Generate Stubs</button>
        </div>
      </div>
    </div>
  );
}

function SitemapColumn({ icon, title, color, items }: { icon: any, title: string, color: string, items: any[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shadow-lg", color)}>
           {icon}
        </div>
        <h3 className="text-xl font-bold text-zinc-900">{title}</h3>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="bg-white border border-zinc-100 p-6 rounded-2xl shadow-sm group hover:border-[#2563EB]/20 transition-all cursor-pointer relative overflow-hidden">
            <div className="space-y-1 relative z-10">
              <h4 className="text-sm font-bold text-zinc-900 flex items-center justify-between">
                {item.label}
                {item.active && <span className="text-[8px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-black uppercase">Active</span>}
              </h4>
              <p className="text-[10px] text-zinc-400 font-medium leading-tight">{item.desc}</p>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-50/0 to-blue-50 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        ))}
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string, label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn("w-2 h-2 rounded-full", color)} />
      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{label}</span>
    </div>
  );
}

function SeoSuiteView() {
  const [activeSeoTab, setActiveSeoTab] = useState('visual');

  return (
    <div className="flex bg-[#F4F7FF] rounded-[32px] overflow-hidden min-h-[800px] border border-zinc-200 shadow-2xl text-zinc-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-zinc-100 p-8 flex flex-col">
        <div className="mb-12">
          <h2 className="text-xl font-bold text-zinc-900 leading-none">SEO Suite</h2>
          <p className="text-[10px] text-zinc-400 font-medium mt-1">AI Enterprise</p>
        </div>
        <nav className="space-y-1 flex-1">
          <PartnerNavItem icon={<LucideSparkles className="w-4 h-4" />} label="Generator" />
          <PartnerNavItem 
            icon={<LucideTarget className="w-4 h-4" />} 
            label="Visual SEO" 
            active={activeSeoTab === 'visual'} 
            onClick={() => setActiveSeoTab('visual')} 
          />
          <PartnerNavItem 
            icon={<LucideGlobe2 className="w-4 h-4" />} 
            label="Backlinks" 
            active={activeSeoTab === 'backlinks'} 
            onClick={() => setActiveSeoTab('backlinks')} 
          />
          <PartnerNavItem icon={<LucideSettings className="w-4 h-4" />} label="Settings" />
        </nav>
        <div className="mt-auto p-6 bg-[#E5EBFF]/30 rounded-2xl border border-[#D9E3FF]">
           <div className="flex justify-between items-center mb-1">
             <span className="text-[9px] font-black uppercase text-zinc-500">Storage Plan</span>
             <span className="text-[9px] font-black text-blue-600">92%</span>
           </div>
           <div className="w-full bg-[#D9E3FF] h-1.5 rounded-full mb-3">
              <div className="bg-blue-600 w-[92%] h-full rounded-full" />
           </div>
           <button className="text-[9px] font-black text-blue-600 uppercase tracking-widest hover:underline">Upgrade Pro</button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 p-12 overflow-y-auto CustomScrollbarLight">
        <AnimatePresence mode="wait">
          {activeSeoTab === 'visual' ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-12">
               <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <p className="text-[#2563EB] text-[10px] font-black uppercase tracking-[0.3em]">Architecture & Legibility Audit</p>
                    <h1 className="text-6xl font-black tracking-tighter leading-none">Visual SEO & <br /> Accessibility <span className="text-zinc-300 italic font-medium tracking-tighter">Analyzer</span></h1>
                  </div>
                  <div className="bg-white p-6 rounded-[32px] border border-zinc-100 shadow-xl flex items-center gap-6">
                     <div className="w-20 h-20 relative">
                        <svg className="w-full h-full transform -rotate-90">
                           <circle cx="40" cy="40" r="32" stroke="#F4F7FF" strokeWidth="6" fill="transparent" />
                           <circle cx="40" cy="40" r="32" stroke="#2563EB" strokeWidth="6" fill="transparent" strokeDasharray={201} strokeDashoffset={201 * (1 - 0.85)} />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center font-black text-xl">85</div>
                     </div>
                     <div>
                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">SEO Health Score</p>
                        <p className="text-xs text-zinc-400 font-medium max-w-[140px]">3 critical errors in contrast found.</p>
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8 bg-white border border-zinc-100 rounded-[40px] p-10 shadow-sm relative overflow-hidden">
                     <div className="flex justify-between items-center mb-8">
                        <h4 className="text-xl font-bold">Typography & Font Map</h4>
                        <div className="bg-blue-50 text-blue-600 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">Scanning Active</div>
                     </div>
                     <div className="grid grid-cols-2 gap-8">
                        <FontNode label="H1 - H3" family="Manrope Bold" size="32px - 64px" tracking="-0.05em" status="Optimal" active />
                        <FontNode label="BODY - FOOTER" family="Inter Regular" size="11px (TOO SMALL)" line="1.2" status="Low Legibility" warning />
                     </div>
                  </div>
                  <div className="lg:col-span-4 bg-white border border-zinc-100 rounded-[40px] p-10 shadow-sm">
                     <h4 className="text-xl font-bold mb-8">Color Contrast <br /> Gradient Matrix</h4>
                     <div className="space-y-4">
                        <ContrastItem bg="bg-zinc-900" text="bg-white" ratio="14.2:1" status="AAA PASS" />
                        <ContrastItem bg="bg-blue-700" text="bg-white" ratio="4.8:1" status="AA PASS" active />
                        <ContrastItem bg="bg-zinc-400" text="bg-zinc-100" ratio="2.1:1" status="FAIL" error />
                     </div>
                     <p className="text-[10px] text-zinc-400 mt-8 italic leading-relaxed">
                        &quot;Dynamic contrast is currently fluctuating due to backdrop-blur layers detected in header components.&quot;
                     </p>
                  </div>
               </div>

               <div className="bg-white border border-zinc-100 rounded-[40px] p-10 shadow-sm">
                  <div className="flex items-center gap-4 mb-8">
                     <LucideImage className="w-8 h-8 text-blue-600" />
                     <h4 className="text-2xl font-black">Image & Media Integrity</h4>
                  </div>
                  <div className="grid grid-cols-3 gap-8">
                     <MediaCard img="https://picsum.photos/seed/seo1/400/300" label="hero_v1.webp" status="OPTIMIZED" alt="Minimalist futuristic workspace..." size="84kb" res="1200x800" />
                     <MediaCard img="https://picsum.photos/seed/seo2/400/300" label="product_item.png" status="MISSING" alt="Critical: Scan failed" size="2.4mb" res="Too Large" error />
                     <MediaCard img="https://picsum.photos/seed/seo3/400/300" label="bg_network.jpg" status="OPTIMIZED" alt="Network data stream..." size="156kb" res="1920x1080" />
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-12">
                  <div className="space-y-6">
                     <h4 className="text-2xl font-black">Actionable Improvements</h4>
                     <div className="space-y-4">
                        <ImprovementCard icon={<LucideType className="w-5 h-5 text-blue-600" />} title="Scale up Body Text to 16px" desc="Current 11px font size falls below WCAG 2.1 mobile readability standards." action="Apply Fix" />
                        <ImprovementCard icon={<LucidePipette className="w-5 h-5 text-zinc-400" />} title="Recalibrate Secondary Button Contrast" desc="The slate text on blue-50 background only achieves 2.8:1 contrast." action="Apply Fix" />
                     </div>
                  </div>
                  <div className="bg-[#0038FF] rounded-[48px] p-12 text-white shadow-2xl relative overflow-hidden group">
                     <div className="absolute top-0 right-0 p-12 opacity-10">
                        <LucideActivity className="w-48 h-48" />
                     </div>
                     <div className="relative z-10 space-y-8">
                        <div className="flex items-center gap-3">
                           <LucideSparkles className="w-6 h-6 animate-spin-slow" />
                           <span className="text-[10px] font-black uppercase tracking-widest opacity-60">AI Audit Insight</span>
                        </div>
                        <h3 className="text-4xl font-black leading-none">Your color palette suggests a &apos;Professional/Trust&apos; brand archetype.</h3>
                        <p className="text-sm opacity-80 leading-relaxed font-medium">Increasing the saturation of your primary blue by 4% would theoretically increase conversion by 1.2% based on current industry trends.</p>
                        <button className="bg-white text-blue-600 px-10 py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl">
                          Execute AI Optimization
                        </button>
                     </div>
                  </div>
               </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-12">
               <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <p className="text-[#2563EB] text-[10px] font-black uppercase tracking-[0.3em]">Authority Engine</p>
                    <h1 className="text-6xl font-black tracking-tighter leading-none">Backlink Strategy</h1>
                    <p className="text-zinc-400 max-w-xl font-medium mt-4">Elevate your domain&apos;s organic footprint with AI-driven link orchestration and health monitoring.</p>
                  </div>
                  <div className="flex gap-4">
                     <MetricBox label="DOMAIN RATING" value="DR 74" />
                     <MetricBox label="BACKLINK HEALTH" value="98.2%" />
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                 <div className="lg:col-span-8 bg-white border border-zinc-100 rounded-[40px] p-10 shadow-sm">
                    <div className="flex justify-between items-center mb-10">
                       <h4 className="text-2xl font-black flex items-center gap-3">
                         <LucideHistory className="w-6 h-6 text-blue-600" /> Backlink Health Tracker
                       </h4>
                       <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded text-[9px] font-black tracking-widest">LIVE MONITOR</span>
                    </div>
                    <div className="grid grid-cols-3 gap-6 mb-12">
                       <StatPill label="Active Links" value="12,842" trend="+14% vs last month" color="text-blue-600" />
                       <StatPill label="Broken Links" value="42" trend="-3 recovered today" color="text-red-500" />
                       <StatPill label="Toxic Score" value="2/100" trend="Optimized" color="text-emerald-500" />
                    </div>
                    <div className="h-48 flex items-end gap-3 px-4">
                       {[30, 45, 60, 40, 80, 55, 90, 70, 100].map((h, i) => (
                         <div key={i} className="flex-1 bg-[#D9E3FF] rounded-t-xl hover:bg-blue-600 transition-colors cursor-pointer group relative" style={{ height: `${h}%` }}>
                           <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-[8px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                             {12000 + i * 100}
                           </div>
                         </div>
                       ))}
                    </div>
                 </div>
                 <div className="lg:col-span-4 bg-white border border-zinc-100 rounded-[40px] p-10 shadow-sm space-y-10">
                    <h4 className="text-2xl font-black">Anchor <br /> Suggestions</h4>
                    <p className="text-xs text-zinc-400 font-medium">AI-suggested internal linking opportunities based on high-intent keywords.</p>
                    <div className="space-y-4">
                       <AnchorCard kw="SaaS Scalability" count={12} type="Target Keyword" />
                       <AnchorCard kw="Domain Authority Strategy" count={1} type="Top Opportunity" highlight />
                       <AnchorCard kw="Content Automation" count={8} type="Keyword" />
                    </div>
                    <button className="w-full flex items-center justify-center gap-3 text-blue-600 text-[10px] font-black uppercase tracking-widest hover:underline pt-4">
                       Run Fresh Analysis <LucideChevronRight className="w-4 h-4" />
                    </button>
                 </div>
               </div>

               <div className="space-y-8">
                  <div className="flex justify-between items-center">
                    <h4 className="text-3xl font-black">Link Opportunities</h4>
                    <div className="flex bg-zinc-100 p-1 rounded-xl">
                       <button className="px-5 py-2 rounded-lg bg-white shadow-sm text-[10px] font-black uppercase tracking-widest text-zinc-900">Relevant</button>
                       <button className="px-5 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">High Authority</button>
                       <button className="px-5 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">Competitor Gaps</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <LinkOppCard site="TechCrunch.com" dr={89} value="$4.2k" />
                    <LinkOppCard site="Smashing Magazine" dr={72} value="$1.8k" />
                    <LinkOppCard site="Search Engine Land" dr={65} value="$2.5k" />
                  </div>
               </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function MetricBox({ label, value }: { label: string, value: string }) {
  return (
    <div className="bg-white border border-zinc-100 rounded-2xl p-6 shadow-sm min-w-[140px] text-center">
       <div className="text-[8px] font-black text-zinc-400 uppercase tracking-widest mb-1">{label}</div>
       <div className="text-2xl font-black text-blue-600">{value}</div>
    </div>
  );
}

function StatPill({ label, value, trend, color }: { label: string, value: string, trend: string, color: string }) {
  return (
    <div className="bg-[#F8F9FD] border border-zinc-100 rounded-2xl p-6">
       <div className="flex items-center gap-2 mb-3">
          <div className={cn("w-2 h-2 rounded-full", color.replace('text', 'bg'))} />
          <span className="text-xs font-bold text-zinc-900">{label}</span>
       </div>
       <div className="text-3xl font-black text-zinc-900 leading-tight">{value}</div>
       <p className="text-[9px] text-zinc-400 mt-1 font-medium">{trend}</p>
    </div>
  );
}

function AnchorCard({ kw, count, type, highlight = false }: { kw: string, count: number, type: string, highlight?: boolean }) {
  return (
    <div className={cn(
      "p-5 rounded-2xl border transition-all",
      highlight ? "bg-[#F4F7FF] border-[#D9E3FF] shadow-sm ring-1 ring-[#2563EB]/10" : "bg-white border-zinc-100"
    )}>
       <div className="text-[8px] font-black uppercase text-blue-600 tracking-widest mb-2">{type}</div>
       <h5 className="text-sm font-bold text-zinc-900">&quot;{kw}&quot;</h5>
       <div className="flex items-center gap-2 mt-2 opacity-60">
          <LucideFileText className="w-3 h-3" />
          <span className="text-[9px] font-medium">{count === 1 ? `Link from: /blog/seo-basics-2024` : `Found in ${count} unpublished drafts`}</span>
       </div>
    </div>
  );
}

function LinkOppCard({ site, dr, value }: { site: string, dr: number, value: string }) {
  return (
    <div className="bg-white border border-zinc-100 rounded-3xl p-8 relative overflow-hidden group hover:shadow-xl transition-all">
       <div className="flex justify-between items-start mb-10">
          <div className="w-10 h-10 bg-[#F4F7FF] rounded-xl flex items-center justify-center text-[#2563EB]">
             <LucideGlobe className="w-5 h-5" />
          </div>
          <div className="bg-blue-50 text-[#2563EB] px-2 py-0.5 rounded text-[10px] font-black">DR {dr}</div>
       </div>
       <h5 className="text-xl font-bold text-zinc-900 mb-2">{site}</h5>
       <p className="text-[10px] text-zinc-400 leading-relaxed mb-8">Topic match found in latest article &quot;AI & Infrastructure Trends&quot;. High traffic potential.</p>
       <div className="flex justify-between items-center">
          <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest">Est. Value: <span className="text-zinc-900 font-black">{value}</span></span>
          <button className="text-[10px] font-black text-blue-600 flex items-center gap-2 uppercase tracking-widest hover:underline">Acquire <LucideCopy className="w-3 h-3" /></button>
       </div>
    </div>
  );
}

function FontNode({ label, family, size, tracking, status, active = false, warning = false, line }: { label: string, family: string, size: string, tracking?: string, status: string, active?: boolean, warning?: boolean, line?: string }) {
  return (
    <div className={cn(
      "p-6 rounded-3xl border transition-all relative overflow-hidden",
      active ? "bg-[#F4F7FF] border-[#D9E3FF]" : "bg-white border-zinc-100"
    )}>
       <div className="flex justify-between items-start mb-8">
          <span className="bg-white px-3 py-1 rounded-full border border-zinc-100 text-[8px] font-black text-blue-600 uppercase tracking-widest shadow-sm">{label}</span>
          {active && <LucideCheck className="w-4 h-4 text-blue-500" />}
          {warning && <LucideShieldAlert className="w-4 h-4 text-red-500" />}
       </div>
       <h5 className="text-2xl font-black mb-4">{family}</h5>
       <div className="flex gap-2 mb-4">
          <span className="px-2 py-1 bg-white/40 border border-zinc-100 rounded text-[8px] font-mono whitespace-nowrap">{size}</span>
          {tracking && <span className="px-2 py-1 bg-white/40 border border-zinc-100 rounded text-[8px] font-mono whitespace-nowrap">TRACKING: {tracking}</span>}
          {line && <span className="px-2 py-1 bg-white/40 border border-zinc-100 rounded text-[8px] font-mono whitespace-nowrap">LINE: {line}</span>}
       </div>
       <div className={cn(
         "text-[8px] font-black uppercase tracking-widest opacity-60",
         warning ? "text-red-500" : "text-blue-600"
       )}>{status}</div>
    </div>
  );
}

function ContrastItem({ bg, text, ratio, status, active = false, error = false }: { bg: string, text: string, ratio: string, status: string, active?: boolean, error?: boolean }) {
  return (
    <div className={cn(
      "group relative p-3 rounded-2xl border transition-all flex items-center justify-between",
      active ? "bg-[#F4F7FF] border-[#D9E3FF]" : "bg-white border-zinc-100"
    )}>
       <div className="flex items-center gap-4">
          <div className="w-12 h-10 rounded-lg overflow-hidden flex shadow-sm">
             <div className={cn("flex-1", bg)} />
             <div className={cn("flex-1", text)} />
          </div>
          <span className="text-[11px] font-black tracking-tighter">{ratio}</span>
       </div>
       <span className={cn(
         "text-[8px] font-black uppercase tracking-widest px-3 py-1 rounded-full",
         error ? "bg-red-50 text-red-500 border border-red-100" : "bg-blue-50 text-blue-600 border border-blue-100"
       )}>{status}</span>
    </div>
  );
}

function MediaCard({ img, label, status, alt, size, res, error = false }: { img: string, label: string, status: string, alt: string, size: string, res: string, error?: boolean }) {
  return (
    <div className="space-y-4 group">
       <div className="aspect-[4/3] rounded-[32px] overflow-hidden relative border border-zinc-100 shadow-sm">
          <Image src={img} fill className="object-cover group-hover:scale-105 transition-transform" alt={label} referrerPolicy="no-referrer" />
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg text-[8px] font-mono text-white/80 uppercase tracking-widest leading-none flex items-center gap-2">
             {label}
          </div>
          <div className={cn(
            "absolute bottom-4 right-4 text-[8px] font-black uppercase px-2 py-1 rounded tracking-widest",
            error ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-600"
          )}>{status}</div>
       </div>
       <div className="space-y-2 px-1">
          <div className="flex justify-between items-center text-[10px] font-bold">
             <span className="text-zinc-400">Alt Text</span>
             <span className={cn(error ? "text-red-500" : "text-blue-600")}>{status === 'OPTIMIZED' ? 'OPTIMIZED' : 'MISSING'}</span>
          </div>
          <p className={cn(
            "text-[11px] leading-relaxed font-medium line-clamp-2",
            error ? "text-red-600 bg-red-50/50 p-2 rounded-xl border border-red-100" : "text-zinc-500 italic"
          )}>&quot;{alt}&quot;</p>
          <div className="flex gap-4 pt-1">
             <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
               <LucideHistory className="w-3 h-3" /> {size}
             </div>
             <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
               <LucideLayout className="w-3 h-3" /> {res}
             </div>
          </div>
       </div>
    </div>
  );
}

function ActiveNodesView() {
  const repos = [
    { name: 'aether-core-engine', desc: 'Main kernel for autonomous deployment...', branch: 'production/v2.4.0', status: 'SYNCED', type: 'core' },
    { name: 'ui-ux-design-system', desc: 'Ethereal components for AetherOS client...', branch: 'feature/glass-refactor', status: 'HEADLESS', type: 'design' },
    { name: 'lambda-api-gateway', desc: 'Serverless functions for global routing.', branch: 'hotfix/auth-leak', status: 'SYNCING', type: 'api' }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="flex justify-between items-end">
        <div>
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4">Repository Management</p>
          <h1 className="text-6xl font-black text-white tracking-tighter">Active Nodes</h1>
        </div>
        <div className="flex gap-4">
          <div className="bg-[#161618] border border-[#232326] px-6 py-4 rounded-2xl">
            <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">Sync State</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm font-bold text-white">99.8% Nominal</span>
            </div>
          </div>
          <div className="bg-[#161618] border border-[#232326] px-6 py-4 rounded-2xl">
            <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">Connected Lab</p>
            <span className="text-sm font-bold text-white">3 Instances</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-blue-600 rounded-[40px] p-12 text-white relative overflow-hidden group">
          <div className="relative z-10 space-y-8">
            <h2 className="text-4xl font-black tracking-tight">Connect New Project</h2>
            <p className="text-blue-100 max-w-md font-medium leading-relaxed">
              Link your GitHub or GitLab repositories directly to the Aether Lab for autonomous agent orchestration and headless deployment.
            </p>
            <div className="flex gap-4">
              <button className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-3xl flex-1 text-left hover:bg-white/20 transition-all group/btn">
                <LucideGithub className="w-8 h-8 mb-4 opacity-60 group-hover/btn:opacity-100 transition-opacity" />
                <p className="font-bold text-lg leading-tight mb-1">GitHub Integration</p>
                <p className="text-[10px] text-blue-200">Authorize via OAuth 2.0</p>
              </button>
              <button className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-3xl flex-1 text-left hover:bg-white/20 transition-all group/btn">
                <LucideNetwork className="w-8 h-8 mb-4 opacity-60 group-hover/btn:opacity-100 transition-opacity" />
                <p className="font-bold text-lg leading-tight mb-1">GitLab Instance</p>
                <p className="text-[10px] text-blue-200">Self-hosted or Cloud</p>
              </button>
            </div>
          </div>
          <div className="absolute -right-20 -bottom-20 opacity-10 group-hover:scale-110 transition-transform duration-700">
             <LucideGitBranch className="w-96 h-96" />
          </div>
        </div>

        <div className="bg-white rounded-[40px] p-10 flex flex-col justify-between border border-zinc-100 shadow-xl">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-zinc-900">AI Assistant Lab</h3>
              <LucideRocket className="w-5 h-5 text-blue-600" />
            </div>
            <div className="space-y-3">
              <div className="bg-zinc-50 border border-zinc-100 p-4 rounded-2xl flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
                  <LucideCpu className="w-5 h-5" />
                </div>
                <div>
                   <p className="text-[11px] font-bold text-zinc-900">Neural-Proxy-v4</p>
                   <p className="text-[9px] text-zinc-400">Processing repository metadata</p>
                </div>
              </div>
              <div className="bg-zinc-50 border border-zinc-100 p-4 rounded-2xl flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <LucideLayers className="w-5 h-5" />
                </div>
                <div>
                   <p className="text-[11px] font-bold text-zinc-900">Auto-Architect</p>
                   <p className="text-[9px] text-zinc-400">Ready for branch instructions</p>
                </div>
              </div>
            </div>
          </div>
          <button className="w-full text-center py-4 text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] hover:bg-blue-50 rounded-2xl transition-all">
            Open Dashboard
          </button>
        </div>
      </div>

      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h3 className="text-2xl font-bold text-white tracking-tight">Active Repositories</h3>
          <div className="relative">
            <LucideSearch className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input type="text" placeholder="Filter repositories..." className="bg-[#161618] border border-[#232326] rounded-xl py-3 pl-12 pr-6 text-xs w-64 focus:outline-none focus:border-blue-500/50" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {repos.map(repo => (
            <RepoCard key={repo.name} repo={repo} />
          ))}
        </div>
      </div>

      <div className="bg-zinc-900/50 rounded-[48px] p-16 flex items-center justify-between gap-12 border border-zinc-800/50">
        <div className="flex-1 space-y-6">
          <h3 className="text-5xl font-black text-white leading-none">Build Beyond Conventional Constraints.</h3>
          <p className="text-zinc-400 text-lg leading-relaxed max-w-xl">
             Our headless deployment architecture disconnects the frontend complexity from the logic of your code. Manage branches with a level of abstraction that feels natural to the modern developer workflow.
          </p>
          <div className="flex gap-12 pt-8">
            <StatSmall label="SYNC LATENCY" value="14ms" />
            <StatSmall label="TYPE SAFETY" value="100%" />
            <StatSmall label="SCALABILITY" value="∞" />
          </div>
        </div>
        <div className="w-1/3 aspect-square bg-[#050505] rounded-[32px] border border-zinc-800 overflow-hidden relative shadow-2xl">
           <div className="absolute inset-0 opacity-40 mix-blend-screen">
              <div className="p-8 font-mono text-[10px] text-emerald-500 leading-tight space-y-1">
                 <div>$ git push origin production</div>
                 <div>Enumerating objects: 54, done.</div>
                 <div>Counting objects: 100% (54/54), done.</div>
                 <div>Delta compression using up to 12 threads</div>
                 <div className="text-blue-500">Compressing objects: 100% (32/32), done.</div>
                 <div>Writing objects: 100% (54/54), 4.31 KiB | 2.15 MiB/s, done.</div>
                 <div className="text-emerald-400 font-bold">✓ Deployment sequence initiated</div>
                 <div className="text-zinc-600 mt-4">{"// Initializing Aether Nodes..."}</div>
                 <div className="text-zinc-600">{"// Mapping neural vectors..."}</div>
              </div>
           </div>
           <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent" />
        </div>
      </div>
    </div>
  );
}

function RepoCard({ repo }: { repo: any }) {
  return (
    <div className="bg-[#161618] border border-[#232326] p-8 rounded-[32px] group hover:border-blue-500/30 transition-all relative overflow-hidden">
      <div className="flex justify-between items-start mb-10">
        <div className="w-12 h-12 bg-zinc-900 rounded-2xl flex items-center justify-center text-white border border-[#232326]">
          {repo.type === 'core' && <LucideBox className="w-6 h-6" />}
          {repo.type === 'design' && <LucideLayout className="w-6 h-6" />}
          {repo.type === 'api' && <LucideZap className="w-6 h-6" />}
        </div>
        <span className={cn(
          "text-[9px] font-black px-2.5 py-1 rounded tracking-widest",
          repo.status === 'SYNCED' ? "bg-green-500/10 text-green-500" : 
          repo.status === 'SYNCING' ? "bg-amber-500/10 text-amber-500" : "bg-blue-500/10 text-blue-500"
        )}>
          {repo.status}
        </span>
      </div>
      <h4 className="text-xl font-bold text-white mb-2">{repo.name}</h4>
      <p className="text-[11px] text-zinc-500 mb-8 font-medium leading-relaxed">{repo.desc}</p>
      <div className="space-y-4">
        <div className="flex justify-between items-center text-[10px] font-bold">
           <span className="text-zinc-500">Active Branch</span>
           <span className="text-blue-400 font-mono">{repo.branch}</span>
        </div>
        <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
           <div className={cn(
             "h-full rounded-full transition-all duration-1000",
             repo.status === 'SYNCED' ? "w-full bg-green-500" : "w-1/2 bg-blue-500"
           )} />
        </div>
      </div>
      <div className="mt-8 pt-8 border-t border-zinc-800/50 flex justify-between items-center">
         <div className="flex -space-x-2">
            {[1, 2].map(i => (
              <div key={i} className="w-6 h-6 rounded-full border-2 border-[#161618] bg-zinc-800 overflow-hidden relative">
                 <Image src={`https://i.pravatar.cc/100?u=${repo.name + i}`} fill className="object-cover" alt="Collaborator" referrerPolicy="no-referrer" />
              </div>
            ))}
         </div>
         <button className="text-zinc-500 group-hover:text-blue-500 transition-colors">
            <LucideChevronRight className="w-5 h-5" />
         </button>
      </div>
    </div>
  );
}

function StatSmall({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <div className="text-3xl font-black text-white">{value}</div>
      <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mt-1">{label}</div>
    </div>
  );
}

function CollaborationView() {
  const members = [
    { name: 'Aurora Ember', role: 'Architect', active: true },
    { name: 'Julian Voss', role: 'Designer', active: true },
    { name: 'Sarah Chen', role: 'Lead Dev', active: true },
    { name: 'Marcus Voe', role: 'Product', active: false }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="space-y-1">
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Workspace Overview</p>
          <h1 className="text-5xl font-black text-white tracking-tight">Global Team Collaboration</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-3">
             {members.map((m, i) => (
               <div key={i} className="w-10 h-10 rounded-full border-2 border-[#0A0A0B] bg-zinc-800 overflow-hidden relative group">
                  <Image src={`https://i.pravatar.cc/100?u=${m.name}`} fill className="object-cover" alt={m.name} referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-[8px] text-white font-bold">DM</span>
                  </div>
               </div>
             ))}
             <div className="w-10 h-10 rounded-full border-2 border-[#0A0A0B] bg-blue-600 flex items-center justify-center text-[10px] font-black text-white">
                +12
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-[40px] p-10 flex flex-col justify-between group hover:shadow-2xl transition-all border border-zinc-100">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <LucideZap className="w-6 h-6" />
                </div>
                <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">Live Now</span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-zinc-900 mb-2">Active Collaborators</h3>
                <p className="text-zinc-500 text-xs font-medium">8 members syncing globally in real-time across US-East and EU-West nodes.</p>
              </div>
            </div>
            <div className="mt-12 flex gap-4 overflow-x-auto pb-4 CustomScrollbarLight">
              {members.filter(m => m.active).map(m => (
                <div key={m.name} className="flex-shrink-0 flex items-center gap-3 bg-zinc-50 border border-zinc-100 p-3 rounded-2xl">
                  <div className="w-8 h-8 rounded-full overflow-hidden relative">
                    <Image src={`https://i.pravatar.cc/100?u=${m.name}`} fill className="object-cover" alt={m.name} referrerPolicy="no-referrer" />
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-900 leading-none">{m.name.split(' ')[0]}</p>
                    <p className="text-[8px] text-zinc-400 uppercase mt-0.5">{m.role}</p>
                  </div>
                </div>
              ))}
              <div className="flex-shrink-0 w-12 h-12 rounded-2xl border-2 border-dashed border-zinc-200 flex items-center justify-center text-zinc-300 hover:text-blue-500 hover:border-blue-500 transition-all cursor-pointer">
                <LucidePlus className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-[#050505] rounded-[40px] p-10 border border-zinc-800 relative overflow-hidden group">
            <div className="relative z-10 space-y-6">
               <h3 className="text-2xl font-bold text-white leading-tight">Shared Project Library</h3>
               <div className="grid grid-cols-2 gap-4">
                  <LibraryCard icon={<LucideMegaphone className="text-blue-400" />} label="Marketing Ads" count="128 Assets" updated="2h ago" />
                  <LibraryCard icon={<LucideLayout className="text-purple-400" />} label="Site Templates" count="42 Files" updated="1d ago" />
                  <LibraryCard icon={<LucideType className="text-orange-400" />} label="Neural Fonts" count="16 Variants" updated="4h ago" />
                  <LibraryCard icon={<LucideBox className="text-emerald-400" />} label="3D Components" count="256 Items" updated="Just now" />
               </div>
            </div>
            <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-100 transition-opacity">
               <button className="text-[10px] font-black text-blue-500 uppercase tracking-widest hover:underline">Browse all →</button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#161618] border border-[#232326] rounded-[40px] p-10 flex flex-col space-y-8">
           <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-white">Version Approval Queue</h3>
              <span className="bg-blue-600 text-white px-2 py-1 rounded text-[9px] font-black">3 PENDING</span>
           </div>
           <div className="space-y-4 flex-1">
              <ApprovalItem title="Hero_Visual_v2.pxd" project="PROJECT GENESIS" user="Julian Voss" />
              <ApprovalItem title="Contract_Final.pdf" project="LEGAL REVIEW" user="Sarah Chen" />
              <ApprovalItem title="Product_Render_HQ.glb" project="PROJECT HARDWARE" user="Marcus Voe" />
           </div>
           <div className="pt-8 border-t border-zinc-800 space-y-4">
              <div className="flex justify-between items-center text-[10px] font-bold text-zinc-500">
                 <span>Syncing queue...</span>
                 <LucideLoader2 className="w-3 h-3 animate-spin" />
              </div>
           </div>
        </div>
      </div>

      <div className="bg-white rounded-[40px] p-12 border border-zinc-100 shadow-xl overflow-hidden relative">
         <div className="flex justify-between items-center mb-10">
            <h3 className="text-3xl font-black text-zinc-900 tracking-tighter">Team Activity Feed</h3>
            <div className="flex gap-2">
               <button className="p-2 rounded-lg bg-zinc-50 border border-zinc-100 text-zinc-400 hover:text-zinc-900 transition-colors">
                  <LucideSearch className="w-4 h-4" />
               </button>
               <button className="p-2 rounded-lg bg-zinc-50 border border-zinc-100 text-zinc-400 hover:text-zinc-900 transition-colors">
                  <LucideSliders className="w-4 h-4" />
               </button>
            </div>
         </div>
         <div className="space-y-0 relative">
            <div className="absolute left-[20px] top-4 bottom-4 w-px bg-zinc-100" />
            <ActivityItem 
              user="Aurora Ember" 
              action="updated font mutation on" 
              target="Project Alpha" 
              time="14:22 PM" 
            />
            <ActivityItem 
              user="Julian Voss" 
              action="pushed 4 new templates to" 
              target="Global Brand Kit" 
              time="11:05 AM" 
              isLast 
            />
         </div>
      </div>
    </div>
  );
}

function LibraryCard({ icon, label, count, updated }: { icon: any, label: string, count: string, updated: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl hover:border-zinc-700 transition-all cursor-pointer">
       <div className="mb-3">{icon}</div>
       <p className="text-[11px] font-bold text-white mb-1 leading-none">{label}</p>
       <div className="flex justify-between items-center text-[8px] font-bold text-zinc-500 uppercase tracking-widest mt-4">
          <span className="text-zinc-400">{count}</span>
          <span>{updated}</span>
       </div>
    </div>
  );
}

function ApprovalItem({ title, project, user }: { title: string, project: string, user: string }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800/50 p-6 rounded-3xl group hover:border-blue-500/20 transition-all">
       <div className="flex items-start gap-4 mb-6">
          <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-500">
             <LucideFileCode className="w-5 h-5" />
          </div>
          <div>
             <h4 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{title}</h4>
             <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mt-1">{project}</p>
          </div>
       </div>
       <div className="flex gap-2">
          <button className="flex-1 py-2 rounded-lg bg-blue-600/10 text-blue-500 text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all">Approve</button>
          <button className="flex-1 py-2 rounded-lg bg-red-600/10 text-red-500 text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all">Reject</button>
       </div>
    </div>
  );
}

function ActivityItem({ user, action, target, time, isLast = false }: { user: string, action: string, target: string, time: string, isLast?: boolean }) {
  return (
    <div className="flex gap-6 py-6 group">
       <div className="relative z-10 w-10 h-10 rounded-xl border-2 border-white bg-zinc-900 flex-shrink-0 flex items-center justify-center overflow-hidden">
          <Image src={`https://i.pravatar.cc/100?u=${user}`} fill className="object-cover" alt={user} referrerPolicy="no-referrer" />
       </div>
       <div className={cn("flex-1 pb-6", !isLast && "border-b border-zinc-50")}>
          <div className="flex justify-between items-start">
             <div>
                <p className="text-sm font-medium text-zinc-500">
                   <span className="font-bold text-zinc-900 group-hover:text-blue-600 transition-colors">{user}</span> {action} <span className="font-bold text-blue-600 cursor-pointer hover:underline">{target}</span>
                </p>
                <p className="text-[10px] text-zinc-400 font-mono mt-2 tracking-tighter uppercase">{time}</p>
             </div>
             <button className="text-zinc-300 hover:text-zinc-900 transition-colors">
                <LucideChevronRight className="w-4 h-4" />
             </button>
          </div>
       </div>
    </div>
  );
}

function ActivityLogView() {
  const logs = [
    { type: 'spike', title: 'Critical API Latency Spike', desc: 'Node-04 reported latency exceeding 800ms during the last generation batch.', time: '2M AGO', status: 'CRITICAL' },
    { type: 'font', title: 'Neural Font Generation Complete', desc: 'Architect Julian Vane successfully generated "Aether Slab" (Var: 800, Width: 120).', time: '14M AGO', status: 'SUCCESS' },
    { type: 'market', title: 'New Marketplace Activation', desc: 'Enterprise Plugin "Auto-Layout Pro" was installed by user Studio_Alpha.', time: '28M AGO', status: 'INFO' },
    { type: 'license', title: 'Commercial License Activation', desc: 'Seat #402 activated for "Project Neural" Enterprise contract.', time: '1H AGO', status: 'SUCCESS' },
    { type: 'login', title: 'Suspicious Login Attempt', desc: 'Account dev_support_admin attempted login from unrecognized IP: 192.168.1.104.', time: '3H AGO', status: 'WARNING' }
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4">System Monitoring</p>
          <h1 className="text-6xl font-black text-white tracking-tighter leading-none mb-3">Activity Log</h1>
        </div>
        <div className="flex gap-4">
          <button className="bg-[#161618] border border-[#232326] px-6 py-3 rounded-xl flex items-center gap-3 text-xs font-bold text-white hover:bg-zinc-800 transition-all uppercase tracking-widest">
            <LucideDownload className="w-4 h-4" /> Export CSV
          </button>
          <button className="bg-blue-600 text-white px-8 py-3 rounded-xl flex items-center gap-3 text-xs font-black hover:bg-blue-500 transition-all shadow-xl shadow-blue-900/20 uppercase tracking-widest">
            <LucideActivity className="w-4 h-4" /> Live Sync
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricSmall label="ACTIVE GENERATIONS" value="1,402" trend="+12% from last hour" color="text-blue-500" />
        <MetricSmall label="SYSTEM LOAD" value="24.8%" trend="Optimal performance" color="text-zinc-500" />
        <MetricLarge label="CRITICAL ALERTS" value="02" desc="Requires immediate review" color="text-red-500" />
      </div>

      <div className="bg-[#161618] border border-[#232326] rounded-[48px] overflow-hidden">
        <div className="p-8 border-b border-[#232326] flex flex-col md:flex-row justify-between items-center gap-6">
           <div className="flex gap-4 overflow-x-auto w-full pb-2 md:pb-0">
              <FilterTab label="All Events" active />
              <FilterTab label="Font Generations" />
              <FilterTab label="Plugin Installs" />
              <FilterTab label="License Keys" />
              <FilterTab label="API Health" />
           </div>
           <div className="relative w-full md:w-96">
              <LucideSearch className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input type="text" placeholder="Search event ID or user..." className="w-full bg-[#0D0D0E] border border-[#232326] rounded-xl py-3 pl-12 pr-4 text-xs text-white focus:outline-none focus:border-blue-500/50" />
           </div>
        </div>
        <div className="divide-y divide-[#232326]">
          {logs.map((log, i) => (
            <AuditLogItem key={i} log={log} />
          ))}
        </div>
        <div className="p-10 bg-[#0D0D0E]/50 flex justify-center">
           <button className="bg-zinc-900 hover:bg-zinc-800 text-zinc-500 hover:text-white px-10 py-5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">
              Load previous activity
              <p className="text-[8px] mt-1 opacity-60 font-medium">Showing 5 of 4,291 events</p>
           </button>
        </div>
      </div>
    </div>
  );
}

function MetricSmall({ label, value, trend, color }: { label: string, value: string, trend: string, color: string }) {
  return (
    <div className="bg-[#161618] border border-[#232326] p-10 rounded-[40px] space-y-4">
      <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{label}</p>
      <div className={cn("text-5xl font-black", color)}>{value}</div>
      <p className="text-[10px] font-bold text-green-500 uppercase">{trend}</p>
    </div>
  );
}

function MetricLarge({ label, value, desc, color }: { label: string, value: string, desc: string, color: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 p-10 rounded-[40px] space-y-4 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-8 opacity-10 blur-sm group-hover:scale-110 transition-transform">
         <LucideShieldAlert className="w-32 h-32" />
      </div>
      <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">{label}</p>
      <div className={cn("text-5xl font-black", color)}>{value}</div>
      <p className="text-[10px] font-medium text-zinc-400 italic">{desc}</p>
    </div>
  );
}

function FilterTab({ label, active = false }: { label: string, active?: boolean }) {
  return (
    <button className={cn(
      "px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
      active ? "bg-blue-600 text-white shadow-xl shadow-blue-900/20" : "bg-zinc-900 text-zinc-500 hover:text-white"
    )}>
      {label}
    </button>
  );
}

function AuditLogItem({ log }: { log: any }) {
  return (
    <div className="p-8 flex items-start gap-8 group hover:bg-[#1C1C1E] transition-all relative">
      {log.status === 'WARNING' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />}
      <div className={cn(
        "w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center",
        log.type === 'spike' ? "bg-red-500/10 text-red-500" :
        log.type === 'font' ? "bg-blue-500/10 text-blue-500" :
        log.type === 'market' ? "bg-purple-500/10 text-purple-500" :
        log.type === 'license' ? "bg-green-500/10 text-green-500" : "bg-amber-500/10 text-amber-500"
      )}>
        {log.type === 'spike' && <LucideShieldAlert className="w-6 h-6" />}
        {log.type === 'font' && <LucideType className="w-6 h-6" />}
        {log.type === 'market' && <LucideShoppingCart className="w-6 h-6" />}
        {log.type === 'license' && <LucideCheckCircle2 className="w-6 h-6" />}
        {log.type === 'login' && <LucideAlertTriangle className="w-6 h-6" />}
      </div>
      <div className="flex-1 space-y-2">
        <div className="flex justify-between items-center">
          <h4 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">{log.title}</h4>
          <span className="text-[11px] font-mono font-bold text-zinc-500 uppercase tracking-tighter">{log.time}</span>
        </div>
        <p className="text-sm font-medium text-zinc-500 max-w-4xl leading-relaxed">{log.desc}</p>
        <div className="flex items-center gap-6 pt-2">
           {log.type === 'font' && (
             <div className="flex gap-2">
               <span className="bg-zinc-800 text-zinc-400 px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest">Neural Engine v4.2</span>
               <span className="bg-green-500/10 text-green-500 px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest">Success</span>
             </div>
           )}
           {log.type === 'login' && (
             <div className="flex gap-2">
               <span className="bg-zinc-800 text-zinc-400 px-3 py-1 rounded-md text-[9px] font-mono">{log.desc.match(/\d+\.\d+\.\d+\.\d+/)}</span>
               <button className="bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white px-3 py-1 rounded-md text-[9px] font-black uppercase">Ignore</button>
               <button className="bg-red-950/30 border border-red-900/30 text-red-500 hover:bg-red-600 hover:text-white px-3 py-1 rounded-md text-[9px] font-black uppercase">Lock Session</button>
             </div>
           )}
           <button className="text-[10px] font-black text-zinc-500 hover:text-white uppercase tracking-widest ml-auto">View Logs</button>
        </div>
      </div>
    </div>
  );
}

function DeploymentSuccessView() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-12 pb-20">
       <div className="w-24 h-24 rounded-[32px] bg-blue-600 shadow-2xl shadow-blue-500/40 flex items-center justify-center text-white relative">
          <LucideCheckCircle2 className="w-12 h-12" />
          <div className="absolute inset-0 rounded-[32px] animate-ping bg-blue-600 opacity-20" />
       </div>
       <div className="text-center space-y-4">
          <h1 className="text-7xl font-black text-white tracking-tighter leading-tight">Deployment Successful</h1>
          <p className="text-zinc-500 text-xl font-medium max-w-2xl mx-auto leading-relaxed">
             Your project <span className="text-blue-500 font-bold">Project Aether</span> is now live across the global edge network. All systems are operational.
          </p>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-6xl">
          <div className="lg:col-span-7 bg-[#161618] border border-[#232326] rounded-[48px] p-12 space-y-10 relative overflow-hidden group">
             <div className="flex justify-between items-start relative z-10">
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Production URL</p>
                   <h3 className="text-3xl font-black text-white tracking-tight">aether-console-v2.deployment.io</h3>
                </div>
                <div className="flex gap-4">
                   <button className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-all">
                      <LucideCopy className="w-5 h-5" />
                   </button>
                   <button className="px-8 py-4 rounded-2xl bg-blue-600 text-white text-xs font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-900/20 flex items-center gap-3">
                      Launch App <LucideGlobe className="w-4 h-4" />
                   </button>
                </div>
             </div>
             <div className="aspect-video bg-[#0D0D0E] rounded-[32px] border border-zinc-800 overflow-hidden relative group-hover:scale-[1.02] transition-transform duration-700">
                 <div className="absolute inset-0 opacity-20 mix-blend-screen bg-[url('https://picsum.photos/seed/aether/1200/800')] bg-cover bg-center grayscale" />
                 <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-white/5 backdrop-blur-3xl flex items-center justify-center text-white border border-white/10 group-hover:scale-110 transition-all cursor-pointer">
                       <LucideEye className="w-8 h-8" />
                    </div>
                 </div>
             </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-6">
             <div className="bg-[#161618] border border-[#232326] rounded-[40px] p-10 space-y-8 flex-1">
                <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Active Integrations</h4>
                <div className="space-y-3">
                   <IntegrationItem icon={<LucideShoppingCart />} label="Shopify Store" status="Connected" color="text-blue-500" />
                   <IntegrationItem icon={<LucideCode2 />} label="GitHub Actions" status="Live" color="text-blue-400" />
                   <IntegrationItem icon={<LucideLayers />} label="WordPress Plugin" status="Synced" color="text-emerald-400" />
                </div>
             </div>
             <div className="bg-blue-600 rounded-[40px] p-10 text-white relative overflow-hidden group shadow-2xl flex items-center gap-8">
                <div className="relative z-10 flex-1">
                   <LucideRocket className="w-10 h-10 mb-4" />
                   <h4 className="text-3xl font-black tracking-tight leading-none">100% Performance Score</h4>
                   <p className="text-[10px] text-blue-100 uppercase tracking-widest mt-4">Optimized for Core Web Vitals</p>
                </div>
                <div className="absolute right-[-20px] bottom-[-20px] opacity-10 group-hover:rotate-12 transition-transform duration-700">
                   <LucideZap className="w-48 h-48" />
                </div>
             </div>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
          <ActionTile icon={<LucideFileText className="text-blue-500" />} title="Review Docs" desc="API implementation guides" />
          <ActionTile icon={<LucideBarChart3 className="text-emerald-500" />} title="View Analytics" desc="Real-time traffic monitor" />
          <ActionTile icon={<LucideShare2 className="text-indigo-500" />} title="Share Release" desc="Social media & community" />
       </div>

       <div className="pt-12 border-t border-zinc-900 w-full flex justify-between items-center text-zinc-500 max-w-6xl">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-xl overflow-hidden border border-zinc-800 relative">
                <Image src="https://i.pravatar.cc/150?u=alexchen" fill className="object-cover" alt="Alex Chen" referrerPolicy="no-referrer" />
             </div>
             <div>
                <p className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Deployed by Alex Chen</p>
                <p className="text-[9px] mt-1 italic">Senior Systems Architect</p>
             </div>
          </div>
          <div className="flex gap-12 text-[10px] font-bold uppercase tracking-widest">
             <button className="hover:text-white transition-colors">Back to Dashboard</button>
             <button className="text-white bg-zinc-900 px-6 py-3 rounded-xl border border-zinc-800 hover:bg-zinc-800 transition-all flex items-center gap-3">
                Configure Settings <LucideSettings className="w-3 h-3" />
             </button>
          </div>
       </div>
    </div>
  );
}

function IntegrationItem({ icon, label, status, color }: { icon: any, label: string, status: string, color: string }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800/50 p-4 rounded-2xl flex items-center justify-between">
       <div className="flex items-center gap-4 text-zinc-400">
          <div className={cn("w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center", color)}>
             {icon}
          </div>
          <span className="text-xs font-bold text-white">{label}</span>
       </div>
       <span className={cn("text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded", color.replace('text-', 'bg-') + '/10', color)}>{status}</span>
    </div>
  );
}

function ActionTile({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="bg-[#161618] border border-[#232326] p-8 rounded-[40px] group hover:border-zinc-700 transition-all cursor-pointer flex items-center gap-6">
       <div className="w-14 h-14 rounded-2xl bg-zinc-900 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
          {icon}
       </div>
       <div>
          <h4 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{title}</h4>
          <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-[0.05em] mt-1">{desc}</p>
       </div>
    </div>
  );
}

function NeuralTypesettingView() {
  return (
    <div className="space-y-16 pb-20">
       <div className="space-y-4">
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em]">Specimen Collection v2.04</p>
          <h1 className="text-8xl font-black text-white tracking-tighter leading-none">Architectural <span className="text-blue-500">Fluidity</span><br /> in Neural Typesetting.</h1>
          <p className="text-zinc-500 max-w-2xl text-xl font-medium leading-relaxed pt-4">
             Showcasing the latest mutation cycles of the Ethereal Architect engine. Cross-cultural script synthesis powered by deep latent space exploration.
          </p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <SpecimenFeature icon={<LucideZap className="text-blue-500" />} title="Structural Integrity" desc="Bezier curves calculated through 14-layer neural optimization for perfect balance at any scale." />
          <SpecimenFeature icon={<LucideGlobe className="text-purple-500" />} title="Script Synthesis" desc="Adaptive stroke weights for Kanji, Hanzi, and Celtic knots, maintaining unified visual DNA." />
          <SpecimenFeature icon={<LucideActivity className="text-emerald-500" />} title="Live Mutation" desc="Real-time weight and slant adjustments via our proprietary Architect API endpoints." />
       </div>

       <div className="bg-white rounded-[64px] p-16 border border-zinc-100 shadow-2xl space-y-16 relative overflow-hidden">
          <div className="flex justify-between items-start">
             <div className="space-y-2">
                <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">Specimen_01</span>
                <h3 className="text-4xl font-black text-zinc-900 tracking-tight">KAIRO-SANS NEURAL</h3>
             </div>
             <div className="bg-[#161618] p-6 rounded-3xl text-zinc-400 w-64 space-y-4">
                <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest mb-2">
                   <span>Mutation Parameters</span>
                </div>
                <ParameterItem label="Stroke Tension" val="88%" />
                <ParameterItem label="Neural Noise" val="12%" />
                <ParameterItem label="Ink Bleed" val="5%" />
                <p className="text-[8px] font-medium leading-tight pt-2 opacity-60">Derived from classical Edo-period calligraphy blended with futuristic geometric rigidity.</p>
             </div>
          </div>
          
          <div className="space-y-8">
             <div className="text-[120px] font-black text-zinc-900 leading-none tracking-tighter">構造</div>
             <p className="text-2xl font-medium text-zinc-400 tracking-widest uppercase">The quick brown fox jumps over the lazy dog.</p>
          </div>

          <div className="grid grid-cols-8 gap-4 pt-12 border-t border-zinc-50">
             {['美', '愛', '和', '夢', '道', '光', '力', '静'].map(char => (
               <div key={char} className="aspect-square bg-zinc-50 rounded-2xl flex items-center justify-center text-4xl text-zinc-400 hover:text-blue-500 hover:bg-blue-50 transition-all cursor-pointer">
                  {char}
               </div>
             ))}
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-[#E5EBFF]/30 rounded-[56px] p-16 border border-[#D9E3FF] space-y-12">
             <div className="space-y-4">
                <span className="bg-white/50 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-white">Specimen_02</span>
                <h3 className="text-5xl font-black text-zinc-900 tracking-tight">Ogham Ethereal</h3>
             </div>
             <div className="p-12 bg-white rounded-[40px] shadow-sm flex flex-col items-center justify-center space-y-8 relative overflow-hidden">
                <div className="text-8xl font-black text-[#991B1B] leading-none tracking-[0.2em] relative z-10">INSULAR</div>
                <p className="text-zinc-500 italic font-serif text-lg">&quot;Is fearr an t-imreas ná an t-uaigneas.&quot;</p>
                <div className="absolute inset-0 opacity-5 pointer-events-none">
                   <div className="w-full h-full bg-[radial-gradient(#991B1B_1px,transparent_1px)] [background-size:20px_20px]" />
                </div>
             </div>
          </div>

          <div className="space-y-8 flex flex-col justify-center">
             <h3 className="text-4xl font-black text-white tracking-tighter">Archetypal Symmetry</h3>
             <p className="text-zinc-400 text-lg leading-relaxed font-medium">
                A computational reimagining of the Book of Kells intricacy. Each glyph is generated through a recursive loop algorithm that ensures no two curves are perfectly identical, mimicking human ink variance.
             </p>
             <div className="grid grid-cols-2 gap-6 pt-4">
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl flex items-center gap-4">
                   <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                      <LucideShare2 className="w-5 h-5" />
                   </div>
                   <div>
                      <p className="text-[11px] font-bold text-white">Node Complexity</p>
                      <p className="text-[9px] text-zinc-500 font-black uppercase">Level 09 Active</p>
                   </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl flex items-center gap-4">
                   <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                      <LucideZap className="w-5 h-5" />
                   </div>
                   <div>
                      <p className="text-[11px] font-bold text-white">Ligature Synthesis</p>
                      <p className="text-[9px] text-zinc-500 font-black uppercase">642 Variations</p>
                   </div>
                </div>
             </div>
          </div>
       </div>

       <div className="bg-zinc-900 rounded-[48px] p-16 border border-zinc-800 flex flex-col items-center space-y-12">
          <div className="text-center space-y-4">
             <h3 className="text-5xl font-black text-white tracking-tighter leading-none">Universal Character Matrix</h3>
             <p className="text-zinc-500 font-medium tracking-wide uppercase text-xs">Integrated Latin, Cyrillic, and Special Glyph sets across all Architect families.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
             <MatrixSection title="LATIN EXTENDED" label="Aa" chars="B C D E F G H I J K L M N O P Q R S T U V W X Y" />
             <MatrixSection title="CYRILLIC BASE" label="Дд" chars="Б В Г Ж З И Й К Л М Н П Р С Т У Ф Х Ц Ч Ш Щ Ъ Ы" />
             <MatrixSection title="NUMERALS & LOGIC" label="01" chars="2 3 4 5 6 7 8 9 0 % & $ # @ ! ? * + = / \ [ ] { }" />
          </div>
       </div>

       <div className="bg-blue-600 rounded-[56px] p-20 flex flex-col items-center justify-center text-center space-y-10 relative overflow-hidden group">
          <div className="space-y-6 relative z-10">
             <h3 className="text-7xl font-black text-white tracking-tighter leading-tight">Join the Neural Foundry.</h3>
             <p className="text-blue-100 text-xl font-medium max-w-2xl mx-auto leading-relaxed">
                Get exclusive access to pre-release typeface mutations and architectural design assets.
             </p>
             <div className="flex gap-4 max-w-md mx-auto pt-6">
                <input type="text" placeholder="architect@neural.io" className="flex-1 bg-white/10 border border-white/20 rounded-2xl px-6 py-4 text-white placeholder:text-blue-200 outline-none focus:border-white transition-all shadow-xl" />
                <button className="bg-white text-blue-600 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-50 transition-all shadow-2xl">Initialize Subscription</button>
             </div>
          </div>
          <div className="absolute right-[-100px] bottom-[-100px] opacity-10 group-hover:scale-110 transition-transform duration-1000 rotate-12">
             <LucideCpu className="w-[500px] h-[500px]" />
          </div>
       </div>
    </div>
  );
}

function SpecimenFeature({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="bg-[#161618] border border-[#232326] p-10 rounded-[40px] space-y-6">
       <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
          {icon}
       </div>
       <div className="space-y-2">
          <h4 className="text-xl font-bold text-white">{title}</h4>
          <p className="text-[11px] text-zinc-500 font-medium leading-relaxed">{desc}</p>
       </div>
    </div>
  );
}

function ParameterItem({ label, val }: { label: string, val: string }) {
  return (
    <div className="space-y-2">
       <div className="flex justify-between items-center text-[10px] font-bold">
          <span className="text-zinc-600">{label}</span>
          <span className="text-white">{val}</span>
       </div>
       <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
          <div className="bg-blue-600 h-full rounded-full" style={{ width: val }}></div>
       </div>
    </div>
  );
}

function MatrixSection({ title, label, chars }: { title: string, label: string, chars: string }) {
  return (
    <div className="bg-zinc-800/30 border border-zinc-800/50 p-10 rounded-[40px] space-y-8">
       <div className="flex justify-between items-start">
          <div className="text-6xl font-black text-white">{label}</div>
          <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest border-b border-blue-500/20 pb-1">{title}</p>
       </div>
       <div className="grid grid-cols-6 gap-x-2 gap-y-6">
          {chars.split(' ').map(c => (
            <div key={c} className="text-xs font-mono font-bold text-zinc-500 text-center hover:text-white transition-colors cursor-default">{c}</div>
          ))}
       </div>
    </div>
  );
}

function AssetInventoryView() {
  const assets = [
    { name: 'Ethereal-UI-Kit-v4', type: 'Neural Template • JSON', status: 'ACTIVE', owner: 'Sarah Chen', date: 'Oct 24, 2023', risk: 'Low', color: 'blue' },
    { name: 'Neural-Display-Bold', type: 'Neural Font • OTF', status: 'IN-REVIEW', owner: 'Marcus Voe', date: 'Oct 21, 2023', risk: 'Medium', color: 'orange' },
    { name: 'Autogen-Builder-X', type: 'Neural Plugin • SDK', status: 'ARCHIVED', owner: 'Admin System', date: 'Sep 12, 2023', risk: 'High', color: 'red' },
    { name: 'Enterprise-Dashboard-Alpha', type: 'Neural Template • JSON', status: 'ACTIVE', owner: 'David Kim', date: 'Oct 26, 2023', risk: 'Low', color: 'blue' }
  ];

  return (
    <div className="space-y-12 pb-20">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
             <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4">Enterprise Management</p>
             <h1 className="text-6xl font-black text-white tracking-tighter leading-none mb-3">Asset Inventory</h1>
             <p className="text-zinc-500 font-medium">Enterprise-wide tracking for templates, fonts, and neural plugins.</p>
          </div>
          <div className="flex gap-4">
             <button className="bg-[#161618] border border-[#232326] px-6 py-3 rounded-xl flex items-center gap-3 text-xs font-bold text-white hover:bg-zinc-800 transition-all uppercase tracking-widest whitespace-nowrap">
                <LucideDownload className="w-4 h-4" /> Export CSV
             </button>
             <button className="bg-blue-600 text-white px-8 py-3 rounded-xl flex items-center gap-3 text-xs font-black hover:bg-blue-500 transition-all shadow-xl shadow-blue-900/20 uppercase tracking-widest whitespace-nowrap">
                <LucidePlus className="w-4 h-4" /> Register Asset
             </button>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#161618] border border-[#232326] p-10 rounded-[40px] space-y-4">
             <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">TOTAL ASSETS</p>
             <div className="text-5xl font-black text-white">12,482</div>
             <p className="text-[10px] font-bold text-green-500 uppercase">+14% this month</p>
          </div>
          <div className="bg-[#161618] border border-[#232326] p-10 rounded-[40px] space-y-4">
             <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">ACTIVE DEPLOYMENTS</p>
             <div className="text-5xl font-black text-white">8,291</div>
             <div className="flex -space-x-2 pt-1">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-6 h-6 rounded-full border-2 border-[#161618] bg-zinc-800 overflow-hidden relative">
                     <Image src={`https://i.pravatar.cc/100?u=user${i}`} fill className="object-cover" alt={`User ${i}`} referrerPolicy="no-referrer" />
                  </div>
                ))}
                <div className="w-6 h-6 rounded-full border-2 border-[#161618] bg-blue-600 flex items-center justify-center text-[8px] font-black text-white">+42</div>
             </div>
          </div>
          <div className="bg-orange-600/10 border border-orange-500/20 p-10 rounded-[40px] space-y-4 relative overflow-hidden group">
             <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest">PENDING REVIEW</p>
             <div className="text-5xl font-black text-orange-600">14</div>
             <button className="text-[10px] font-black text-orange-500 uppercase tracking-widest hover:underline flex items-center gap-2">View Queue <LucideChevronRight className="w-3 h-3" /></button>
          </div>
       </div>

       <div className="bg-[#161618] border border-[#232326] rounded-[48px] overflow-hidden shadow-2xl">
          <div className="p-8 border-b border-[#232326] flex flex-col md:flex-row justify-between items-center gap-6 bg-[#0D0D0E]/50">
             <div className="flex gap-4 overflow-x-auto w-full pb-2 md:pb-0">
                <FilterTab label="All Assets" active />
                <FilterTab label="Templates" />
                <FilterTab label="Neural Fonts" />
                <FilterTab label="Plugins" />
             </div>
             <div className="flex gap-4 w-full md:w-auto">
                <button className="flex-1 md:flex-none p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-all flex items-center justify-center gap-2 text-xs font-bold"><LucideSliders className="w-4 h-4" /> Filter</button>
                <button className="flex-1 md:flex-none p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-all flex items-center justify-center gap-2 text-xs font-bold"><LucideHistory className="w-4 h-4" /> Sort</button>
             </div>
          </div>
          <div className="overflow-x-auto CustomScrollbarDark">
             <table className="w-full text-left">
                <thead>
                   <tr className="border-b border-[#232326] text-[10px] font-black text-zinc-600 uppercase tracking-widest">
                      <th className="px-8 py-6">Asset Name & Type</th>
                      <th className="px-8 py-6">Status</th>
                      <th className="px-8 py-6">Owner Attribution</th>
                      <th className="px-8 py-6">Last Deployment</th>
                      <th className="px-8 py-6">Risk Level</th>
                      <th className="px-8 py-6">Actions</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-[#232326]">
                   {assets.map((asset, i) => (
                     <tr key={i} className="hover:bg-[#1C1C1E] transition-all group">
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-4">
                              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white", asset.color === 'blue' ? "bg-blue-600" : asset.color === 'orange' ? "bg-orange-600" : "bg-red-600")}>
                                {asset.type.includes('Template') ? <LucideLayout className="w-6 h-6" /> : asset.type.includes('Font') ? <LucideType className="w-6 h-6" /> : <LucideZap className="w-6 h-6" />}
                              </div>
                              <div>
                                 <p className="text-sm font-bold text-white group-hover:text-blue-500 transition-colors">{asset.name}</p>
                                 <p className="text-[10px] text-zinc-500 mt-1 font-medium">{asset.type}</p>
                              </div>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <span className={cn(
                             "text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded",
                             asset.status === 'ACTIVE' ? "bg-green-500/10 text-green-500" : asset.status === 'IN-REVIEW' ? "bg-orange-500/10 text-orange-500" : "bg-zinc-800 text-zinc-500"
                           )}>{asset.status}</span>
                        </td>
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-zinc-800 relative">
                                 <Image src={`https://i.pravatar.cc/100?u=${asset.owner}`} fill className="object-cover" alt={asset.owner} referrerPolicy="no-referrer" />
                              </div>
                              <span className="text-xs font-bold text-white">{asset.owner}</span>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <div className="space-y-1">
                              <p className="text-xs font-bold text-white">{asset.date}</p>
                              <p className="text-[9px] text-zinc-500 font-mono">via Jenkins Cluster-A</p>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <div className="flex items-center gap-2">
                              <div className={cn("w-2 h-2 rounded-full", asset.risk === 'Low' ? "bg-green-500" : asset.risk === 'Medium' ? "bg-orange-500" : "bg-red-500")} />
                              <span className="text-xs font-bold text-white">{asset.risk}</span>
                           </div>
                        </td>
                        <td className="px-8 py-6">
                           <button className="text-zinc-500 hover:text-white transition-colors"><LucideSettings className="w-5 h-5" /></button>
                        </td>
                     </tr>
                   ))}
                </tbody>
             </table>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-zinc-900 border border-zinc-800 rounded-[48px] p-12 space-y-10 relative overflow-hidden group">
             <div className="flex justify-between items-center relative z-10">
                <h3 className="text-3xl font-black text-white tracking-tighter leading-none">System Deployment Log</h3>
                <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">Real-time Stream</span>
             </div>
             <div className="space-y-8 relative z-10">
                <DeploymentLogItem status="success" msg="Production Push Successful" time="2 mins ago" sub="Ethereal-UI-Kit-v4 was deployed to 14 globally distributed nodes across US-East-1." hash="A93F12" />
                <DeploymentLogItem status="warning" msg="Manual Review Required" time="1 hour ago" sub="Neural-Display-Bold flagged for licensing verification by Marcus Voe." />
                <DeploymentLogItem status="info" msg="Security Scan Initialized" time="3 hours ago" sub="Automated vault rotation and plugin integrity check completed for Workspace cluster." />
             </div>
             <div className="absolute inset-0 bg-[radial-gradient(#1f1f22_1px,transparent_1px)] [background-size:20px_20px] opacity-20 pointer-events-none" />
          </div>

          <div className="lg:col-span-4 flex flex-col gap-6">
             <div className="bg-[#161618] border border-[#232326] rounded-[48px] p-12 flex flex-col items-center justify-center text-center space-y-6 flex-1 group hover:shadow-2xl transition-all relative overflow-hidden">
                <div className="w-20 h-20 rounded-[32px] bg-red-500/10 flex items-center justify-center text-red-500 mb-4 group-hover:scale-110 transition-transform">
                   <LucideShieldAlert className="w-10 h-10" />
                </div>
                <h4 className="text-2xl font-bold text-white leading-tight">Neural Security Guard</h4>
                <p className="text-zinc-500 text-xs font-medium leading-relaxed">Automated asset scanning is currently running at peak efficiency. No breaches detected today.</p>
                <div className="w-full space-y-3 pt-6">
                   <button className="w-full bg-[#1C1C1E] border border-zinc-800 hover:border-zinc-600 text-white font-black uppercase text-[10px] tracking-widest py-4 rounded-xl transition-all">Run Deep Compliance Scan</button>
                   <button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[10px] tracking-widest py-4 rounded-xl transition-all shadow-xl shadow-blue-900/20">Emergency Lock Protocol</button>
                </div>
             </div>

             <div className="bg-white rounded-[48px] p-12 space-y-8 border border-zinc-100 shadow-2xl relative overflow-hidden group">
                <div className="flex justify-between items-center relative z-10">
                   <h4 className="text-xl font-black text-zinc-900 uppercase">Storage Allocation</h4>
                   <span className="text-3xl font-black text-blue-600 leading-none">74% <span className="text-[10px] text-zinc-400 font-bold">CAPACITY</span></span>
                </div>
                <div className="relative h-24 mb-12 z-10">
                   <svg className="w-full h-full transform -rotate-180">
                      <line x1="0" y1="20" x2="100%" y2="80%" stroke="#E5EBFF" strokeWidth="24" strokeLinecap="round" />
                      <line x1="0" y1="20" x2="74%" y2="64%" stroke="#2563EB" strokeWidth="24" strokeLinecap="round" />
                   </svg>
                </div>
                <div className="grid grid-cols-1 gap-2 z-10 relative">
                   <StorageItem color="bg-blue-600" label="Fonts" size="4.2 TB" />
                   <StorageItem color="bg-teal-500" label="Templates" size="12.8 TB" />
                   <StorageItem color="bg-zinc-200" label="Other" size="1.5 TB" />
                </div>
                <div className="absolute bottom-[-100px] left-[-100px] opacity-10 group-hover:rotate-12 transition-transform duration-1000 rotate-[-12deg]">
                   <LucideDatabase className="w-[300px] h-[300px] text-blue-600" />
                </div>
             </div>
          </div>
       </div>
    </div>
  );
}

function DeploymentLogItem({ status, msg, time, sub, hash }: { status: string, msg: string, time: string, sub: string, hash?: string }) {
  return (
    <div className="flex gap-6 items-start">
       <div className={cn("w-3 h-3 rounded-full mt-1.5 flex-shrink-0 animate-pulse", status === 'success' ? "bg-green-500" : status === 'warning' ? "bg-orange-500" : "bg-blue-500")} />
       <div className="flex-1 space-y-2">
          <div className="flex justify-between items-center">
             <h4 className="text-sm font-bold text-white">{msg}</h4>
             <span className="text-[10px] text-zinc-500 font-mono">{time}</span>
          </div>
          <p className="text-xs text-zinc-500 font-medium leading-relaxed">{sub}</p>
          {hash && (
            <div className="flex gap-2 pt-2">
               <span className="bg-green-500/10 text-green-500 px-2 py-0.5 rounded text-[8px] font-mono uppercase">HASH: {hash}</span>
               <span className="bg-zinc-800 text-zinc-500 px-2 py-0.5 rounded text-[8px] font-mono uppercase">v4.2.1-stable</span>
            </div>
          )}
       </div>
    </div>
  );
}

function StorageItem({ color, label, size }: { color: string, label: string, size: string }) {
  return (
    <div className="flex justify-between items-center">
       <div className="flex items-center gap-3">
          <div className={cn("w-3 h-3 rounded-full", color)} />
          <span className="text-xs font-bold text-zinc-600">{label}</span>
       </div>
       <span className="text-xs font-black text-zinc-900">{size}</span>
    </div>
  );
}

function PartnerHubView() {
  const tiers = [
    { name: 'Standard', price: '$499', features: ['10 Enterprise Seats', 'Basic Node Sync', 'Email Support'], action: 'Downgrade to Standard', current: false, color: 'bg-zinc-100', text: 'text-zinc-600' },
    { name: 'Growth', price: '$1,299', features: ['50 Enterprise Seats', 'Advanced Analytics', '24/7 Priority Access', 'Custom API Endpoints'], action: 'Active Tier', current: true, color: 'bg-blue-600', text: 'text-white' },
    { name: 'Strategic', price: '$4,999', features: ['Unlimited Seats', 'White-label Dashboard', 'Dedicated TAM', 'Early Access Beta'], action: 'Upgrade Tier', current: false, color: 'bg-indigo-600', text: 'text-white' }
  ];

  return (
    <div className="space-y-16 pb-20">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 text-zinc-900">
          <div>
             <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4">Ecosystem Intelligence</p>
             <h1 className="text-8xl font-black text-white tracking-tighter leading-none mb-3">Partner Hub</h1>
          </div>
          <div className="text-right">
             <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Impact Score</p>
             <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black text-white">24,890</span>
                <span className="text-xl font-bold text-blue-500">pts</span>
             </div>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-[#F4F7FF] rounded-[56px] p-16 border border-[#D9E3FF] space-y-12">
             <div className="flex justify-between items-center">
                <h3 className="text-3xl font-black text-zinc-900 tracking-tight">Ecosystem Impact Dashboard</h3>
                <div className="flex gap-2">
                   <div className="w-8 h-8 rounded-lg bg-white border border-zinc-200 flex items-center justify-center text-zinc-400 hover:text-blue-500 cursor-pointer"><LucideHistory className="w-4 h-4" /></div>
                </div>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <HighlightCard label="ACTIVE NODES" value="1,242" trend="+12% this month" detail="Requests / 24h" />
                <HighlightCard label="API THROUGHPUT" value="8.4M" detail="Requests / 24h" />
                <HighlightCard label="REWARD YIELD" value="$14.2k" trend="Next payout: Oct 24" isFinancial />
             </div>
             <div className="h-48 bg-white/40 rounded-[32px] border border-white/60 p-8 flex items-end justify-between gap-2 overflow-hidden relative">
                {[40, 60, 45, 75, 90, 100, 80, 65, 45].map((h, i) => (
                  <div key={i} className="flex-1 bg-blue-600/40 rounded-t-xl group hover:bg-blue-600 transition-all cursor-pointer relative" style={{ height: `${h}%` }}>
                     <div className="absolute top-[-30px] left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-zinc-900 text-white text-[8px] font-black px-2 py-1 rounded">Vol: {h * 1.2}k</div>
                  </div>
                ))}
             </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-6">
             <div className="bg-blue-600 rounded-[48px] p-16 text-white space-y-10 relative overflow-hidden group shadow-2xl">
                <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white mb-6 relative z-10"><LucideTrophy className="w-6 h-6" /></div>
                <div className="relative z-10">
                   <h4 className="text-3xl font-black tracking-tight leading-tight mb-4">Partner Rewards</h4>
                   <p className="text-blue-100 text-xs font-medium leading-relaxed opacity-80">Convert your ecosystem impact points into platform credits or infrastructure expansion nodes.</p>
                </div>
                <div className="bg-[#1C1C1E] rounded-3xl p-8 space-y-4 relative z-10">
                   <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase text-blue-400">Total Points</span>
                      <span className="text-2xl font-black text-white">24,890 PX</span>
                   </div>
                   <button className="w-full bg-white text-blue-600 font-black uppercase text-xs tracking-widest py-4 rounded-xl hover:bg-blue-50 transition-all">Redeem Credit</button>
                </div>
                <div className="absolute right-[-40px] top-[-40px] opacity-10 group-hover:scale-110 transition-transform duration-1000">
                   <LucideTarget className="w-64 h-64" />
                </div>
             </div>

             <div className="bg-white rounded-[48px] p-12 border border-zinc-100 shadow-xl space-y-8 flex-1">
                <div className="flex justify-between items-center">
                   <h4 className="text-xl font-black text-zinc-900 uppercase">Enterprise Licenses</h4>
                   <button className="text-[9px] font-black uppercase text-[#2563EB] hover:underline">Manage All</button>
                </div>
                <div className="space-y-4">
                   <LicenseMiniItem title="Aether Core Engine v4.0" id="AE-892-XTQ" seats="48/50" active />
                   <LicenseMiniItem title="Distributive Node Sync" id="AE-112-LMN" seats="12/12" full />
                </div>
             </div>
          </div>
       </div>

       <div className="space-y-12">
          <div className="text-center">
             <h2 className="text-6xl font-black text-white tracking-tighter">Partner Tiers</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
             {tiers.map(tier => (
               <div key={tier.name} className={cn(
                 "p-12 rounded-[56px] border flex flex-col justify-between space-y-10 group transition-all",
                 tier.current ? "bg-white border-zinc-100 shadow-2xl scale-105" : "bg-transparent border-zinc-800/50 hover:border-zinc-700"
               )}>
                  <div className="space-y-6">
                     <div className="flex justify-between items-start">
                        <div>
                           <span className={cn("text-[9px] font-black uppercase tracking-widest mb-2 block", tier.current ? "text-blue-600" : "text-zinc-500")}>ENTRY LEVEL</span>
                           <h3 className="text-4xl font-black text-zinc-900 group-hover:text-blue-600 transition-colors uppercase">{tier.name}</h3>
                        </div>
                        {tier.current && <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">Current Plan</span>}
                     </div>
                     <div className="flex items-baseline gap-2">
                        <span className="text-6xl font-black text-zinc-900">{tier.price}</span>
                        <span className="text-zinc-400 font-bold">/mo</span>
                     </div>
                     <ul className="space-y-4 pt-6 border-t border-zinc-50">
                        {tier.features.map(f => (
                          <li key={f} className="flex items-center gap-3 text-xs font-bold text-zinc-500">
                             <LucideCheck className="w-4 h-4 text-green-500" /> {f}
                          </li>
                        ))}
                     </ul>
                  </div>
                  <button className={cn(
                    "w-full py-5 rounded-[24px] text-[10px] font-black uppercase tracking-[0.2em] transition-all",
                    tier.current ? "bg-[#E5EBFF] text-[#2563EB]" : "bg-blue-600 text-white hover:bg-blue-500 shadow-xl"
                  )}>{tier.action}</button>
               </div>
             ))}
          </div>
       </div>

       <div className="bg-[#161618] rounded-[64px] p-24 text-center space-y-10 relative overflow-hidden border border-zinc-800">
          <div className="space-y-6 relative z-10">
             <h3 className="text-7xl font-black text-white tracking-tighter leading-tight">Co-Build the Future of<br /> AetherOS.</h3>
             <p className="text-zinc-500 text-xl font-medium max-w-2xl mx-auto leading-relaxed">
                Join our monthly partner roundtable sessions to influence our technical roadmap.
             </p>
             <div className="pt-8">
                <button className="bg-white text-zinc-900 px-12 py-5 rounded-full font-black text-xs uppercase tracking-[0.2em] hover:bg-blue-50 transition-all shadow-2xl">RSVP for Next Session</button>
             </div>
          </div>
          <div className="absolute inset-0 overflow-hidden mix-blend-overlay opacity-10">
             <Image src="https://picsum.photos/seed/roundtable/1200/800" fill className="object-cover" alt="Roundtable Background" referrerPolicy="no-referrer" />
          </div>
       </div>
    </div>
  );
}

function HighlightCard({ label, value, trend, detail, isFinancial = false }: { label: string, value: string, trend?: string, detail?: string, isFinancial?: boolean }) {
  return (
    <div className="bg-white border border-zinc-200 p-8 rounded-[32px] space-y-4 shadow-sm group hover:scale-[1.02] transition-all">
       <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none">{label}</p>
       <div className="text-5xl font-black text-zinc-900 leading-none">{value}</div>
       <div className="space-y-1">
          {trend && <p className={cn("text-[10px] font-black uppercase", isFinancial ? "text-orange-500" : "text-blue-600")}>{trend}</p>}
          {detail && <p className="text-[9px] text-zinc-400 font-bold uppercase">{detail}</p>}
       </div>
    </div>
  );
}

function LicenseMiniItem({ title, id, seats, active = false, full = false }: { title: string, id: string, seats: string, active?: boolean, full?: boolean }) {
  return (
    <div className="bg-zinc-50 border border-zinc-100 p-5 rounded-2xl flex items-center justify-between group hover:border-blue-500/20 transition-all">
       <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-blue-600 shadow-sm"><LucideBox className="w-5 h-5" /></div>
          <div>
             <h5 className="text-[11px] font-bold text-zinc-900 group-hover:text-blue-600 transition-colors">{title}</h5>
             <p className="text-[9px] text-zinc-400 font-mono mt-1">License ID: {id}</p>
          </div>
       </div>
       <div className="text-right">
          <p className="text-[8px] font-black uppercase text-zinc-400 leading-none mb-1">Seats</p>
          <p className="text-xs font-black text-zinc-900">{seats}</p>
          <span className={cn(
            "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
            active ? "bg-green-50 text-green-600" : "bg-zinc-200 text-zinc-500"
          )}>{active ? 'ACTIVE' : full ? 'AT CAPACITY' : 'PENDING'}</span>
       </div>
    </div>
  );
}

function ImprovementCard({ icon, title, desc, action }: { icon: any, title: string, desc: string, action: string }) {
  return (
    <div className="bg-white border border-zinc-100 p-6 rounded-[32px] flex items-start gap-6 shadow-sm group hover:shadow-md transition-all">
       <div className="w-12 h-12 rounded-2xl bg-[#F4F7FF] flex items-center justify-center text-blue-600">
          {icon}
       </div>
       <div className="flex-1 space-y-1">
          <h5 className="text-sm font-bold text-zinc-900 group-hover:text-blue-600 transition-colors uppercase tracking-tight">{title}</h5>
          <p className="text-[10px] text-zinc-400 font-medium leading-relaxed">{desc}</p>
          <button className="text-[9px] font-black text-blue-600 uppercase tracking-widest mt-2 hover:underline">
             {action}
          </button>
       </div>
    </div>
  );
}
