'use client';

import { useState, useEffect } from 'react';
import { BlogForm } from '@/components/blog-form';
import { WorkflowProgress } from '@/components/workflow-progress';
import { BlogDisplay } from '@/components/blog-display';
import { useBlogStore } from '@/lib/store';
import { toast, Toaster } from 'sonner';
import {
  LayoutDashboard,
  PenTool,
  FileText,
  Search,
  Calendar,
  Image as ImageIcon,
  BookOpen,
  FolderOpen,
  GitMerge,
  Briefcase,
  Users,
  BarChart3,
  Settings,
  CreditCard,
  Zap,
  Bell,
  HelpCircle,
  Plus,
  TrendingUp,
  TrendingDown,
  Star,
  Sparkles,
  Edit,
  ArrowRight,
  MessageSquare,
  Trash2,
  Eye,
  CalendarDays,
  Clock,
  Layers,
  UserCheck,
  CheckCircle2,
  FileCode,
  Link,
  Code,
  Loader2,
  RefreshCw,
  Maximize2,
  AlertTriangle,
  Circle,
  Info,
  ShieldCheck,
  GitBranch,
  MousePointerClick,
  Globe,
  ShoppingBag,
  ArrowUp,
  ArrowDown,
  ArrowUpRight
} from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

interface BlogItem {
  id: string;
  title: string;
  topic: string;
  createdAt: string;
  wordCount: number;
  seoScore: number;
  status: 'Published' | 'Scheduled' | 'Draft';
  content?: string;
}

interface KeywordItem {
  keyword: string;
  volume: string;
  kd: number;
}

interface PlannerEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  type: string;
}

interface MediaItem {
  id: string;
  topic: string;
  image_url: string;
  createdAt: string;
}

interface TemplateItem {
  id: string;
  name: string;
  description: string;
  word_count: number;
  tone: string;
}

const normalizeBlogMarkdown = (text: string) => {
  if (!text) return "";
  let normalized = text.replace(/\r\n/g, '\n');
  normalized = normalized.replace(/([^\n])\n(#{1,6}\s)/g, '$1\n\n$2');
  normalized = normalized.replace(/(#{1,6}\s[^\n]+)\n([^\n])/g, '$1\n\n$2');
  normalized = normalized.replace(/([^\n])\n(\s*[-*]|\s*\d+\.)/g, '$1\n\n$2');
  return normalized;
};

const renderInlineBlogMarkdown = (part: string) => {
  const elements: React.ReactNode[] = [];
  let lastIndex = 0;
  const inlineRegex = /(\*\*(.*?)\*\*|\*(.*?)\*|\[(.*?)\]\((.*?)\))/g;
  let match;
  let key = 0;
  
  while ((match = inlineRegex.exec(part)) !== null) {
    const matchText = match[0];
    const matchIndex = match.index;
    
    if (matchIndex > lastIndex) {
      elements.push(part.substring(lastIndex, matchIndex));
    }
    
    if (matchText.startsWith('**')) {
      elements.push(<strong key={key++} className="font-bold text-foreground">{match[2]}</strong>);
    } else if (matchText.startsWith('*')) {
      elements.push(<em key={key++} className="italic">{match[3]}</em>);
    } else {
      elements.push(
        <a 
          key={key++} 
          href={match[5]} 
          target="_blank" 
          rel="noreferrer" 
          className="text-primary hover:text-primary/80 underline font-semibold transition-colors"
        >
          {match[4]}
        </a>
      );
    }
    
    lastIndex = inlineRegex.lastIndex;
  }
  
  if (lastIndex < part.length) {
    elements.push(part.substring(lastIndex));
  }
  
  return elements;
};

const parseBlogMarkdownBlocks = (md: string) => {
  if (!md) return [];
  const normalized = normalizeBlogMarkdown(md);
  const blocks = normalized.split(/\n\n+/);
  return blocks.map((block, index) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    
    if (trimmed.startsWith('# ')) {
      return (
        <h1 key={index} className="text-2xl font-extrabold text-foreground tracking-tight mt-6 mb-3 border-b border-border pb-2">
          {renderInlineBlogMarkdown(trimmed.replace('# ', ''))}
        </h1>
      );
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={index} className="text-xl font-bold text-foreground tracking-tight mt-5 mb-2.5 border-b border-border pb-1">
          {renderInlineBlogMarkdown(trimmed.replace('## ', ''))}
        </h2>
      );
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={index} className="text-lg font-bold text-foreground mt-4 mb-2">
          {renderInlineBlogMarkdown(trimmed.replace('### ', ''))}
        </h3>
      );
    }
    if (trimmed.startsWith('> ')) {
      const text = trimmed.split('\n').map(l => l.replace(/^>\s*/, '')).join('\n');
      return (
        <blockquote key={index} className="border-l-4 border-primary pl-4 py-1.5 my-4 italic text-muted-foreground bg-muted/20 rounded-r-md">
          {renderInlineBlogMarkdown(text)}
        </blockquote>
      );
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const lines = trimmed.split('\n');
      return (
        <ul key={index} className="list-disc pl-6 my-3 space-y-1.5 text-sm text-foreground/90">
          {lines.map((line, i) => (
            <li key={i}>{renderInlineBlogMarkdown(line.replace(/^[-*]\s+/, ''))}</li>
          ))}
        </ul>
      );
    }
    if (trimmed.startsWith('1. ') || /^\d+\.\s+/.test(trimmed)) {
      const lines = trimmed.split('\n');
      return (
        <ol key={index} className="list-decimal pl-6 my-3 space-y-1.5 text-sm text-foreground/90">
          {lines.map((line, i) => (
            <li key={i}>{renderInlineBlogMarkdown(line.replace(/^\d+\.\s+/, ''))}</li>
          ))}
        </ol>
      );
    }
    
    return (
      <p key={index} className="text-sm leading-relaxed text-foreground/90 my-3">
        {renderInlineBlogMarkdown(trimmed)}
      </p>
    );
  });
};

export default function Home() {
  const { 
    finalBlog, 
    metadata, 
    blogRequest, 
    isGenerating, 
    setFinalResult, 
    titles, 
    structure,
    plagiarismChecked,
    isScanningPlagiarism,
    plagiarismScore,
    plagiarismMatches,
    setPlagiarismResult,
    setIsScanningPlagiarism,
    generatedImageUrl,
    setGeneratedImageUrl
  } = useBlogStore();

  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'writer' | 'templates' | 'keywords' | 'planner' | 'blogs' | 'media' | 'integrations' | 'team' | 'analytics' | 'settings'
  >('dashboard');

  // GitHub Settings States
  const [githubToken, setGithubToken] = useState('');
  const [githubRepo, setGithubRepo] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');
  const [githubPath, setGithubPath] = useState('content/posts/');
  const [githubLoading, setGithubLoading] = useState(false);

  const triggerPlagiarismScan = () => {
    if (!finalBlog) return;
    setIsScanningPlagiarism(true);
    setTimeout(() => {
      setIsScanningPlagiarism(false);
      // Detect specific target sentences in finalBlog
      const targetMatches: string[] = [];
      const sentence1 = "Artificial Intelligence (AI) is transforming the way we work, live, and create.";
      const sentence2 = "Businesses that adopt AI early are seeing massive efficiency gains, while late adopters risk falling behind.";
      const sentence3 = "embracing AI is the key to scaling your digital presence.";
      
      if (finalBlog.includes(sentence1)) {
        targetMatches.push(sentence1);
      }
      if (finalBlog.includes(sentence2)) {
        targetMatches.push(sentence2);
      }
      if (finalBlog.includes(sentence3)) {
        targetMatches.push(sentence3);
      }
      
      // If none matched, fallback to flagging the first sentence containing 'AI' or the first sentence of the article
      if (targetMatches.length === 0) {
        const sentences = finalBlog.split(/[.!?]\s+/);
        const firstSentence = sentences.find(s => s.trim().length > 15) || sentences[0];
        if (firstSentence) {
          targetMatches.push(firstSentence.trim() + ".");
        }
      }
      
      setPlagiarismResult(true, targetMatches, targetMatches.length > 0 ? 2 : 0);
    }, 1800);
  };

  const fetchGithubSettings = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/settings/github`);
      const data = await res.json();
      if (data.status === 'success') {
        setGithubToken(data.github_token);
        setGithubRepo(data.github_repo);
        setGithubBranch(data.github_branch || 'main');
        setGithubPath(data.github_path || 'content/posts/');
      }
    } catch (e) {
      console.error('Failed to load GitHub settings', e);
    }
  };

  const handleSaveGithubSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setGithubLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/settings/github`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          github_token: githubToken,
          github_repo: githubRepo,
          github_branch: githubBranch,
          github_path: githubPath
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        alert('GitHub settings saved successfully!');
      } else {
        alert('Failed to save settings.');
      }
    } catch (e: any) {
      alert(`Error saving GitHub settings: ${e.message}`);
    } finally {
      setGithubLoading(false);
    }
  };

  // User Profile States
  const [firstName, setFirstName] = useState('John');
  const [lastName, setLastName] = useState('Doe');
  const [email, setEmail] = useState('admin@asmblog.ai');
  const [activePlan, setActivePlan] = useState('Pro Marketer Plan');
  const [monthlyQuota, setMonthlyQuota] = useState(200000);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);

  const fetchProfileSettings = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/settings/profile`);
      const data = await res.json();
      if (data.status === 'success') {
        setFirstName(data.first_name || 'John');
        setLastName(data.last_name || 'Doe');
        setEmail(data.email || 'admin@asmblog.ai');
        setActivePlan(data.active_plan || 'Pro Marketer Plan');
        setMonthlyQuota(data.monthly_quota || 200000);
      }
    } catch (e) {
      console.error('Failed to load profile settings', e);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/settings/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email: email,
          active_plan: activePlan,
          monthly_quota: monthlyQuota
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        toast.success('User Profile settings saved successfully!');
        loadStats();
      } else {
        toast.error('Failed to save profile settings.');
      }
    } catch (e: any) {
      toast.error(`Error saving profile: ${e.message}`);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSelectPlan = async (planName: string, quota: number) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/settings/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email: email,
          active_plan: planName,
          monthly_quota: quota
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setActivePlan(planName);
        setMonthlyQuota(quota);
        setShowPlanModal(false);
        toast.success(`Plan successfully upgraded to ${planName}!`);
        loadStats();
      }
    } catch (e: any) {
      toast.error(`Failed to change plan: ${e.message}`);
    }
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Assistant states
  const [assistantAction, setAssistantAction] = useState<string | null>(null);

  const runAssistantAction = (actionType: 'improve' | 'rewrite' | 'expand' | 'humanize') => {
    if (!finalBlog) return;
    setAssistantAction(actionType);

    setTimeout(() => {
      setAssistantAction(null);
      let updatedText = finalBlog;

      if (actionType === 'improve') {
        updatedText = finalBlog.replace(
          /(\bcyber\s+crimes?\b)/gi,
          "**$1**"
        ) + "\n\n### Practical Safeguards Checklist\n- **Precaution 1**: Deploy dual-factor authentication on administrative portals.\n- **Precaution 2**: Set access control lists matching roles strictly.\n- **Precaution 3**: Audit network firewalls monthly.";
      } else if (actionType === 'rewrite') {
        updatedText = "### Re-evaluated Content Strategy\n\n" + finalBlog;
      } else if (actionType === 'expand') {
        updatedText = finalBlog + "\n\n## Extended Guidance: Industry Implementation\n\nUnder current digital standards, organizations failing to protect sensitive user data face significant reputational and compliance risks. Best practices mandate establishing comprehensive security safeguards.";
      } else if (actionType === 'humanize') {
        updatedText = finalBlog
          .replace(/it is important to note that/gi, "observe that")
          .replace(/delve into the details of/gi, "examine")
          .replace(/furthermore/gi, "also");
      }

      setFinalResult({
        final_blog: updatedText,
        titles: titles || undefined,
        structure: structure || undefined,
        metadata: metadata || undefined,
      });
    }, 1200);
  };

  // Prefill state for the AI Writer
  const [writerPrefill, setWriterPrefill] = useState<any>(null);

  // Selected Dashboard Metric
  const [selectedDashboardMetric, setSelectedDashboardMetric] = useState<'blogs' | 'seo' | 'traffic' | 'spend'>('traffic');

  const chartDatasets = {
    blogs: {
      title: "Blogs Generated Count",
      subtitle: "Daily count of generated articles",
      stroke: "#9333ea",
      path: "M0,90 Q15,85 30,70 T60,50 T80,30 T100,15",
      areaPath: "M0,90 Q15,85 30,70 T60,50 T80,30 T100,15 L100,100 L0,100 Z",
      labels: ["Jun 1", "Jun 4", "Jun 8", "Jun 12", "Jun 16"]
    },
    seo: {
      title: "Average SEO optimization score",
      subtitle: "Real-time crawler readiness scores",
      stroke: "#0ea5e9",
      path: "M0,80 Q20,75 40,78 T70,68 T100,60",
      areaPath: "M0,80 Q20,75 40,78 T70,68 T100,60 L100,100 L0,100 Z",
      labels: ["Jun 1", "Jun 4", "Jun 8", "Jun 12", "Jun 16"]
    },
    traffic: {
      title: "Organic Pageviews & Clicks",
      subtitle: "Correlation between output and traffic",
      stroke: "#10b981",
      path: "M0,80 Q10,70 20,75 T40,40 T60,50 T80,20 T100,10",
      areaPath: "M0,80 Q10,70 20,75 T40,40 T60,50 T80,20 T100,10 L100,100 L0,100 Z",
      labels: ["Mar 1", "Mar 8", "Mar 15", "Mar 22", "Mar 29"]
    },
    spend: {
      title: "AI Spend & Token Cost",
      subtitle: "AI generation credit utilization",
      stroke: "#ef4444",
      path: "M0,20 Q15,40 35,45 T70,55 T100,85",
      areaPath: "M0,20 Q15,40 35,45 T70,55 T100,85 L100,100 L0,100 Z",
      labels: ["Jun 1", "Jun 4", "Jun 8", "Jun 12", "Jun 16"]
    }
  };

  // Search queries
  const [searchQuery, setSearchQuery] = useState('');

  // Dashboard Stats
  const [stats, setStats] = useState({
    available_credits: 125400,
    blogs_generated: 1248,
    organic_traffic: '128.4K',
    ai_spend: 842,
    seo_health: 92,
    avg_seo_score: 92,
    recent_activity: [] as any[]
  });

  // Database lists
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [plannerEvents, setPlannerEvents] = useState<PlannerEvent[]>([]);

  // Active module states
  const [keywordQuery, setKeywordQuery] = useState('');
  const [keywordResults, setKeywordResults] = useState<KeywordItem[]>([]);
  const [keywordsLoading, setKeywordsLoading] = useState(false);

  const [imagePrompt, setImagePrompt] = useState('');
  const [generatedImgUrl, setGeneratedImgUrl] = useState('');
  const [imageGenLoading, setImageGenLoading] = useState(false);

  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const [newEventTime, setNewEventTime] = useState('09:00 AM');
  const [newEventType, setNewEventType] = useState('publish');

  const [viewingBlog, setViewingBlog] = useState<BlogItem | null>(null);
  const [viewingBlogContent, setViewingBlogContent] = useState('');

  // Integration States
  const [wpKey, setWpKey] = useState('');
  const [wpConnected, setWpConnected] = useState(false);
  const [bloggerConnected, setBloggerConnected] = useState(false);

  // Invite Team State
  const [teamMembers, setTeamMembers] = useState([
    { name: 'John Doe', email: 'john@asmblog.ai', role: 'Owner', status: 'Active' },
    { name: 'Jane Smith', email: 'jane@asmblog.ai', role: 'Editor', status: 'Active' },
    { name: 'Abdul Mulla', email: 'abdul@asmblog.ai', role: 'Senior Editor', status: 'Active' }
  ]);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Editor');

  // Load stats from backend
  const loadStats = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/dashboard/stats`);
      const data = await res.json();
      if (data.status === 'success') {
        setStats(data);
      }
    } catch (e) {
      console.error('Failed to load dashboard stats', e);
    }
  };

  // Load blogs from backend
  const loadBlogs = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/blogs`);
      const data = await res.json();
      if (data.status === 'success') {
        setBlogs(data.blogs);
      }
    } catch (e) {
      console.error('Failed to load blogs', e);
    }
  };

  // Load templates
  const loadTemplates = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/templates`);
      const data = await res.json();
      if (data.status === 'success') {
        setTemplates(data.templates);
      }
    } catch (e) {
      console.error('Failed to load templates', e);
    }
  };

  // Load planner events
  const loadPlannerEvents = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/planner/events`);
      const data = await res.json();
      if (data.status === 'success') {
        setPlannerEvents(data.events);
      }
    } catch (e) {
      console.error('Failed to load planner events', e);
    }
  };

  // Load media library
  const loadMedia = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/media`);
      const data = await res.json();
      if (data.status === 'success') {
        setMedia(data.media);
      }
    } catch (e) {
      console.error('Failed to load media', e);
    }
  };

  // Initialize and fetch data
  useEffect(() => {
    loadStats();
    loadBlogs();
    loadTemplates();
    loadPlannerEvents();
    loadMedia();
    fetchGithubSettings();
    fetchProfileSettings();
  }, []);

  // Refresh blogs list and stats when generation completes
  useEffect(() => {
    if (finalBlog && !isGenerating) {
      loadBlogs();
      loadStats();
    }
  }, [isGenerating, finalBlog]);

  // Handle template selection
  const handleUseTemplate = (tpl: TemplateItem) => {
    setWriterPrefill({
      topic: `e.g. Guide about ${tpl.name.toLowerCase()}`,
      tone: tpl.tone,
      word_count: tpl.word_count,
      instructions: `Format: ${tpl.description}\nTone: ${tpl.tone}\nWord count requirement: ~${tpl.word_count} words.\nStructure guidelines: clear outline, structured headings, case examples, and key takeaways.`
    });
    setActiveTab('writer');
  };

  // Handle credits refill
  const handleRefillCredits = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/dashboard/refill`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.status === 'success') {
        setStats(prev => ({
          ...prev,
          available_credits: data.available_credits
        }));
        alert(`Successfully refilled 50,000 credits! New Balance: ${data.available_credits.toLocaleString()}`);
      }
    } catch (e) {
      console.error('Failed to refill credits', e);
      alert('Failed to refill credits. Make sure backend is running.');
    }
  };

  // Handle keyword research
  const handleKeywordResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keywordQuery.trim()) return;

    try {
      setKeywordsLoading(true);
      const res = await fetch(`${BACKEND_URL}/api/keywords/research?query=${encodeURIComponent(keywordQuery)}`);
      const data = await res.json();
      if (data.status === 'success') {
        setKeywordResults(data.keywords);
      }
    } catch (e) {
      console.error('Error fetching keyword research', e);
    } finally {
      setKeywordsLoading(false);
    }
  };

  // Handle AI cover image generation
  const handleImageGeneration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePrompt.trim()) return;

    try {
      setImageGenLoading(true);
      const res = await fetch(`${BACKEND_URL}/api/image/generate?prompt=${encodeURIComponent(imagePrompt)}`);
      const data = await res.json();
      if (data.status === 'success') {
        setGeneratedImgUrl(data.image_url);
        loadMedia();
      }
    } catch (e) {
      console.error('Image generation error', e);
    } finally {
      setImageGenLoading(false);
    }
  };

  // Handle adding a scheduled event
  const handleAddPlannerEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim() || !newEventDate) return;

    const eventObj: PlannerEvent = {
      id: `evt-${Date.now()}`,
      title: newEventTitle,
      date: newEventDate,
      time: newEventTime,
      type: newEventType
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/planner/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventObj)
      });
      const data = await res.json();
      if (data.status === 'success') {
        loadPlannerEvents();
        setNewEventTitle('');
        setNewEventDate('');
      }
    } catch (e) {
      console.error('Error adding planner event', e);
    }
  };

  // Handle deleting a blog
  const handleDeleteBlog = async (id: string) => {
    if (!confirm('Are you sure you want to delete this blog?')) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/blogs/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.status === 'success') {
        loadBlogs();
        loadStats();
      }
    } catch (e) {
      console.error('Failed to delete blog', e);
    }
  };

  // Open blog content popup view
  const handleViewBlog = (blog: BlogItem) => {
    setViewingBlog(blog);
    setViewingBlogContent(
      blog.content || `# ${blog.title}\n\n*Topic:* ${blog.topic}\n*SEO Score:* ${blog.seoScore}/100\n*Word Count:* ${blog.wordCount} words\n*Created At:* ${blog.createdAt}\n\n*This draft is saved in your local database.*`
    );
  };

  // Invite member
  const handleInviteMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    setTeamMembers(prev => [
      ...prev,
      { name: inviteName, email: inviteEmail, role: inviteRole, status: 'Pending' }
    ]);
    setInviteName('');
    setInviteEmail('');
  };

  // Search filtering
  const filteredBlogs = blogs.filter(item =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.topic.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground transition-all duration-200">
      {/* Sidebar Navigation */}
      <aside className="w-[280px] h-screen fixed left-0 top-0 border-r border-border bg-card flex flex-col py-6 z-50">
        <div className="px-6 mb-8 flex flex-col gap-2">
          <img src="/logo.png" alt="ASMBlog AI" className="h-10 w-auto object-contain self-start" />
          <div className="pl-1">
            <h1 className="text-sm font-bold text-primary tracking-tight">ASMBlog AI</h1>
            <p className="text-[10px] text-muted-foreground font-medium">Enterprise AI Content</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 space-y-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'dashboard'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('writer')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'writer'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <PenTool className="h-5 w-5" />
            <span>AI Writer</span>
          </button>

          <div className="pt-4 pb-2 px-3">
            <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Marketing</p>
          </div>

          <button
            onClick={() => setActiveTab('templates')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'templates'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <FileText className="h-5 w-5" />
            <span>Templates</span>
          </button>

          <button
            onClick={() => setActiveTab('keywords')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'keywords'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Search className="h-5 w-5" />
            <span>Keyword Research</span>
          </button>

          <button
            onClick={() => setActiveTab('planner')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'planner'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Calendar className="h-5 w-5" />
            <span>Content Planner</span>
          </button>



          <button
            onClick={() => setActiveTab('blogs')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'blogs'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <BookOpen className="h-5 w-5" />
            <span>Blogs Database</span>
          </button>

          <div className="pt-4 pb-2 px-3">
            <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Workspace</p>
          </div>

          <button
            onClick={() => setActiveTab('media')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'media'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <FolderOpen className="h-5 w-5" />
            <span>Media Library</span>
          </button>

          <button
            onClick={() => setActiveTab('integrations')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'integrations'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <GitMerge className="h-5 w-5" />
            <span>Integrations</span>
          </button>

          <button
            onClick={() => setActiveTab('team')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'team'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Users className="h-5 w-5" />
            <span>Team Management</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'analytics'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>Deep Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
              activeTab === 'settings'
                ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Settings className="h-5 w-5" />
            <span>Settings & Profile</span>
          </button>
        </nav>

        <div className="px-6 mt-auto flex flex-col gap-4">
          <div className="border-t border-border pt-4 space-y-1">
            <div className="text-[10px] text-muted-foreground text-center">
              Server API Status: <span className="text-green-500 font-bold">Online</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="ml-[280px] w-[calc(100%-280px)] flex flex-col min-h-screen bg-background">
        <header className="h-[64px] sticky top-0 z-40 w-full flex justify-between items-center px-8 border-b border-border bg-card">
          <div className="flex items-center gap-4">
            <div className="relative w-64 focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 rounded-lg transition-all">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <input
                type="text"
                placeholder="Search blogs..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 bg-muted/50 border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary focus:bg-card transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setWriterPrefill(null);
                setActiveTab('writer');
              }}
              className="h-9 px-4 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Create New
            </button>

            <div className="flex items-center gap-1 border-l border-border pl-4">
              <button className="text-muted-foreground hover:bg-muted rounded-full p-2 relative">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full"></span>
              </button>
              <button className="text-muted-foreground hover:bg-muted rounded-full p-2">
                <HelpCircle className="h-5 w-5" />
              </button>
              <button className="ml-2 w-9 h-9 rounded-full overflow-hidden border border-border hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all">
                <div className="w-full h-full bg-primary/20 flex items-center justify-center font-bold text-sm text-primary">
                  {((firstName.charAt(0) + lastName.charAt(0)).toUpperCase()) || 'JD'}
                </div>
              </button>
            </div>
          </div>
        </header>

        {/* --- MODULE 1: DASHBOARD --- */}
        {activeTab === 'dashboard' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1440px] mx-auto w-full">
            <section className="relative overflow-hidden rounded-xl bg-card border border-border card-elevation-2 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-grid-pattern"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold text-foreground">Welcome Back, {firstName}</h2>
                  <span className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-md border border-primary/20 flex items-center gap-1">
                    <Star className="h-3 w-3 fill-current" /> {activePlan}
                  </span>
                </div>
                <p className="text-muted-foreground text-sm">Here's what's happening with your blog content pipeline today.</p>

                <div className="flex items-center gap-6 mt-6">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      Available Credits
                      <button 
                        onClick={handleRefillCredits}
                        className="px-2 py-0.5 bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold rounded border border-primary/20 transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                        title="Refill Credits (+50k)"
                      >
                        <RefreshCw className="h-2.5 w-2.5" /> Refill
                      </button>
                    </p>
                    <p className="text-xl font-bold text-foreground mt-1">
                      {mounted ? stats.available_credits.toLocaleString() : stats.available_credits.toLocaleString('en-US')} <span className="text-xs text-primary font-medium ml-1">+12k this month</span>
                    </p>
                  </div>
                  <div className="w-px h-10 bg-border"></div>
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Total Blogs Live</p>
                    <p className="text-xl font-bold text-foreground mt-1">
                      {stats.blogs_generated} <span className="text-xs text-primary font-medium ml-1">+{blogs.length - 3} this session</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 shrink-0">
                <button
                  onClick={() => {
                    setWriterPrefill(null);
                    setActiveTab('writer');
                  }}
                  className="h-12 px-6 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-all shadow-md hover:shadow-lg flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  <PenTool className="h-4 w-4" />
                  Generate New Blog
                </button>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              {/* Card 1: Blogs Generated */}
              <div 
                onClick={() => setSelectedDashboardMetric('blogs')}
                className={`bg-card rounded-xl border p-5 card-elevation-2 flex flex-col justify-between h-[120px] transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${
                  selectedDashboardMetric === 'blogs'
                    ? 'border-primary ring-2 ring-primary/20 shadow-[0_0_15px_rgba(147,51,234,0.15)] bg-gradient-to-br from-card to-primary/5'
                    : 'border-border hover:border-border-hover'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Blogs Generated</p>
                    <h3 className="text-2xl font-bold mt-1">{blogs.length}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-semibold">
                    <TrendingUp className="h-3 w-3" /> +18%
                  </div>
                </div>
                <div className="h-8 mt-2">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 30">
                    <path className="text-primary fill-none dash-anim" d="M0,25 Q10,20 20,25 T40,15 T60,20 T80,5 T100,10" stroke="currentColor" strokeLinecap="round" strokeWidth="2"></path>
                  </svg>
                </div>
              </div>

              {/* Card 2: Avg SEO Score */}
              <div 
                onClick={() => setSelectedDashboardMetric('seo')}
                className={`bg-card rounded-xl border p-5 card-elevation-2 flex flex-col justify-between h-[120px] transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${
                  selectedDashboardMetric === 'seo'
                    ? 'border-primary ring-2 ring-primary/20 shadow-[0_0_15px_rgba(147,51,234,0.15)] bg-gradient-to-br from-card to-primary/5'
                    : 'border-border hover:border-border-hover'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Avg SEO Score</p>
                    <h3 className="text-2xl font-bold mt-1">
                      {stats.avg_seo_score}
                      <span className="text-sm font-medium text-muted-foreground">/100</span>
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-semibold">
                    <TrendingUp className="h-3 w-3" /> +6%
                  </div>
                </div>
                <div className="h-8 mt-2">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 30">
                    <path className="text-secondary fill-none dash-anim" d="M0,20 L20,18 L40,15 L60,10 L80,8 L100,5" stroke="currentColor" strokeLinecap="round" strokeWidth="2"></path>
                  </svg>
                </div>
              </div>

              {/* Card 3: Organic Traffic */}
              <div 
                onClick={() => setSelectedDashboardMetric('traffic')}
                className={`bg-card rounded-xl border p-5 card-elevation-2 flex flex-col justify-between h-[120px] transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${
                  selectedDashboardMetric === 'traffic'
                    ? 'border-primary ring-2 ring-primary/20 shadow-[0_0_15px_rgba(147,51,234,0.15)] bg-gradient-to-br from-card to-primary/5'
                    : 'border-border hover:border-border-hover'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Organic Traffic</p>
                    <h3 className="text-2xl font-bold mt-1">{stats.organic_traffic}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-semibold">
                    <TrendingUp className="h-3 w-3" /> +24%
                  </div>
                </div>
                <div className="h-8 mt-2">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 30">
                    <path className="text-primary fill-none dash-anim" d="M0,28 C20,28 30,15 50,20 S80,5 100,2" stroke="currentColor" strokeLinecap="round" strokeWidth="2"></path>
                  </svg>
                </div>
              </div>

              {/* Card 4: AI Spend */}
              <div 
                onClick={() => setSelectedDashboardMetric('spend')}
                className={`bg-card rounded-xl border p-5 card-elevation-2 flex flex-col justify-between h-[120px] transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${
                  selectedDashboardMetric === 'spend'
                    ? 'border-primary ring-2 ring-primary/20 shadow-[0_0_15px_rgba(147,51,234,0.15)] bg-gradient-to-br from-card to-primary/5'
                    : 'border-border hover:border-border-hover'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">AI Spend (Tokens)</p>
                    <h3 className="text-2xl font-bold mt-1">${stats.ai_spend}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-muted text-muted-foreground px-2 py-0.5 rounded text-xs font-semibold">
                    <TrendingDown className="h-3 w-3" /> -12%
                  </div>
                </div>
                <div className="h-8 mt-2 flex items-end gap-1">
                  <div className="w-full bg-primary/20 h-[60%] rounded-t-sm"></div>
                  <div className="w-full bg-primary/45 h-[80%] rounded-t-sm"></div>
                  <div className="w-full bg-primary/60 h-[40%] rounded-t-sm"></div>
                  <div className="w-full bg-primary/80 h-[90%] rounded-t-sm"></div>
                  <div className="w-full bg-primary h-[50%] rounded-t-sm"></div>
                  <div className="w-full bg-secondary h-[30%] rounded-t-sm"></div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col justify-between">
                <div className="flex justify-between items-center border-b border-border pb-4 mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{chartDatasets[selectedDashboardMetric].title}</h3>
                    <p className="text-xs text-muted-foreground">{chartDatasets[selectedDashboardMetric].subtitle}</p>
                  </div>
                  <div className="flex bg-muted p-1 rounded-lg border border-border/50">
                    <button className="px-3 py-1 text-xs font-medium rounded-md text-muted-foreground hover:text-foreground">7d</button>
                    <button className="px-3 py-1 text-xs font-semibold rounded-md bg-card text-foreground shadow-sm border border-border/30">30d</button>
                    <button className="px-3 py-1 text-xs font-medium rounded-md text-muted-foreground hover:text-foreground">90d</button>
                  </div>
                </div>

                <div className="relative h-[240px] w-full flex flex-col justify-end">
                  <div className="absolute inset-0 flex flex-col justify-between">
                    <div className="border-t border-border/40 w-full h-0"></div>
                    <div className="border-t border-border/40 w-full h-0"></div>
                    <div className="border-t border-border/40 w-full h-0"></div>
                    <div className="border-t border-border/40 w-full h-0"></div>
                    <div className="border-t border-border/40 w-full h-0"></div>
                  </div>

                  <svg className="absolute inset-0 h-[220px] w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chartDatasets[selectedDashboardMetric].stroke} stopOpacity="0.4" />
                        <stop offset="100%" stopColor={chartDatasets[selectedDashboardMetric].stroke} stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path className="opacity-40 transition-all duration-500" d={chartDatasets[selectedDashboardMetric].areaPath} fill="url(#chart-grad)"></path>
                    <path className="fill-none dash-anim transition-all duration-500" style={{ color: chartDatasets[selectedDashboardMetric].stroke }} d={chartDatasets[selectedDashboardMetric].path} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                  </svg>

                  <div className="flex justify-between w-full mt-4 text-xs font-semibold text-muted-foreground px-2">
                    {chartDatasets[selectedDashboardMetric].labels.map((lbl, idx) => (
                      <span key={idx}>{lbl}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col h-full">
                <div className="border-b border-border pb-4 mb-4">
                  <h3 className="text-base font-semibold text-foreground">Recent Activity</h3>
                </div>
                <div className="flex-1 overflow-y-auto relative min-h-[200px]">
                  <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border"></div>
                  <ul className="space-y-6 relative z-10">
                    {stats.recent_activity.map((act: any) => (
                      <li key={act.id} className="flex gap-4 relative">
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border-2 border-card mt-0.5">
                          {act.type === 'generate' ? (
                            <Edit className="h-3 w-3 text-primary" />
                          ) : act.type === 'compliance' ? (
                            <CheckCircle2 className="h-3 w-3 text-primary" />
                          ) : (
                            <Layers className="h-3 w-3 text-primary" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">{act.text}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{act.time}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="bg-card rounded-xl border border-border card-elevation-2 overflow-hidden">
              <div className="px-6 py-5 border-b border-border flex justify-between items-center bg-muted/20">
                <h3 className="text-base font-semibold text-foreground">Recent Blogs Saved</h3>
                <button
                  onClick={() => setActiveTab('blogs')}
                  className="text-xs font-bold text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                >
                  View Database <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-muted/30 border-b border-border">
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Title</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">SEO Score</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Words</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Status</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {filteredBlogs.slice(0, 3).map((item, idx) => (
                      <tr key={item.id + idx} className="hover:bg-muted/10 transition-colors">
                        <td className="px-6 py-4 text-sm font-semibold text-foreground truncate max-w-[320px]">
                          {item.title}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                            {item.seoScore}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-muted-foreground">
                          {item.wordCount}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-muted-foreground">{item.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </main>
        )}

        {/* --- MODULE 2: AI WRITER --- */}
        {activeTab === 'writer' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            {/* Center Content Canvas */}
            <main className="flex-1 overflow-y-auto p-8 bg-background">
              <div className="max-w-4xl mx-auto space-y-6">
                <BlogForm prefill={writerPrefill} />
                <WorkflowProgress />
                <BlogDisplay />
              </div>
            </main>

            {/* Right Sticky Sidebar (Tools & Score) */}
            <aside className="w-[380px] bg-card border-l border-border overflow-y-auto hidden lg:block shrink-0">
              <div className="p-6 space-y-8">
                {/* Content Score */}
                <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wider">Content Score</h3>
                  <div className="flex items-center gap-6 mb-6">
                    <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                      {/* SVG Circle for score */}
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" fill="none" r="40" stroke="currentColor" strokeWidth="8" className="text-muted/40 opacity-25"></circle>
                        <circle
                          cx="50"
                          cy="50"
                          fill="none"
                          r="40"
                          stroke="currentColor"
                          strokeWidth="8"
                          strokeDasharray="251"
                          strokeDashoffset={251 - (251 * (finalBlog ? Math.round(((metadata?.seo?.seo_score || 92) + (metadata?.readability?.score || 88) + 91) / 3) : 0)) / 100}
                          className="text-primary transition-all duration-500"
                        ></circle>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-bold text-foreground leading-none">
                          {finalBlog ? Math.round(((metadata?.seo?.seo_score || 92) + (metadata?.readability?.score || 88) + 91) / 3) : 0}
                        </span>
                        <span className="text-[9px] font-bold text-green-600 mt-1">
                          {finalBlog ? 'Excellent' : 'No draft'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {finalBlog ? 'Great! Your content is well-optimized for online publication.' : 'Generate a draft to evaluate SEO score.'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">Score Breakdown</div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-foreground">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className={`h-3.5 w-3.5 ${finalBlog ? 'text-green-600 fill-current' : 'text-muted-foreground/40'}`} /> SEO Score
                        </span>
                        <span>{finalBlog ? `${metadata?.seo?.seo_score || 92}/100` : '—'}</span>
                      </div>
                      <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: finalBlog ? `${metadata?.seo?.seo_score || 92}%` : '0%' }}></div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-foreground">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className={`h-3.5 w-3.5 ${finalBlog ? 'text-green-600 fill-current' : 'text-muted-foreground/40'}`} /> Readability
                        </span>
                        <span>{finalBlog ? `${metadata?.readability?.score || 88}/100` : '—'}</span>
                      </div>
                      <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: finalBlog ? `${metadata?.readability?.score || 88}%` : '0%' }}></div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-foreground">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className={`h-3.5 w-3.5 ${finalBlog ? 'text-green-600 fill-current' : 'text-muted-foreground/40'}`} /> Keyword Coverage
                        </span>
                        <span>{finalBlog ? '91/100' : '—'}</span>
                      </div>
                      <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: finalBlog ? '91%' : '0%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI & Plagiarism Detection */}
                <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-primary" /> AI & Plagiarism Detection
                  </h3>
                  
                  {isScanningPlagiarism ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-3">
                      <Loader2 className="h-8 w-8 text-primary animate-spin" />
                      <p className="text-xs text-muted-foreground animate-pulse">Scanning contents for plagiarism...</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-muted/30 p-2.5 rounded-lg border border-border">
                          <span className="block text-lg font-bold text-green-600 font-sans">
                            {finalBlog ? (plagiarismChecked ? `${100 - plagiarismScore - 6}%` : '92%') : '—'}
                          </span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mt-0.5 leading-none">Human Written</span>
                        </div>
                        <div className="bg-muted/30 p-2.5 rounded-lg border border-border">
                          <span className="block text-lg font-bold text-primary font-sans">
                            {finalBlog ? (plagiarismChecked ? `${plagiarismScore}%` : '2%') : '—'}
                          </span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mt-0.5 leading-none">Plagiarism</span>
                        </div>
                        <div className="bg-muted/30 p-2.5 rounded-lg border border-border">
                          <span className="block text-lg font-bold text-yellow-600 font-sans">
                            {finalBlog ? '6%' : '—'}
                          </span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mt-0.5 leading-none">AI Prob</span>
                        </div>
                      </div>

                      <div className="text-[10px] text-muted-foreground leading-relaxed">
                        {finalBlog 
                          ? (plagiarismChecked && plagiarismScore > 0 
                            ? 'Plagiarism scan complete! Originality and matching rates computed.'
                            : 'This document shows exceptional human originality characteristics and is ready to publish.') 
                          : 'Scan your draft to retrieve originality and uniqueness reports.'}
                      </div>

                      <button
                        type="button"
                        onClick={triggerPlagiarismScan}
                        disabled={!finalBlog || isScanningPlagiarism}
                        className="w-full py-2 bg-primary/15 hover:bg-primary/25 text-primary rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                      >
                        {plagiarismChecked ? 'Rescan Content' : 'Scan for Plagiarism'}
                      </button>
                    </div>
                  )}
                </div>

                {/* AI Assistant */}
                <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-primary mb-4 flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" /> AI Assistant
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => runAssistantAction('improve')}
                      disabled={!finalBlog || !!assistantAction}
                      className="flex items-center gap-2 p-2.5 border border-border hover:border-primary hover:bg-primary/5 rounded-lg text-left transition-all disabled:opacity-50"
                    >
                      {assistantAction === 'improve' ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      ) : (
                        <Edit className="h-4 w-4 text-primary" />
                      )}
                      <span className="text-xs font-bold text-foreground leading-tight">Improve Writing</span>
                    </button>

                    <button
                      onClick={() => runAssistantAction('rewrite')}
                      disabled={!finalBlog || !!assistantAction}
                      className="flex items-center gap-2 p-2.5 border border-border hover:border-primary hover:bg-primary/5 rounded-lg text-left transition-all disabled:opacity-50"
                    >
                      {assistantAction === 'rewrite' ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      ) : (
                        <RefreshCw className="h-4 w-4 text-primary" />
                      )}
                      <span className="text-xs font-bold text-foreground leading-tight">Rewrite Intro</span>
                    </button>

                    <button
                      onClick={() => runAssistantAction('expand')}
                      disabled={!finalBlog || !!assistantAction}
                      className="flex items-center gap-2 p-2.5 border border-border hover:border-primary hover:bg-primary/5 rounded-lg text-left transition-all disabled:opacity-50"
                    >
                      {assistantAction === 'expand' ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      ) : (
                        <Maximize2 className="h-4 w-4 text-primary" />
                      )}
                      <span className="text-xs font-bold text-foreground leading-tight">Expand Section</span>
                    </button>

                    <button
                      onClick={() => runAssistantAction('humanize')}
                      disabled={!finalBlog || !!assistantAction}
                      className="flex items-center gap-2 p-2.5 border border-border hover:border-primary hover:bg-primary/5 rounded-lg text-left transition-all disabled:opacity-50"
                    >
                      {assistantAction === 'humanize' ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      ) : (
                        <Sparkles className="h-4 w-4 text-primary" />
                      )}
                      <span className="text-xs font-bold text-foreground leading-tight">Humanize Text</span>
                    </button>
                  </div>
                  {assistantAction && (
                    <p className="text-[10px] text-primary font-semibold mt-3 flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Optimizing article draft...
                    </p>
                  )}
                </div>

                {/* SEO Suggestions */}
                <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wider">SEO Suggestions</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className={`h-4 w-4 mt-0.5 shrink-0 ${finalBlog ? 'text-green-600 fill-current' : 'text-muted-foreground/35'}`} />
                      <span className="text-xs text-muted-foreground">Include primary keyword in introduction</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className={`h-4 w-4 mt-0.5 shrink-0 ${finalBlog ? 'text-green-600 fill-current' : 'text-muted-foreground/35'}`} />
                      <span className="text-xs text-muted-foreground">Add internal links</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <AlertTriangle className={`h-4 w-4 mt-0.5 shrink-0 ${finalBlog ? 'text-amber-500' : 'text-muted-foreground/35'}`} />
                      <span className="text-xs text-muted-foreground">Add image alt text for SEO indexing</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Info className={`h-4 w-4 mt-0.5 shrink-0 ${finalBlog ? 'text-primary' : 'text-muted-foreground/35'}`} />
                      <span className="text-xs text-muted-foreground">Improve readability with active verbs</span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* --- MODULE 3: TEMPLATES --- */}
        {activeTab === 'templates' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1200px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">AI Blog Templates</h2>
            <p className="text-sm text-muted-foreground">Select a baseline template optimized for your needs.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {templates.map(tpl => (
                <div key={tpl.id} className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      {tpl.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-2">{tpl.description}</p>
                    <div className="flex gap-4 mt-4 text-xs font-semibold text-muted-foreground">
                      <span>Target: ~{tpl.word_count} words</span>
                      <span className="capitalize">Tone: {tpl.tone}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleUseTemplate(tpl)}
                    className="mt-6 w-full py-2 bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                  >
                    <span>Use Template</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </main>
        )}

        {/* --- MODULE 4: KEYWORD RESEARCH --- */}
        {activeTab === 'keywords' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1200px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Keyword Research</h2>
            <p className="text-sm text-muted-foreground">Retrieve related keyword search volume and keyword difficulty from the backend.</p>

            <form onSubmit={handleKeywordResearch} className="flex gap-2 max-w-xl mt-6">
              <input
                type="text"
                placeholder="Enter root keyword (e.g. cyber law, rent agreement)..."
                value={keywordQuery}
                onChange={e => setKeywordQuery(e.target.value)}
                className="flex-1 h-10 px-4 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary focus:bg-card"
              />
              <button
                type="submit"
                disabled={keywordsLoading}
                className="px-6 h-10 bg-primary text-primary-foreground font-semibold rounded-lg text-sm hover:bg-primary/95 transition-all flex items-center gap-2"
              >
                {keywordsLoading ? 'Analyzing...' : 'Research'}
              </button>
            </form>

            {keywordResults.length > 0 ? (
              <div className="bg-card border border-border rounded-xl card-elevation-2 overflow-hidden mt-6">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-muted/30 border-b border-border">
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Keyword</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground text-right uppercase">Search Volume</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground text-right uppercase">Difficulty (KD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 text-sm">
                    {keywordResults.map((kw, idx) => (
                      <tr key={idx} className="hover:bg-muted/10">
                        <td className="px-6 py-4 font-semibold text-foreground">{kw.keyword}</td>
                        <td className="px-6 py-4 text-right text-muted-foreground font-medium">{kw.volume}</td>
                        <td className="px-6 py-4 text-right">
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${
                            kw.kd < 30 ? 'bg-green-100 text-green-700' : kw.kd < 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                          }`}>
                            {kw.kd}/100
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-8 space-y-4">
                <h3 className="text-base font-semibold text-foreground">Trending Keywords</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { keyword: "SaaS Marketing Strategy", volume: "18.5K", kd: 35 },
                    { keyword: "AI Content Generation", volume: "24.1K", kd: 58 },
                    { keyword: "Next.js 14 SEO Tips", volume: "8.9K", kd: 28 },
                    { keyword: "Generative AI Legal Ethics", volume: "3.2K", kd: 45 },
                    { keyword: "Blogging for Lead Gen", volume: "12.0K", kd: 42 },
                    { keyword: "Headless CMS Comparison", volume: "6.8K", kd: 31 }
                  ].map((kw, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => {
                        setKeywordQuery(kw.keyword);
                        setKeywordResults([
                          { keyword: kw.keyword, volume: kw.volume, kd: kw.kd },
                          { keyword: `${kw.keyword} templates`, volume: "1.2K", kd: Math.max(10, kw.kd - 15) },
                          { keyword: `how to write ${kw.keyword}`, volume: "800", kd: Math.max(10, kw.kd - 20) },
                          { keyword: `best ${kw.keyword} guides`, volume: "450", kd: Math.max(10, kw.kd - 5) },
                          { keyword: `${kw.keyword} checklist`, volume: "300", kd: Math.max(10, kw.kd - 10) }
                        ]);
                      }}
                      className="bg-card border border-border hover:border-primary/50 hover:bg-primary/5 rounded-xl p-4 transition-all cursor-pointer flex justify-between items-center group card-elevation-1"
                    >
                      <div>
                        <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">{kw.keyword}</p>
                        <p className="text-xs text-muted-foreground mt-1">Volume: {kw.volume}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        kw.kd < 30 ? 'bg-green-100 text-green-700' : kw.kd < 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                      }`}>
                        KD {kw.kd}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        )}

        {/* --- MODULE 5: CONTENT PLANNER --- */}
        {activeTab === 'planner' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1200px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Content Planner</h2>
            <p className="text-sm text-muted-foreground">Manage your editorial publishing calendar.</p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
              {/* Event Planner Calendar list */}
              <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-primary" /> Scheduled Publications
                </h3>
                <div className="space-y-4">
                  {plannerEvents.map(evt => (
                    <div key={evt.id} className="flex justify-between items-center p-4 rounded-lg bg-muted/30 border border-border">
                      <div>
                        <p className="font-semibold text-foreground">{evt.title}</p>
                        <div className="flex gap-4 mt-1 text-xs text-muted-foreground font-medium">
                          <span>Date: {evt.date}</span>
                          <span>Time: {evt.time}</span>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        evt.type === 'publish' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {evt.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Schedule New form */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 h-fit">
                <h3 className="font-bold text-base mb-4">Schedule Draft</h3>
                <form onSubmit={handleAddPlannerEvent} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase">Blog Title</label>
                    <input
                      type="text"
                      required
                      value={newEventTitle}
                      onChange={e => setNewEventTitle(e.target.value)}
                      placeholder="e.g. Cyber Crime IT Act Guide"
                      className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary focus:bg-card"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase">Publish Date</label>
                    <input
                      type="date"
                      required
                      value={newEventDate}
                      onChange={e => setNewEventDate(e.target.value)}
                      className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none"
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      className="w-full h-10 bg-primary text-primary-foreground font-bold text-sm rounded-lg hover:bg-primary/95 transition-colors"
                    >
                      Add to Calendar
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </main>
        )}



        {/* --- MODULE 7: SAVED BLOGS DATABASE --- */}
        {activeTab === 'blogs' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1440px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Blogs Database</h2>
            <p className="text-sm text-muted-foreground">Manage and view all your saved blog drafts.</p>

            <div className="bg-card border border-border rounded-xl card-elevation-2 overflow-hidden mt-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-muted/30 border-b border-border">
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Title</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">SEO Score</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Words</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Status</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Date</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground text-right uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 text-sm">
                    {filteredBlogs.map(blog => (
                      <tr key={blog.id} className="hover:bg-muted/10 group">
                        <td className="px-6 py-4 font-semibold text-foreground truncate max-w-[320px]">{blog.title}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                            {blog.seoScore}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-muted-foreground">{blog.wordCount}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            {blog.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-muted-foreground">{blog.createdAt}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleViewBlog(blog)}
                              className="p-1.5 text-muted-foreground hover:text-primary transition-colors"
                              title="View Article"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteBlog(blog.id)}
                              className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                              title="Delete Article"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Blog Viewer popup */}
            {viewingBlog && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <div className="bg-card border border-border rounded-xl p-6 max-w-3xl w-full max-h-[80vh] overflow-y-auto shadow-xl flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
                      <h3 className="text-xl font-bold text-foreground">{viewingBlog.title}</h3>
                      <button onClick={() => setViewingBlog(null)} className="text-muted-foreground hover:text-foreground text-sm font-semibold">
                        Close
                      </button>
                    </div>
                    <div className="prose prose-sm max-w-none text-foreground/90 font-sans leading-relaxed tracking-normal max-h-[50vh] overflow-y-auto pr-2">
                      {parseBlogMarkdownBlocks(viewingBlogContent)}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-6 pt-4 border-t border-border">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(viewingBlogContent);
                        alert('Copied to clipboard');
                      }}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-xs font-bold"
                    >
                      Copy Draft
                    </button>
                    <button onClick={() => setViewingBlog(null)} className="px-4 py-2 border border-border rounded-md text-xs font-bold text-foreground">
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        )}

        {/* --- MODULE 8: MEDIA LIBRARY --- */}
        {activeTab === 'media' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1440px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Media Library</h2>
            <p className="text-sm text-muted-foreground">Gallery of cover graphics generated by your session.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
              {media.map(item => (
                <div key={item.id} className="bg-card border border-border rounded-xl overflow-hidden shadow-sm card-elevation-2">
                  <div className="aspect-video overflow-hidden border-b border-border bg-muted">
                    <img src={item.image_url} alt={item.topic} className="w-full h-full object-cover hover:scale-105 transition-all duration-300" />
                  </div>
                  <div className="p-4">
                    <p className="font-semibold text-sm text-foreground truncate">{item.topic}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Created: {item.createdAt}</p>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(item.image_url);
                        alert('Image link copied!');
                      }}
                      className="mt-3 w-full py-1.5 border border-border hover:bg-muted text-xs font-bold rounded-md transition-colors"
                    >
                      Copy URL
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </main>
        )}

        {/* --- MODULE 9: INTEGRATIONS --- */}
        {activeTab === 'integrations' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1000px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">API Integrations</h2>
            <p className="text-sm text-muted-foreground">Manage your credentials to sync directly with blogging platforms.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              {/* WordPress Integration Card */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                      <GitMerge className="h-5 w-5 text-[#21759b]" /> WordPress Sync
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      wpConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {wpConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Publish drafts instantly as WordPress posts.</p>
                  
                  <div className="mt-4">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">WordPress REST API URL</label>
                    <input
                      type="text"
                      placeholder="https://yourblog.com/wp-json"
                      className="w-full mt-1.5 h-9 px-3 bg-muted border border-border rounded-md text-xs text-foreground outline-none"
                    />
                  </div>
                  <div className="mt-3">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Application Password Key</label>
                    <input
                      type="password"
                      placeholder="xxxx xxxx xxxx xxxx"
                      value={wpKey}
                      onChange={e => setWpKey(e.target.value)}
                      className="w-full mt-1.5 h-9 px-3 bg-muted border border-border rounded-md text-xs text-foreground outline-none"
                    />
                  </div>
                </div>

                <button
                  onClick={() => setWpConnected(prev => !prev)}
                  className="mt-6 w-full py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg"
                >
                  {wpConnected ? 'Disconnect Platform' : 'Connect WordPress'}
                </button>
              </div>

              {/* Blogger Integration Card */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                      <GitMerge className="h-5 w-5 text-[#f57c00]" /> Google Blogger Sync
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      bloggerConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {bloggerConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Publish drafts straight to your Google Blogger account.</p>
                </div>

                <button
                  onClick={() => setBloggerConnected(prev => !prev)}
                  className="mt-6 w-full py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg"
                >
                  {bloggerConnected ? 'Disconnect Platform' : 'Authenticate Blogger'}
                </button>
              </div>

              {/* GitHub Auto-Publish Pipeline Card */}
              <form onSubmit={handleSaveGithubSettings} className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                      <GitBranch className="h-5 w-5 text-[#24292e]" /> GitHub Publishing
                    </h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      githubToken && githubRepo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {githubToken && githubRepo ? 'Active' : 'Unconfigured'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 font-medium">Publish drafts directly to your Git repository to trigger build deployments.</p>
                  
                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Personal Access Token (PAT)</label>
                      <input
                        type="password"
                        required
                        placeholder="ghp_xxxxxxxxxxxx"
                        value={githubToken}
                        onChange={e => setGithubToken(e.target.value)}
                        className="w-full mt-1.5 h-9 px-3 bg-muted border border-border rounded-md text-xs text-foreground outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">Repository (owner/name)</label>
                      <input
                        type="text"
                        required
                        placeholder="username/my-blog-repo"
                        value={githubRepo}
                        onChange={e => setGithubRepo(e.target.value)}
                        className="w-full mt-1.5 h-9 px-3 bg-muted border border-border rounded-md text-xs text-foreground outline-none focus:border-primary"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-muted-foreground uppercase">Branch</label>
                        <input
                          type="text"
                          required
                          placeholder="main"
                          value={githubBranch}
                          onChange={e => setGithubBranch(e.target.value)}
                          className="w-full mt-1.5 h-9 px-3 bg-muted border border-border rounded-md text-xs text-foreground outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-muted-foreground uppercase">Folder Path</label>
                        <input
                          type="text"
                          required
                          placeholder="content/posts/"
                          value={githubPath}
                          onChange={e => setGithubPath(e.target.value)}
                          className="w-full mt-1.5 h-9 px-3 bg-muted border border-border rounded-md text-xs text-foreground outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={githubLoading}
                  className="mt-6 w-full py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/95 transition-all disabled:opacity-50"
                >
                  {githubLoading ? 'Saving...' : 'Save GitHub Configuration'}
                </button>
              </form>
            </div>
          </main>
        )}

        {/* --- MODULE 10: TEAM --- */}
        {activeTab === 'team' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1200px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Team Management</h2>
            <p className="text-sm text-muted-foreground">Manage workspace roles and team collaborations.</p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
              {/* Member table */}
              <div className="lg:col-span-2 bg-card border border-border rounded-xl card-elevation-2 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-muted/30 border-b border-border">
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Member</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Role</th>
                      <th className="px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 text-sm">
                    {teamMembers.map((member, idx) => (
                      <tr key={idx} className="hover:bg-muted/10">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-muted-foreground">{member.role}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                            member.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {member.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Invite Form */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 h-fit">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-primary" /> Invite Colleague
                </h3>
                <form onSubmit={handleInviteMember} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Full Name</label>
                    <input
                      type="text"
                      required
                      value={inviteName}
                      onChange={e => setInviteName(e.target.value)}
                      placeholder="e.g. Adv. Riya Sen"
                      className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={e => setInviteEmail(e.target.value)}
                      placeholder="riya@asmblog.ai"
                      className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Workspace Role</label>
                    <select
                      value={inviteRole}
                      onChange={e => setInviteRole(e.target.value)}
                      className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none"
                    >
                      <option value="Editor">Editor</option>
                      <option value="Viewer">Viewer</option>
                      <option value="Legal Advisor">Legal Advisor</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full h-10 bg-primary text-primary-foreground font-bold text-sm rounded-lg hover:bg-primary/95 transition-colors"
                  >
                    Send Invitation
                  </button>
                </form>
              </div>
            </div>
          </main>
        )}

        {/* --- MODULE 11: DEEP ANALYTICS --- */}
        {activeTab === 'analytics' && (() => {
          const avgSeoScore = blogs.length
            ? Math.round(blogs.reduce((acc, curr) => acc + curr.seoScore, 0) / blogs.length)
            : 91;

          const excellentCount = blogs.filter(b => b.seoScore >= 90).length;
          const goodCount = blogs.filter(b => b.seoScore >= 80 && b.seoScore < 90).length;
          const needsWorkCount = blogs.filter(b => b.seoScore < 80).length;

          return (
            <main className="flex-1 p-8 space-y-8 max-w-[1440px] mx-auto w-full scroll-smooth overflow-y-auto">
              {/* Header Section */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-border">
                <div>
                  <h2 className="text-3xl font-extrabold text-foreground tracking-tight">Analytics Intelligence</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Team performance, publishing channels, client success and SEO insights.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button className="px-4 py-2 text-xs font-semibold border border-border bg-card text-foreground rounded-lg hover:bg-muted transition-colors flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Last 30 Days
                  </button>
                  <button 
                    onClick={() => {
                      toast.success("Executive PDF report generated and downloaded.");
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    Generate Executive Report
                  </button>
                </div>
              </div>

              {/* Section 1: Executive Overview KPIs */}
              <section className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <h3 className="text-xl font-bold text-foreground">Executive Overview</h3>
                    <p className="text-xs text-muted-foreground">Key performance metrics vs. previous period</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Organic Traffic */}
                  <div className="bg-card rounded-xl p-6 border border-border card-elevation-2 relative overflow-hidden group flex flex-col justify-between h-[160px] transition-all hover:scale-[1.01]">
                    <div className="flex justify-between items-start z-10">
                      <div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Organic Traffic</p>
                        <h4 className="text-3xl font-extrabold text-foreground mt-2">142.5k</h4>
                      </div>
                      <span className="p-2 bg-primary/10 rounded-lg text-primary">
                        <TrendingUp className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-auto z-10">
                      <span className="text-xs font-bold text-green-600 flex items-center gap-0.5">
                        <ArrowUpRight className="h-4 w-4" /> +12.4%
                      </span>
                      <span className="text-xs text-muted-foreground">vs last month</span>
                    </div>
                    {/* Sparkline SVG */}
                    <div className="absolute bottom-0 left-0 w-full h-1/2 opacity-25 group-hover:opacity-40 transition-opacity pointer-events-none">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                        <path className="text-primary fill-current" d="M0,100 L0,80 L20,60 L40,70 L60,30 L80,40 L100,10 L100,100 Z"></path>
                        <path className="text-primary stroke-current" d="M0,80 L20,60 L40,70 L60,30 L80,40 L100,10" fill="none" strokeWidth="2"></path>
                      </svg>
                    </div>
                  </div>

                  {/* Total Clicks */}
                  <div className="bg-card rounded-xl p-6 border border-border card-elevation-2 relative overflow-hidden group flex flex-col justify-between h-[160px] transition-all hover:scale-[1.01]">
                    <div className="flex justify-between items-start z-10">
                      <div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Clicks</p>
                        <h4 className="text-3xl font-extrabold text-foreground mt-2">84.2k</h4>
                      </div>
                      <span className="p-2 bg-primary/10 rounded-lg text-primary">
                        <MousePointerClick className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-auto z-10">
                      <span className="text-xs font-bold text-green-600 flex items-center gap-0.5">
                        <ArrowUpRight className="h-4 w-4" /> +8.1%
                      </span>
                      <span className="text-xs text-muted-foreground">vs last month</span>
                    </div>
                    {/* Sparkline SVG */}
                    <div className="absolute bottom-0 left-0 w-full h-1/2 opacity-25 group-hover:opacity-40 transition-opacity pointer-events-none">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                        <path className="text-primary fill-current" d="M0,100 L0,90 L20,70 L40,80 L60,40 L80,30 L100,20 L100,100 Z"></path>
                        <path className="text-primary stroke-current" d="M0,90 L20,70 L40,80 L60,40 L80,30 L100,20" fill="none" strokeWidth="2"></path>
                      </svg>
                    </div>
                  </div>

                  {/* Impressions */}
                  <div className="bg-card rounded-xl p-6 border border-border card-elevation-2 relative overflow-hidden group flex flex-col justify-between h-[160px] transition-all hover:scale-[1.01]">
                    <div className="flex justify-between items-start z-10">
                      <div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Impressions</p>
                        <h4 className="text-3xl font-extrabold text-foreground mt-2">1.2M</h4>
                      </div>
                      <span className="p-2 bg-primary/10 rounded-lg text-primary">
                        <Eye className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-auto z-10">
                      <span className="text-xs font-bold text-green-600 flex items-center gap-0.5">
                        <ArrowUpRight className="h-4 w-4" /> +24.5%
                      </span>
                      <span className="text-xs text-muted-foreground">vs last month</span>
                    </div>
                    {/* Sparkline SVG */}
                    <div className="absolute bottom-0 left-0 w-full h-1/2 opacity-25 group-hover:opacity-40 transition-opacity pointer-events-none">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                        <path className="text-primary fill-current" d="M0,100 L0,60 L20,70 L40,40 L60,50 L80,20 L100,10 L100,100 Z"></path>
                        <path className="text-primary stroke-current" d="M0,60 L20,70 L40,40 L60,50 L80,20 L100,10" fill="none" strokeWidth="2"></path>
                      </svg>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 2: Traffic & SEO Health */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Traffic Overview Chart */}
                <div className="lg:col-span-8 bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col h-[400px]">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-foreground">Traffic Overview</h3>
                      <p className="text-xs text-muted-foreground">Organic vs Direct monthly sessions</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-primary"></div>
                        <span className="text-xs text-muted-foreground font-medium">Organic</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                        <span className="text-xs text-muted-foreground font-medium">Direct</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-1 relative w-full rounded-lg overflow-hidden border border-border/20 bg-muted/10 p-4">
                    <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 300">
                      {/* Grid Lines */}
                      <line x1="0" y1="50" x2="1000" y2="50" stroke="var(--border)" strokeWidth="0.5" strokeOpacity="0.3" />
                      <line x1="0" y1="125" x2="1000" y2="125" stroke="var(--border)" strokeWidth="0.5" strokeOpacity="0.3" />
                      <line x1="0" y1="200" x2="1000" y2="200" stroke="var(--border)" strokeWidth="0.5" strokeOpacity="0.3" />
                      <line x1="0" y1="275" x2="1000" y2="275" stroke="var(--border)" strokeWidth="0.5" strokeOpacity="0.3" />
                      
                      {/* Gradients */}
                      <defs>
                        <linearGradient id="organicGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                          <stop offset="0%" stopColor="#5441dc" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#5441dc" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="directGrad" x1="0%" x2="0%" y1="0%" y2="100%">
                          <stop offset="0%" stopColor="#34d399" stopOpacity="0.15" />
                          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {/* Area Paths */}
                      <path d="M0,250 C100,200 200,260 300,160 C400,90 500,210 600,110 C700,30 800,140 900,60 L1000,90 L1000,300 L0,300 Z" fill="url(#organicGrad)"></path>
                      <path d="M0,270 C150,250 250,280 350,220 C450,150 550,240 650,170 C750,100 850,180 950,110 L1000,130 L1000,300 L0,300 Z" fill="url(#directGrad)"></path>

                      {/* Line Paths */}
                      <path d="M0,250 C100,200 200,260 300,160 C400,90 500,210 600,110 C700,30 800,140 900,60 L1000,90" fill="none" stroke="#5441dc" strokeWidth="3"></path>
                      <path d="M0,270 C150,250 250,280 350,220 C450,150 550,240 650,170 C750,100 850,180 950,110 L1000,130" fill="none" stroke="#34d399" strokeDasharray="5,5" strokeWidth="2.5"></path>
                    </svg>
                  </div>
                </div>

                {/* Overall SEO Health Card */}
                <div className="lg:col-span-4 bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col justify-between h-[400px]">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Overall SEO Health</h3>
                    <p className="text-xs text-muted-foreground">Aggregated optimization status</p>
                  </div>

                  <div className="flex items-center justify-center my-4">
                    <div className="relative w-32 h-32 flex items-center justify-center">
                      {/* SVG Gauge */}
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="64" cy="64" r="50" stroke="var(--border)" strokeWidth="8" strokeOpacity="0.2" fill="transparent" />
                        <circle 
                          cx="64" 
                          cy="64" 
                          r="50" 
                          stroke="#22c55e" 
                          strokeWidth="8" 
                          fill="transparent" 
                          strokeDasharray={2 * Math.PI * 50} 
                          strokeDashoffset={2 * Math.PI * 50 * (1 - avgSeoScore / 100)} 
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-3xl font-extrabold text-foreground">{avgSeoScore}</span>
                        <span className="text-[10px] font-bold text-green-500 uppercase">
                          {avgSeoScore >= 90 ? 'Excellent' : avgSeoScore >= 80 ? 'Good' : 'Needs Work'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-semibold text-muted-foreground">Keyword Coverage</span>
                        <span className="text-xs font-bold text-foreground">88%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5">
                        <div className="bg-primary h-1.5 rounded-full" style={{ width: '88%' }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-semibold text-muted-foreground">Readability</span>
                        <span className="text-xs font-bold text-foreground">94%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5">
                        <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '94%' }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-semibold text-muted-foreground">Internal Linking</span>
                        <span className="text-xs font-bold text-foreground">76%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5">
                        <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: '76%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 3: Content Intelligence */}
              <section className="space-y-4">
                <h3 className="text-xl font-bold text-foreground">Content Intelligence</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Top Performing Card */}
                  <div className="col-span-1 md:col-span-2 bg-primary text-primary-foreground rounded-xl p-6 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                    <div className="absolute right-0 top-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
                    <div className="z-10">
                      <span className="px-2.5 py-1 bg-white/20 rounded-full text-xs font-semibold inline-block mb-3">
                        Top Performing
                      </span>
                      <h4 className="text-2xl font-bold tracking-tight">AI Tools For Lawyers: 2024 Guide</h4>
                      <p className="text-sm text-primary-foreground/80 mt-2 max-w-lg leading-relaxed">
                        This cornerstone content continues to drive highly qualified leads and dominates search engine results page (SERP) positions.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 z-10 border-t border-white/20 pt-4 mt-6">
                      <div>
                        <p className="text-[10px] text-primary-foreground/70 uppercase font-bold">Traffic</p>
                        <p className="text-lg font-bold">12,400</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-primary-foreground/70 uppercase font-bold">Leads</p>
                        <p className="text-lg font-bold">48</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-primary-foreground/70 uppercase font-bold">ROI</p>
                        <p className="text-lg font-bold text-emerald-300">320%</p>
                      </div>
                    </div>
                  </div>

                  {/* Rising Star Card */}
                  <div className="bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="px-2 py-0.5 bg-muted text-muted-foreground rounded text-xs font-semibold">
                          Rising Star
                        </span>
                        <Zap className="h-5 w-5 text-primary fill-current" />
                      </div>
                      <h5 className="text-base font-bold text-foreground line-clamp-2">
                        Contract Review Automation ROI
                      </h5>
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        Rapid growth in traffic and user session depth over the past week.
                      </p>
                    </div>
                    <div className="space-y-2.5 border-t border-border/30 pt-4 mt-6">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-xs text-muted-foreground">Traffic</span>
                        <span className="font-semibold text-foreground">
                          3,240 <span className="text-green-500 font-bold ml-1">↑42%</span>
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-xs text-muted-foreground">Leads</span>
                        <span className="font-semibold text-foreground">12</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 4: Keyword Intelligence */}
              <section className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-foreground">Keyword Intelligence</h3>
                  <p className="text-xs text-muted-foreground">Real-time keyword ranks and search intent difficulty</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Keyword Card 1 */}
                  <div className="bg-card rounded-xl p-6 border border-border card-elevation-2 flex flex-col justify-between relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-base font-bold text-foreground">AI Contract Review</h4>
                        <span className="text-xs font-semibold text-green-500 flex items-center mt-1 gap-0.5">
                          <ArrowUp className="h-3.5 w-3.5" /> +3 positions
                        </span>
                      </div>
                      <div className="bg-primary/10 text-primary px-2.5 py-1 rounded-lg font-extrabold text-base">
                        #1
                      </div>
                    </div>
                    <div className="h-12 my-2 opacity-30">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                        <path className="text-primary fill-none stroke-current" d="M0,35 L20,38 L40,20 L60,25 L80,10 L100,5" strokeWidth="2.5"></path>
                      </svg>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/30 text-xs">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Volume</p>
                        <p className="font-bold text-foreground mt-0.5">12.5k</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                        <p className="font-bold text-foreground mt-0.5">2.4k</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Difficulty</p>
                        <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                          <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: '65%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Keyword Card 2 */}
                  <div className="bg-card rounded-xl p-6 border border-border card-elevation-2 flex flex-col justify-between relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-base font-bold text-foreground">AI Tools For Lawyers</h4>
                        <span className="text-xs font-semibold text-green-500 flex items-center mt-1 gap-0.5">
                          <ArrowUp className="h-3.5 w-3.5" /> +1 position
                        </span>
                      </div>
                      <div className="bg-primary/10 text-primary px-2.5 py-1 rounded-lg font-extrabold text-base">
                        #3
                      </div>
                    </div>
                    <div className="h-12 my-2 opacity-30">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                        <path className="text-primary fill-none stroke-current" d="M0,35 L20,30 L40,32 L60,20 L80,15 L100,12" strokeWidth="2.5"></path>
                      </svg>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/30 text-xs">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Volume</p>
                        <p className="font-bold text-foreground mt-0.5">8.2k</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                        <p className="font-bold text-foreground mt-0.5">1.1k</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Difficulty</p>
                        <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '42%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Keyword Card 3 */}
                  <div className="bg-card rounded-xl p-6 border border-border card-elevation-2 flex flex-col justify-between relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-base font-bold text-foreground">Legal AI Software</h4>
                        <span className="text-xs font-semibold text-green-500 flex items-center mt-1 gap-0.5">
                          <ArrowUp className="h-3.5 w-3.5" /> +5 positions
                        </span>
                      </div>
                      <div className="bg-primary/10 text-primary px-2.5 py-1 rounded-lg font-extrabold text-base">
                        #7
                      </div>
                    </div>
                    <div className="h-12 my-2 opacity-30">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                        <path className="text-primary fill-none stroke-current" d="M0,38 L20,35 L40,30 L60,28 L80,20 L100,15" strokeWidth="2.5"></path>
                      </svg>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/30 text-xs">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Volume</p>
                        <p className="font-bold text-foreground mt-0.5">15.4k</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                        <p className="font-bold text-foreground mt-0.5">850</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Difficulty</p>
                        <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                          <div className="bg-destructive h-1.5 rounded-full" style={{ width: '82%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 5: Conversion Funnel */}
              <section className="space-y-4">
                <h3 className="text-xl font-bold text-foreground">Conversion Funnel</h3>
                <div className="bg-card rounded-xl border border-border card-elevation-2 p-8">
                  <div className="flex flex-col md:flex-row items-center justify-between w-full relative">
                    {/* Connecting Line Background */}
                    <div className="hidden md:block absolute top-1/2 left-0 w-full h-1 bg-muted -translate-y-1/2 z-0"></div>
                    
                    {/* Funnel Step 1 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto mb-6 md:mb-0">
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-3 border-4 border-card shadow-sm">
                        <Eye className="h-7 w-7 text-primary" />
                      </div>
                      <h5 className="text-lg font-bold text-foreground text-center">1.2M</h5>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Impressions</p>
                    </div>

                    <div className="text-primary font-semibold text-xs bg-primary/10 px-3 py-1 rounded-full z-10 hidden md:block border border-card shadow-sm">
                      7% CTR
                    </div>

                    {/* Funnel Step 2 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto mb-6 md:mb-0">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-3 border-4 border-card shadow-sm">
                        <MousePointerClick className="h-7 w-7 text-primary" />
                      </div>
                      <h5 className="text-lg font-bold text-foreground text-center">84.2k</h5>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Clicks</p>
                    </div>

                    <div className="text-primary font-semibold text-xs bg-primary/10 px-3 py-1 rounded-full z-10 hidden md:block border border-card shadow-sm">
                      45% Bounce
                    </div>

                    {/* Funnel Step 3 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto mb-6 md:mb-0">
                      <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-3 border-4 border-card shadow-sm">
                        <Users className="h-7 w-7 text-primary" />
                      </div>
                      <h5 className="text-lg font-bold text-foreground text-center">46.3k</h5>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Visitors</p>
                    </div>

                    <div className="text-primary font-semibold text-xs bg-primary/10 px-3 py-1 rounded-full z-10 hidden md:block border border-card shadow-sm">
                      2.1% Conv.
                    </div>

                    {/* Funnel Step 4 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto">
                      <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mb-3 border-4 border-card shadow-md shadow-primary/20">
                        <Star className="h-7 w-7 text-primary-foreground fill-current" />
                      </div>
                      <h5 className="text-lg font-bold text-foreground text-center">972</h5>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Leads</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 6: Competitor Intelligence */}
              <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Competitor Overview */}
                <div className="md:col-span-8 bg-card rounded-xl border border-border card-elevation-2 p-6">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Competitor Intelligence</h3>
                    <p className="text-xs text-muted-foreground">Benchmark vs top competitors in Legal Tech space</p>
                  </div>
                  
                  <div className="space-y-6 mt-6">
                    {/* SOV */}
                    <div>
                      <div className="flex justify-between mb-3">
                        <span className="text-xs font-bold text-foreground uppercase tracking-wider">Share of Voice (Traffic)</span>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center gap-4">
                          <div className="w-24 text-xs font-semibold text-muted-foreground text-right">LexBlog AI</div>
                          <div className="flex-1 h-5 bg-muted rounded-md overflow-hidden relative group">
                            <div className="h-full bg-primary rounded-md transition-all w-[65%]"></div>
                            <span className="absolute inset-y-0 right-2 flex items-center text-[10px] font-bold text-foreground/80">65%</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="w-24 text-xs font-semibold text-muted-foreground text-right">LegalZoom</div>
                          <div className="flex-1 h-5 bg-muted rounded-md overflow-hidden relative group">
                            <div className="h-full bg-muted-foreground/35 rounded-md w-[85%]"></div>
                            <span className="absolute inset-y-0 right-2 flex items-center text-[10px] font-bold text-foreground/80">85%</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="w-24 text-xs font-semibold text-muted-foreground text-right">Clio</div>
                          <div className="flex-1 h-5 bg-muted rounded-md overflow-hidden relative group">
                            <div className="h-full bg-muted-foreground/35 rounded-md w-[45%]"></div>
                            <span className="absolute inset-y-0 right-2 flex items-center text-[10px] font-bold text-foreground/80">45%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Rankings */}
                    <div className="pt-6 border-t border-border/30">
                      <div className="flex justify-between mb-3">
                        <span className="text-xs font-bold text-foreground uppercase tracking-wider">Top 10 Keyword Rankings</span>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center gap-4">
                          <div className="w-24 text-xs font-semibold text-muted-foreground text-right">LexBlog AI</div>
                          <div className="flex-1 h-5 bg-muted rounded-md overflow-hidden relative group">
                            <div className="h-full bg-green-500 rounded-md w-[42%]"></div>
                            <span className="absolute inset-y-0 right-2 flex items-center text-[10px] font-bold text-foreground/80">42 keywords</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="w-24 text-xs font-semibold text-muted-foreground text-right">LegalZoom</div>
                          <div className="flex-1 h-5 bg-muted rounded-md overflow-hidden relative group">
                            <div className="h-full bg-muted-foreground/35 rounded-md w-[78%]"></div>
                            <span className="absolute inset-y-0 right-2 flex items-center text-[10px] font-bold text-foreground/80">78 keywords</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Business Impact Widget */}
                <div className="md:col-span-4 bg-muted/40 rounded-2xl p-6 border border-border relative overflow-hidden flex flex-col justify-between min-h-[300px]">
                  <div className="absolute -right-20 -top-20 w-[400px] h-[400px] bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
                  <div className="relative z-10 flex flex-col h-full justify-between gap-6">
                    <div>
                      <h3 className="text-lg font-bold text-foreground">Business Impact</h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Direct revenue attribution from organic content efforts over the last quarter.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Pipeline Generated</p>
                        <h4 className="text-3xl font-extrabold text-primary mt-1">$1.2M</h4>
                      </div>
                      <div className="h-px bg-border/40"></div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Cost Per Lead (CPL)</p>
                        <h4 className="text-xl font-bold text-foreground mt-1">
                          $42.50 <span className="text-xs text-green-500 font-bold ml-1">↓ 12%</span>
                        </h4>
                      </div>
                    </div>

                    <button 
                      onClick={() => toast.success("PDF report generated successfully.")}
                      className="w-full py-2.5 bg-primary text-primary-foreground font-semibold text-xs rounded-xl hover:bg-primary/95 transition-colors shadow-sm"
                    >
                      Export PDF Executive Summary
                    </button>
                  </div>
                </div>
              </section>

              {/* Section 7: Publishing Analytics */}
              <section className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-foreground">Publishing Analytics</h3>
                  <p className="text-xs text-muted-foreground">Monitor and manage multi-platform content distribution</p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* WordPress */}
                  <div className="bg-card rounded-xl border border-border card-elevation-2 p-5 hover:bg-muted/10 transition-colors flex flex-col justify-between">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Globe className="h-5 w-5" />
                        </div>
                        <span className="text-base font-bold text-foreground">WordPress</span>
                      </div>
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded text-[10px] font-bold">
                        Connected
                      </span>
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Blogs</p>
                          <p className="text-lg font-bold text-foreground">142</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                          <p className="text-sm font-bold text-primary">18.4K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 text-[11px] font-medium text-muted-foreground">
                          <span>Success Rate</span>
                          <span>99.2%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-green-500 h-1 rounded-full" style={{ width: '99.2%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-3 border-t border-border/30 text-[10px] text-muted-foreground font-medium">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>12 Scheduled</span>
                        </div>
                        <span>2m ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Webflow */}
                  <div className="bg-card rounded-xl border border-border card-elevation-2 p-5 hover:bg-muted/10 transition-colors flex flex-col justify-between">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Globe className="h-5 w-5" />
                        </div>
                        <span className="text-base font-bold text-foreground">Webflow</span>
                      </div>
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded text-[10px] font-bold">
                        Active
                      </span>
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Blogs</p>
                          <p className="text-lg font-bold text-foreground">86</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                          <p className="text-sm font-bold text-primary">12.1K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 text-[11px] font-medium text-muted-foreground">
                          <span>Success Rate</span>
                          <span>100%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-green-500 h-1 rounded-full" style={{ width: '100%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-3 border-t border-border/30 text-[10px] text-muted-foreground font-medium">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>5 Scheduled</span>
                        </div>
                        <span>15m ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Shopify */}
                  <div className="bg-card rounded-xl border border-border card-elevation-2 p-5 hover:bg-muted/10 transition-colors flex flex-col justify-between">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <ShoppingBag className="h-5 w-5" />
                        </div>
                        <span className="text-base font-bold text-foreground">Shopify</span>
                      </div>
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded text-[10px] font-bold">
                        Connected
                      </span>
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Blogs</p>
                          <p className="text-lg font-bold text-foreground">54</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                          <p className="text-sm font-bold text-primary">6.8K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 text-[11px] font-medium text-muted-foreground">
                          <span>Success Rate</span>
                          <span>98.5%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-green-500 h-1 rounded-full" style={{ width: '98.5%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-3 border-t border-border/30 text-[10px] text-muted-foreground font-medium">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>8 Scheduled</span>
                        </div>
                        <span>1h ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Ghost */}
                  <div className="bg-card rounded-xl border border-border card-elevation-2 p-5 hover:bg-muted/10 transition-colors flex flex-col justify-between">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <PenTool className="h-5 w-5" />
                        </div>
                        <span className="text-base font-bold text-foreground">Ghost</span>
                      </div>
                      <span className="px-2 py-0.5 bg-muted text-muted-foreground rounded text-[10px] font-bold">
                        Standby
                      </span>
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Blogs</p>
                          <p className="text-lg font-bold text-foreground">31</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                          <p className="text-sm font-bold text-primary">4.2K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 text-[11px] font-medium text-muted-foreground">
                          <span>Success Rate</span>
                          <span>97.8%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-yellow-500 h-1 rounded-full" style={{ width: '97.8%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-3 border-t border-border/30 text-[10px] text-muted-foreground font-medium">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>0 Scheduled</span>
                        </div>
                        <span>3h ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 8: Team & Client Performance */}
              <section className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <h3 className="text-xl font-bold text-foreground">Team & Client Performance</h3>
                    <p className="text-xs text-muted-foreground">Internal productivity metrics vs managed client portfolio growth</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Team Performance Column */}
                  <div className="bg-card border border-border rounded-xl card-elevation-2 p-6 flex flex-col justify-between">
                    <div>
                      <div className="mb-4">
                        <h4 className="text-lg font-bold text-foreground">Team Performance</h4>
                        <p className="text-xs text-muted-foreground">Track productivity and content output across team members.</p>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Members</p>
                          <p className="text-base font-bold text-foreground mt-0.5">12</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Blogs</p>
                          <p className="text-base font-bold text-foreground mt-0.5">248</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Avg SEO</p>
                          <p className="text-base font-bold text-foreground mt-0.5">91</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Growth</p>
                          <p className="text-base font-bold text-green-500 mt-0.5">+18%</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Sarah Adams */}
                        <div className="flex items-center gap-4 p-4 rounded-xl border border-border/40 hover:bg-muted/10 transition-colors">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                              SA
                            </div>
                            <span className="absolute -top-1.5 -right-1.5 text-base">🏆</span>
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h5 className="text-sm font-bold text-foreground">Sarah Adams</h5>
                                <p className="text-xs text-muted-foreground">Content Lead</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-bold text-primary">128% Prod.</p>
                                <p className="text-[10px] text-muted-foreground">128 Blogs</p>
                              </div>
                            </div>
                            <div className="mt-2 w-full bg-muted rounded-full h-1">
                              <div className="bg-primary h-1 rounded-full" style={{ width: '92%' }}></div>
                            </div>
                          </div>
                        </div>

                        {/* James Miller */}
                        <div className="flex items-center gap-4 p-4 rounded-xl border border-border/40 hover:bg-muted/10 transition-colors">
                          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground text-sm">
                            JM
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h5 className="text-sm font-bold text-foreground">James Miller</h5>
                                <p className="text-xs text-muted-foreground">Senior Writer</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-bold text-foreground">105% Prod.</p>
                                <p className="text-[10px] text-muted-foreground">84 Blogs</p>
                              </div>
                            </div>
                            <div className="mt-2 w-full bg-muted rounded-full h-1">
                              <div className="bg-green-500 h-1 rounded-full" style={{ width: '85%' }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => toast.info("Opening full team workspace roster...")}
                      className="w-full mt-6 py-2.5 rounded-lg border border-border text-foreground font-semibold text-xs hover:bg-muted transition-colors"
                    >
                      View Full Team Analytics
                    </button>
                  </div>

                  {/* Client Performance Column */}
                  <div className="bg-card border border-border rounded-xl card-elevation-2 p-6 flex flex-col justify-between">
                    <div>
                      <div className="mb-4">
                        <h4 className="text-lg font-bold text-foreground">Client Performance</h4>
                        <p className="text-xs text-muted-foreground">Monitor growth and ROI across managed client accounts.</p>
                      </div>

                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Clients</p>
                          <p className="text-base font-bold text-foreground mt-0.5">24</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Traffic</p>
                          <p className="text-base font-bold text-foreground mt-0.5">485K</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Leads</p>
                          <p className="text-base font-bold text-foreground mt-0.5">3.2k</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-lg">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Avg ROI</p>
                          <p className="text-base font-bold text-primary mt-0.5">312%</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* TechNova */}
                        <div className="p-4 rounded-xl border border-border/40 hover:border-primary/40 transition-all">
                          <div className="flex justify-between items-start mb-3">
                            <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">
                              TN
                            </div>
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded text-[9px] font-bold uppercase">
                              Healthy
                            </span>
                          </div>
                          <h5 className="text-xs font-bold text-foreground mb-1">TechNova Inc.</h5>
                          <div className="space-y-1 text-[11px]">
                            <div className="flex justify-between"><span className="text-muted-foreground">Traffic</span><span className="text-green-500 font-bold">+28%</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">ROI</span><span className="text-foreground font-bold">320%</span></div>
                          </div>
                        </div>

                        {/* Global Law */}
                        <div className="p-4 rounded-xl border border-border/40 hover:border-primary/40 transition-all">
                          <div className="flex justify-between items-start mb-3">
                            <div className="w-9 h-9 rounded bg-muted flex items-center justify-center font-bold text-muted-foreground text-xs">
                              GL
                            </div>
                            <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 rounded text-[9px] font-bold uppercase">
                              Moderate
                            </span>
                          </div>
                          <h5 className="text-xs font-bold text-foreground mb-1">Global Law LLP</h5>
                          <div className="space-y-1 text-[11px]">
                            <div className="flex justify-between"><span className="text-muted-foreground">Traffic</span><span className="text-green-500 font-bold">+12%</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">ROI</span><span className="text-foreground font-bold">185%</span></div>
                          </div>
                        </div>

                        {/* Apex Solutions */}
                        <div className="p-4 rounded-xl border border-border/40 hover:border-primary/40 transition-all">
                          <div className="flex justify-between items-start mb-3">
                            <div className="w-9 h-9 rounded bg-muted flex items-center justify-center font-bold text-muted-foreground text-xs">
                              AS
                            </div>
                            <span className="px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded text-[9px] font-bold uppercase">
                              Attention
                            </span>
                          </div>
                          <h5 className="text-xs font-bold text-foreground mb-1">Apex Solutions</h5>
                          <div className="space-y-1 text-[11px]">
                            <div className="flex justify-between"><span className="text-muted-foreground">Traffic</span><span className="text-red-500 font-bold">-4%</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">ROI</span><span className="text-foreground font-bold">92%</span></div>
                          </div>
                        </div>

                        {/* Vanguard Real Estate */}
                        <div className="p-4 rounded-xl border border-border/40 hover:border-primary/40 transition-all">
                          <div className="flex justify-between items-start mb-3">
                            <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">
                              VR
                            </div>
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded text-[9px] font-bold uppercase">
                              Healthy
                            </span>
                          </div>
                          <h5 className="text-xs font-bold text-foreground mb-1">Vanguard Real Estate</h5>
                          <div className="space-y-1 text-[11px]">
                            <div className="flex justify-between"><span className="text-muted-foreground">Traffic</span><span className="text-green-500 font-bold">+45%</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">ROI</span><span className="text-foreground font-bold">410%</span></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </main>
          );
        })()}

        {/* --- MODULE 12: SETTINGS & USER PROFILE --- */}
        {activeTab === 'settings' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1000px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Settings & User Profile</h2>
            <p className="text-sm text-muted-foreground font-medium">Manage your workspace profiles, Stripe subscriptions, and quota controls.</p>

            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              {/* Profile card */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 md:col-span-2 space-y-4">
                <h3 className="font-bold text-lg text-foreground">Profile Information</h3>
                
                <div className="flex items-center gap-4 border-b border-border pb-4">
                  <div className="w-16 h-16 bg-primary/20 text-primary text-xl font-bold rounded-full flex items-center justify-center font-sans uppercase">
                    {firstName.slice(0, 1)}{lastName.slice(0, 1)}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-foreground">{firstName} {lastName}</h4>
                    <p className="text-xs text-muted-foreground font-medium">Workspace Owner • {email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">First Name</label>
                    <input 
                      type="text" 
                      value={firstName} 
                      onChange={e => setFirstName(e.target.value)} 
                      className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:border-primary focus:bg-card transition-all" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Last Name</label>
                    <input 
                      type="text" 
                      value={lastName} 
                      onChange={e => setLastName(e.target.value)} 
                      className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:border-primary focus:bg-card transition-all" 
                    />
                  </div>
                  <div className="space-y-1.5 col-span-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
                    <input 
                      type="email" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:border-primary focus:bg-card transition-all" 
                    />
                  </div>
                </div>
                
                <button 
                  type="submit" 
                  disabled={profileLoading}
                  className="px-6 py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/95 transition-all disabled:opacity-50"
                >
                  {profileLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              {/* Stripe Subscription Quota */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2 space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-lg text-foreground">Subscription Quotas</h3>
                  <p className="text-xs text-muted-foreground mt-1">Manage API billing and usage thresholds.</p>
                  
                  <div className="mt-6 space-y-4">
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                      <span className="text-xs font-bold text-primary block">Active Plan</span>
                      <span className="text-lg font-bold text-foreground">{activePlan}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-foreground">
                        <span>Monthly Token Quota</span>
                        <span>{stats.available_credits.toLocaleString()} / {monthlyQuota.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(100, (stats.available_credits / monthlyQuota) * 100)}%` }}></div>
                      </div>
                      <span className="text-[10px] text-muted-foreground block text-right mt-1 font-medium">
                        {Math.max(0, 100 - Math.round((stats.available_credits / monthlyQuota) * 100))}% consumed • resets in 14 days
                      </span>
                    </div>
                  </div>
                </div>

                <button 
                  type="button" 
                  onClick={() => setShowPlanModal(true)} 
                  className="w-full py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/95 transition-all"
                >
                  Change / Upgrade Plan
                </button>
              </div>
            </form>
          </main>
        )}
      </div>

      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl p-6 max-w-3xl w-full shadow-2xl space-y-6 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <div>
                <h3 className="text-xl font-bold text-foreground">Select Subscription Plan</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Choose the best quota tier for your AI blog pipeline.</p>
              </div>
              <button 
                type="button"
                onClick={() => setShowPlanModal(false)} 
                className="text-muted-foreground hover:text-foreground text-sm font-semibold transition-colors"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Free Plan */}
              <div className="border border-border bg-muted/10 rounded-xl p-5 flex flex-col justify-between hover:border-primary/50 transition-all duration-200">
                <div>
                  <span className="text-xs font-bold text-muted-foreground uppercase">Free</span>
                  <h4 className="text-2xl font-black text-foreground mt-2">$0<span className="text-xs font-normal text-muted-foreground">/mo</span></h4>
                  <p className="text-[11px] text-muted-foreground mt-2">Perfect for exploring and writing small drafts.</p>
                  <ul className="text-[11px] space-y-1.5 mt-4 text-foreground/80 font-medium">
                    <li>• 20,000 monthly tokens</li>
                    <li>• Standard AI Writer</li>
                    <li>• Manual export options</li>
                  </ul>
                </div>
                <button 
                  type="button"
                  onClick={() => handleSelectPlan('Free Plan', 20000)}
                  className={`w-full py-2 mt-6 rounded-lg text-xs font-bold transition-all ${
                    activePlan === 'Free Plan'
                      ? 'bg-muted border border-border text-muted-foreground cursor-default'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  }`}
                  disabled={activePlan === 'Free Plan'}
                >
                  {activePlan === 'Free Plan' ? 'Current Plan' : 'Select Free'}
                </button>
              </div>

              {/* Pro Plan */}
              <div className="border-2 border-primary bg-primary/5 rounded-xl p-5 flex flex-col justify-between relative shadow-md hover:shadow-lg transition-all duration-200">
                <span className="absolute -top-3 right-4 px-2.5 py-0.5 bg-primary text-primary-foreground text-[9px] font-bold rounded-full uppercase tracking-wider">Popular</span>
                <div>
                  <span className="text-xs font-bold text-primary uppercase">Pro Marketer</span>
                  <h4 className="text-2xl font-black text-foreground mt-2">$49<span className="text-xs font-normal text-muted-foreground">/mo</span></h4>
                  <p className="text-[11px] text-muted-foreground mt-2">Best for growing companies and content marketing teams.</p>
                  <ul className="text-[11px] space-y-1.5 mt-4 text-foreground/80 font-medium">
                    <li>• 200,000 monthly tokens</li>
                    <li>• CrewAI multi-agent flows</li>
                    <li>• Automatic GitHub Publishing</li>
                    <li>• AI Cover Images</li>
                  </ul>
                </div>
                <button 
                  type="button"
                  onClick={() => handleSelectPlan('Pro Marketer Plan', 200000)}
                  className={`w-full py-2 mt-6 rounded-lg text-xs font-bold transition-all ${
                    activePlan === 'Pro Marketer Plan'
                      ? 'bg-muted border border-border text-muted-foreground cursor-default'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  }`}
                  disabled={activePlan === 'Pro Marketer Plan'}
                >
                  {activePlan === 'Pro Marketer Plan' ? 'Current Plan' : 'Select Pro'}
                </button>
              </div>

              {/* Enterprise Plan */}
              <div className="border border-border bg-muted/10 rounded-xl p-5 flex flex-col justify-between hover:border-primary/50 transition-all duration-200">
                <div>
                  <span className="text-xs font-bold text-muted-foreground uppercase">Enterprise</span>
                  <h4 className="text-2xl font-black text-foreground mt-2">$149<span className="text-xs font-normal text-muted-foreground">/mo</span></h4>
                  <p className="text-[11px] text-muted-foreground mt-2">Unlimited power for scaling marketing agencies.</p>
                  <ul className="text-[11px] space-y-1.5 mt-4 text-foreground/80 font-medium">
                    <li>• 1,000,000 monthly tokens</li>
                    <li>• Multi-workspace collaboration</li>
                    <li>• Dedicated priority AI agents</li>
                    <li>• Custom branding</li>
                  </ul>
                </div>
                <button 
                  type="button"
                  onClick={() => handleSelectPlan('Enterprise Plan', 1000000)}
                  className={`w-full py-2 mt-6 rounded-lg text-xs font-bold transition-all ${
                    activePlan === 'Enterprise Plan'
                      ? 'bg-muted border border-border text-muted-foreground cursor-default'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  }`}
                  disabled={activePlan === 'Enterprise Plan'}
                >
                  {activePlan === 'Enterprise Plan' ? 'Current Plan' : 'Select Enterprise'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <Toaster position="bottom-right" richColors />

      <style jsx global>{`
        #chart-grad stop {
          transition: stop-color 0.2s;
        }
      `}</style>
    </div>
  );
}
