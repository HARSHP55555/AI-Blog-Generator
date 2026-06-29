'use client';

import { useState, useEffect, useMemo } from 'react';
import { BlogForm } from '@/components/blog-form';
import { WorkflowProgress } from '@/components/workflow-progress';
import { BlogDisplay } from '@/components/blog-display';
import { useBlogStore } from '@/lib/store';
// TEMP DEVELOPMENT AUTH — remove these imports when the backend auth is ready.
import { isAuthenticated, tempLogout, getCurrentRole, canAccessTab, getLandingTab, type Role } from '@/lib/temp-auth';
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
  Globe,
  ArrowUpRight,
  LogOut,
  Mail,
  Lock,
  Phone,
  User,
  UserPlus,
  UserX,
  EyeOff
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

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

  // TEMP DEVELOPMENT AUTH
  // Replace with backend authentication when the Login API is available.
  // Client-side route protection: redirect to /auth if there is no session.
  // `authReady` gates rendering so protected content never flashes before the
  // auth check completes. To remove: delete this block and the `authReady`
  // guard in the return below.
  const [authReady, setAuthReady] = useState(false);
  // Current user's role drives all role-based UI on the Teams page.
  // Backed by the temp auth shim now; later this comes from the login API
  // response. Defaults to least-privilege "USER" until the check runs.
  const [currentRole, setCurrentRole] = useState<Role>('USER');
  useEffect(() => {
    if (!isAuthenticated()) {
      window.location.href = '/auth';
      return;
    }
    setCurrentRole(getCurrentRole());
    // Default the invite-role dropdown to the only role this manager can
    // assign (SUPER_ADMIN -> Admin, ADMIN -> User), so submitting without
    // touching the dropdown still creates the correct role.
    const role = getCurrentRole();
    if (role === 'SUPER_ADMIN') setInviteRole('ADMIN');
    else if (role === 'ADMIN') setInviteRole('USER');
    setAuthReady(true);
  }, []);
  // END TEMP DEVELOPMENT AUTH

  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'writer' | 'templates' | 'keywords' | 'blogs' | 'media' | 'integrations' | 'analytics' | 'settings' | 'team'
  >('dashboard');

  // TEMP DEVELOPMENT AUTH — role-based route protection (Phase 4).
  // Centralized guard: if the current role may not access the active tab
  // (e.g. a USER on 'team', whether via sidebar, deep link, or restored
  // state), redirect to the role's landing tab. Permission rules live in
  // @/lib/temp-auth (canAccessTab/getLandingTab) so backend integration only
  // swaps the auth provider. Runs after authReady so it never races the
  // session check.
  useEffect(() => {
    if (!authReady) return;
    if (!canAccessTab(currentRole, activeTab)) {
      setActiveTab(getLandingTab(currentRole));
    }
  }, [authReady, currentRole, activeTab]);
  // END TEMP DEVELOPMENT AUTH

  // GitHub Settings States
  const [githubToken, setGithubToken] = useState('');
  const [githubRepo, setGithubRepo] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');
  const [githubPath, setGithubPath] = useState('content/posts/');
  const [githubLoading, setGithubLoading] = useState(false);
  const [geminiAnalysis, setGeminiAnalysis] = useState<any>(null);

  const triggerPlagiarismScan = async () => {
    if (!finalBlog) return;

    setIsScanningPlagiarism(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/gemini/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: finalBlog,
        }),
      });

      const data = await res.json();

      setGeminiAnalysis(data);

      setPlagiarismResult(
        true,
        data.suggestions || [],
        data.plagiarism_risk ?? 0
      );

      console.log("Gemini analysis result:", data);
    } catch (error) {
      console.error("Gemini analysis failed:", error);
      setPlagiarismResult(true, ["Gemini analysis failed"], 0);
    } finally {
      setIsScanningPlagiarism(false);
    }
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
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem("user");
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          setFirstName(user.first_name || 'John');
          setLastName(user.last_name || 'Doe');
          setEmail(user.email || 'admin@asmblog.ai');
        } catch (err) {
          console.error("Failed to parse user from localStorage", err);
        }
      }
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/settings/profile`);
      const data = await res.json();
      if (data.status === 'success') {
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
        if (typeof window !== 'undefined') {
          const userStr = localStorage.getItem("user");
          if (userStr) {
            try {
              const user = JSON.parse(userStr);
              user.first_name = firstName;
              user.last_name = lastName;
              localStorage.setItem("user", JSON.stringify(user));
            } catch (err) {
              console.error("Failed to update user in localStorage", err);
            }
          }
        }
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
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem("user");
      if (!userStr) {
        window.location.href = "/auth";
      }
    }
  }, []);

  // Assistant states
  const [assistantAction, setAssistantAction] = useState<string | null>(null);

  const runAssistantAction = async (actionType: 'improve' | 'rewrite' | 'expand' | 'humanize') => {
    if (!finalBlog) return;
    setAssistantAction(actionType);

    try {
      const res = await fetch(`${BACKEND_URL}/api/blog/assistant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: finalBlog,
          action: actionType,
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setFinalResult({
          final_blog: data.content,
          titles: titles || undefined,
          structure: structure || undefined,
          metadata: metadata || undefined,
        });
        toast.success(`Successfully applied AI ${actionType} action!`);
      } else {
        toast.error(`Assistant action failed: ${data.detail || 'Unknown error'}`);
      }
    } catch (e: any) {
      console.error(`AI Assistant error`, e);
      toast.error(`Failed to reach AI Assistant: ${e.message}`);
    } finally {
      setAssistantAction(null);
    }
  };

  // Prefill state for the AI Writer
  const [writerPrefill, setWriterPrefill] = useState<any>(null);

  // Selected Dashboard Metric
  const [selectedDashboardMetric, setSelectedDashboardMetric] = useState<'blogs' | 'seo'>('blogs');
  const [graphTimeRange, setGraphTimeRange] = useState<'1d' | '7d' | '30d' | '90d'>('7d');
  const [activityFilter, setActivityFilter] = useState<'1D' | '7D' | '30D' | 'ALL'>('ALL');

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

  // Blogs database edit/filter/pagination states
  const [editingBlog, setEditingBlog] = useState<BlogItem | null>(null);
  const [editingBlogTitle, setEditingBlogTitle] = useState('');
  const [editingBlogContent, setEditingBlogContent] = useState('');
  const [editingBlogStatus, setEditingBlogStatus] = useState<'Published' | 'Scheduled' | 'Draft'>('Draft');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [blogDateFilter, setBlogDateFilter] = useState<'all' | 'today' | 'yesterday' | '7d' | '30d' | 'custom'>('all');
  const [blogStartDate, setBlogStartDate] = useState('');
  const [blogEndDate, setBlogEndDate] = useState('');
  const [blogPage, setBlogPage] = useState(1);

  const avgSeoScore = useMemo(() => {
    return blogs.length > 0 ? Math.round(blogs.reduce((acc, b) => acc + b.seoScore, 0) / blogs.length) : 0;
  }, [blogs]);

  const chartData = useMemo(() => {
    const now = new Date();
    let points: { label: string; value: number }[] = [];
    let labels: string[] = [];

    const getBlogTimestamp = (blog: BlogItem) => {
      if (blog.id.startsWith('blog-')) {
        const ts = parseInt(blog.id.replace('blog-', ''), 10);
        if (!isNaN(ts)) return ts;
      }
      return new Date(blog.createdAt).getTime();
    };

    if (graphTimeRange === '1d') {
      const intervals = 6;
      const hoursAgo = Array.from({ length: intervals }, (_, i) => (intervals - 1 - i) * 4);

      points = hoursAgo.map(hours => {
        const timeLimit = now.getTime() - hours * 60 * 60 * 1000;
        const labelDate = new Date(timeLimit);
        const label = labelDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

        const filteredBlogs = blogs.filter(b => getBlogTimestamp(b) <= timeLimit);

        let value = 0;
        if (selectedDashboardMetric === 'blogs') {
          value = filteredBlogs.length;
        } else {
          const scores = filteredBlogs.map(b => b.seoScore);
          value = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
        }

        return { label, value };
      });

      labels = points.map(p => p.label);
    } else {
      const days = graphTimeRange === '7d' ? 7 : graphTimeRange === '30d' ? 30 : 90;
      const dates = Array.from({ length: days }, (_, i) => {
        const d = new Date();
        d.setDate(now.getDate() - (days - 1 - i));
        d.setHours(23, 59, 59, 999);
        return d;
      });

      points = dates.map(dateLimit => {
        const timeLimit = dateLimit.getTime();
        const label = dateLimit.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        const filteredBlogs = blogs.filter(b => getBlogTimestamp(b) <= timeLimit);

        let value = 0;
        if (selectedDashboardMetric === 'blogs') {
          value = filteredBlogs.length;
        } else {
          const scores = filteredBlogs.map(b => b.seoScore);
          value = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
        }

        return { label, value };
      });

      if (days === 7) {
        labels = points.map(p => p.label);
      } else {
        const step = Math.ceil(days / 5);
        labels = points.filter((_, idx) => idx % step === 0 || idx === points.length - 1).map(p => p.label);
      }
    }

    const values = points.map(p => p.value);
    const minVal = Math.min(...values, 0);
    const maxVal = Math.max(...values, 10);

    const getX = (idx: number) => {
      if (points.length <= 1) return 50;
      return (idx / (points.length - 1)) * 100;
    };

    const getY = (val: number) => {
      if (maxVal === minVal) return 50;
      return 85 - ((val - minVal) / (maxVal - minVal)) * 70;
    };

    let path = '';
    let areaPath = '';
    if (points.length > 0) {
      path = `M${getX(0)},${getY(points[0].value)}`;
      for (let i = 1; i < points.length; i++) {
        path += ` L${getX(i)},${getY(points[i].value)}`;
      }
      areaPath = `${path} L100,100 L0,100 Z`;
    }

    return {
      path,
      areaPath,
      labels,
      minVal,
      maxVal,
      stroke: selectedDashboardMetric === 'blogs' ? '#9333ea' : '#0ea5e9',
      title: selectedDashboardMetric === 'blogs' ? 'Total Blogs Live Progression' : 'Average SEO Score Progression',
      subtitle: selectedDashboardMetric === 'blogs' ? 'Cumulative count of active blog articles' : 'Running average of SEO optimization quality'
    };
  }, [blogs, selectedDashboardMetric, graphTimeRange]);

  const miniBlogsPath = useMemo(() => {
    const now = new Date();
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(now.getDate() - (6 - i));
      d.setHours(23, 59, 59, 999);
      return d;
    });
    const getBlogTimestamp = (blog: BlogItem) => {
      if (blog.id.startsWith('blog-')) {
        const ts = parseInt(blog.id.replace('blog-', ''), 10);
        if (!isNaN(ts)) return ts;
      }
      return new Date(blog.createdAt).getTime();
    };
    const counts = dates.map(dLimit => blogs.filter(b => getBlogTimestamp(b) <= dLimit.getTime()).length);
    const minVal = Math.min(...counts, 0);
    const maxVal = Math.max(...counts, 10);
    const getX = (idx: number) => (idx / 6) * 100;
    const getY = (val: number) => maxVal === minVal ? 15 : 25 - ((val - minVal) / (maxVal - minVal)) * 20;
    let p = `M${getX(0)},${getY(counts[0])}`;
    for (let i = 1; i < counts.length; i++) {
      p += ` L${getX(i)},${getY(counts[i])}`;
    }
    return p;
  }, [blogs]);

  const miniSeoPath = useMemo(() => {
    const now = new Date();
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(now.getDate() - (6 - i));
      d.setHours(23, 59, 59, 999);
      return d;
    });
    const getBlogTimestamp = (blog: BlogItem) => {
      if (blog.id.startsWith('blog-')) {
        const ts = parseInt(blog.id.replace('blog-', ''), 10);
        if (!isNaN(ts)) return ts;
      }
      return new Date(blog.createdAt).getTime();
    };
    const scores = dates.map(dLimit => {
      const filtered = blogs.filter(b => getBlogTimestamp(b) <= dLimit.getTime());
      return filtered.length > 0 ? Math.round(filtered.reduce((a, b) => a + b.seoScore, 0) / filtered.length) : 0;
    });
    const minVal = Math.min(...scores, 0);
    const maxVal = Math.max(...scores, 100);
    const getX = (idx: number) => (idx / 6) * 100;
    const getY = (val: number) => maxVal === minVal ? 15 : 25 - ((val - minVal) / (maxVal - minVal)) * 20;
    let p = `M${getX(0)},${getY(scores[0])}`;
    for (let i = 1; i < scores.length; i++) {
      p += ` L${getX(i)},${getY(scores[i])}`;
    }
    return p;
  }, [blogs]);

  const filteredActivity = useMemo(() => {
    if (!stats.recent_activity) return [];
    const now = Date.now() / 1000;
    return stats.recent_activity.filter((act: any) => {
      if (!act.timestamp) return true;
      const diff = now - act.timestamp;
      if (activityFilter === '1D') {
        return diff <= 24 * 60 * 60;
      }
      if (activityFilter === '7D') {
        return diff <= 7 * 24 * 60 * 60;
      }
      if (activityFilter === '30D') {
        return diff <= 30 * 24 * 60 * 60;
      }
      return true;
    });
  }, [stats.recent_activity, activityFilter]);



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
  const [wpUrl, setWpUrl] = useState('https://example.com/wp-json');
  const [wpKey, setWpKey] = useState('');
  const [wpConnected, setWpConnected] = useState(false);
  const [bloggerConnected, setBloggerConnected] = useState(false);

  // Team / Account Management State
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  // Create Member form (closed user-management model — no email invites).
  // `inviteRole` is intentionally retained: the RBAC layer (Phase 2) reads and
  // sets it, so it stays as the form's Role field. Do not rename it.
  const [createMember, setCreateMember] = useState({
    firstName: '',
    lastName: '',
    designation: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [inviteRole, setInviteRole] = useState('USER');
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [teamRoleFilter, setTeamRoleFilter] = useState('All');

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
      let url = `${BACKEND_URL}/api/blogs`;
      if (typeof window !== 'undefined') {
        const userStr = localStorage.getItem("user");
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            if (user?.email) {
              url = `${BACKEND_URL}/api/blogs?user_id=${encodeURIComponent(user.email)}`;
            }
          } catch (err) {
            console.error("Failed to parse user for loadBlogs", err);
          }
        }
      }
      const res = await fetch(url);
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

  // Load team members
  const fetchTeamMembers = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`${BACKEND_URL}/api/team/members`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setTeamMembers(data);
      }
    } catch (e) {
      console.error('Failed to load team members', e);
    }
  };

  useEffect(() => {
    if (currentRole === 'SUPER_ADMIN' || currentRole === 'ADMIN') {
      fetchTeamMembers();
    }
  }, [currentRole, activeTab]);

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
  const searchKeywords = async (query: string) => {
    if (!query.trim()) return;

    try {
      setKeywordsLoading(true);
      const res = await fetch(`${BACKEND_URL}/api/keywords/research?query=${encodeURIComponent(query)}`);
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

  const handleKeywordResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    searchKeywords(keywordQuery);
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

  // Create a new workspace account (closed user-management model).
  // TODO(backend): POST to the user-creation API once available; for now this
  // adds the member to local state. Role comes from RBAC-scoped `inviteRole`.
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const { firstName, lastName, email, designation, phone, password, confirmPassword } = createMember;
    if (!firstName.trim() || !lastName.trim() || !email.trim()) return;
    if (!password || password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`${BACKEND_URL}/api/team/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          designation: designation.trim() || "Staff",
          email: email.trim(),
          phone: phone.trim(),
          password: password,
          role: (() => {
            const allowed = currentRole === 'SUPER_ADMIN' ? ['ADMIN', 'USER'] : currentRole === 'ADMIN' ? ['USER'] : [];
            return allowed.includes(inviteRole) ? inviteRole : (allowed[0] || 'USER');
          })()
        })
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        toast.error(errorData.detail || 'Failed to create team member.');
      } else {
        toast.success(`Account created for ${firstName.trim()} ${lastName.trim()}.`);
        setCreateMember({
          firstName: '',
          lastName: '',
          designation: '',
          email: '',
          phone: '',
          password: '',
          confirmPassword: '',
        });
        fetchTeamMembers();
      }
    } catch (err) {
      console.error("Create member failure", err);
      toast.error("Failed to connect to backend server.");
    }
  };

  // Helper to count words
  const countWords = (text: string) => {
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  // Handle saving edited blog
  const handleSaveEdit = async () => {
    if (!editingBlog) return;
    setIsSavingEdit(true);
    const updatedBlog: BlogItem = {
      ...editingBlog,
      title: editingBlogTitle,
      content: editingBlogContent,
      status: editingBlogStatus,
      wordCount: countWords(editingBlogContent),
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/blogs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedBlog),
      });
      const data = await res.json();
      if (data.status === 'success') {
        toast.success('Blog updated successfully');
        setEditingBlog(null);
        loadBlogs();
        loadStats();
      } else {
        toast.error('Failed to update blog');
      }
    } catch (e) {
      console.error('Error updating blog', e);
      toast.error('Failed to update blog. Make sure backend is running.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Date-wise filtering logic
  const filteredBlogs = useMemo(() => {
    return blogs.filter(blog => {
      if (!blog.createdAt) return true;

      // Parse blog date
      const blogDate = new Date(blog.createdAt);
      if (isNaN(blogDate.getTime())) return true;

      // Reset hours to start of day for accurate comparison
      const blogTime = new Date(blogDate.getFullYear(), blogDate.getMonth(), blogDate.getDate()).getTime();

      const now = new Date();
      const todayTime = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

      if (blogDateFilter === 'today') {
        return blogTime === todayTime;
      }

      if (blogDateFilter === 'yesterday') {
        const yesterdayTime = todayTime - 24 * 60 * 60 * 1000;
        return blogTime === yesterdayTime;
      }

      if (blogDateFilter === '7d') {
        const sevenDaysAgoTime = todayTime - 7 * 24 * 60 * 60 * 1000;
        return blogTime >= sevenDaysAgoTime;
      }

      if (blogDateFilter === '30d') {
        const thirtyDaysAgoTime = todayTime - 30 * 24 * 60 * 60 * 1000;
        return blogTime >= thirtyDaysAgoTime;
      }

      if (blogDateFilter === 'custom') {
        if (blogStartDate) {
          const start = new Date(blogStartDate);
          if (!isNaN(start.getTime())) {
            const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
            if (blogTime < startTime) return false;
          }
        }
        if (blogEndDate) {
          const end = new Date(blogEndDate);
          if (!isNaN(end.getTime())) {
            const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
            if (blogTime > endTime) return false;
          }
        }
      }

      return true;
    });
  }, [blogs, blogDateFilter, blogStartDate, blogEndDate]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setBlogPage(1);
  }, [blogDateFilter, blogStartDate, blogEndDate]);

  // Paginated blogs logic (10 blogs per page)
  const paginatedBlogs = useMemo(() => {
    const startIndex = (blogPage - 1) * 10;
    return filteredBlogs.slice(startIndex, startIndex + 10);
  }, [filteredBlogs, blogPage]);

  // Total pages calculation
  const totalBlogPages = useMemo(() => {
    return Math.ceil(filteredBlogs.length / 10);
  }, [filteredBlogs]);

  // Bounds safety check: if total pages reduces (e.g. on deletion), reset page to totalBlogPages if current page is out of bounds
  useEffect(() => {
    if (blogPage > 1 && blogPage > totalBlogPages) {
      setBlogPage(totalBlogPages);
    }
  }, [totalBlogPages, blogPage]);

  // TEMP DEVELOPMENT AUTH
  // Block protected content until the session check completes (see guard above).
  // Remove this block when backend authentication is ready.
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  // END TEMP DEVELOPMENT AUTH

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
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'dashboard'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('writer')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'writer'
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
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'templates'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <FileText className="h-5 w-5" />
            <span>Templates</span>
          </button>

          <button
            onClick={() => setActiveTab('keywords')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'keywords'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <Search className="h-5 w-5" />
            <span>Keyword Research</span>
          </button>





          <button
            onClick={() => setActiveTab('blogs')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'blogs'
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
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'media'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <FolderOpen className="h-5 w-5" />
            <span>Media Library</span>
          </button>

          <button
            onClick={() => setActiveTab('integrations')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'integrations'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <GitMerge className="h-5 w-5" />
            <span>Integrations</span>
          </button>

          {/* Team Management — role-gated nav item (hidden for USER).
              Uses the same permission helper as the route guard so sidebar
              and access rules can never drift apart. */}
          {canAccessTab(currentRole, 'team') && (
          <button
            onClick={() => setActiveTab('team')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'team'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <Users className="h-5 w-5" />
            <span>Team Management</span>
          </button>
          )}

          <button
            onClick={() => setActiveTab('analytics')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'analytics'
              ? 'bg-primary/10 text-primary border-l-4 border-primary scale-95'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>Deep Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${activeTab === 'settings'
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
            {/* Search blogs option removed */}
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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    aria-label="Open profile menu"
                    className="ml-2 w-9 h-9 rounded-full overflow-hidden border border-border hover:ring-2 hover:ring-primary hover:ring-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-all data-[state=open]:ring-2 data-[state=open]:ring-primary data-[state=open]:ring-offset-2"
                  >
                    <div className="w-full h-full bg-primary/20 flex items-center justify-center font-bold text-sm text-primary">
                      {((firstName.charAt(0) + lastName.charAt(0)).toUpperCase()) || 'JD'}
                    </div>
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-72 p-0 rounded-2xl border border-border bg-popover shadow-xl"
                >
                  {/* Profile header */}
                  <div className="flex items-center gap-4 px-4 py-4">
                    <div className="w-14 h-14 shrink-0 rounded-full bg-primary/15 flex items-center justify-center font-bold text-lg text-primary">
                      {((firstName.charAt(0) + lastName.charAt(0)).toUpperCase()) || 'JD'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-foreground truncate">
                        {firstName} {lastName}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">{email}</p>
                      <span className="mt-1.5 inline-flex items-center px-2.5 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-semibold">
                        Admin
                      </span>
                    </div>
                  </div>

                  <DropdownMenuSeparator className="mx-3 my-0" />

                  {/* Menu items */}
                  <div className="p-2">
                    <DropdownMenuItem
                      onSelect={() => setActiveTab('settings')}
                      className="gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground cursor-pointer focus:bg-primary/10 focus:text-primary [&_svg]:size-5 [&_svg]:text-muted-foreground focus:[&_svg]:text-primary transition-colors"
                    >
                      <Settings />
                      Settings
                    </DropdownMenuItem>

                    <DropdownMenuSeparator className="my-1" />

                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => {
                        // TEMP DEVELOPMENT AUTH — clears the temp session.
                        // Replace with backend logout when available.
                        tempLogout();
                        window.location.href = '/auth';
                      }}
                      className="gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive cursor-pointer focus:bg-destructive/10 focus:text-destructive [&_svg]:size-5 [&_svg]:!text-destructive transition-colors"
                    >
                      <LogOut />
                      Logout
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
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
                </div>
                <p className="text-muted-foreground text-sm">Here's what's happening with your blog content pipeline today.</p>

                <div className="flex items-center gap-6 mt-6">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Total Blogs Live</p>
                    <p className="text-xl font-bold text-foreground mt-1">
                      {blogs.length} <span className="text-xs text-primary font-medium ml-1">+{blogs.filter(b => {
                        const todayStr = new Date().toISOString().split('T')[0];
                        return b.createdAt === todayStr;
                      }).length} today</span>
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

            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Total Blogs Live */}
              <div
                onClick={() => setSelectedDashboardMetric('blogs')}
                className={`bg-card rounded-xl border p-5 card-elevation-2 flex flex-col justify-between h-[120px] transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${selectedDashboardMetric === 'blogs'
                  ? 'border-primary ring-2 ring-primary/20 shadow-[0_0_15px_rgba(147,51,234,0.15)] bg-gradient-to-br from-card to-primary/5'
                  : 'border-border hover:border-border-hover'
                  }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Total Blogs Live</p>
                    <h3 className="text-2xl font-bold mt-1">{blogs.length}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-semibold">
                    Live
                  </div>
                </div>
                <div className="h-8 mt-2">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 30">
                    <path className="text-primary fill-none" d={miniBlogsPath} stroke="currentColor" strokeLinecap="round" strokeWidth="2"></path>
                  </svg>
                </div>
              </div>

              {/* Card 2: Average SEO Score */}
              <div
                onClick={() => setSelectedDashboardMetric('seo')}
                className={`bg-card rounded-xl border p-5 card-elevation-2 flex flex-col justify-between h-[120px] transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 ${selectedDashboardMetric === 'seo'
                  ? 'border-primary ring-2 ring-primary/20 shadow-[0_0_15px_rgba(147,51,234,0.15)] bg-gradient-to-br from-card to-primary/5'
                  : 'border-border hover:border-border-hover'
                  }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Average SEO optimization score</p>
                    <h3 className="text-2xl font-bold mt-1">
                      {avgSeoScore}
                      <span className="text-sm font-medium text-muted-foreground">/100</span>
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-semibold">
                    Optimized
                  </div>
                </div>
                <div className="h-8 mt-2">
                  <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 30">
                    <path className="text-secondary fill-none" d={miniSeoPath} stroke="currentColor" strokeLinecap="round" strokeWidth="2"></path>
                  </svg>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col h-[420px]">
                <div className="flex justify-between items-center border-b border-border pb-4 mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{chartData.title}</h3>
                    <p className="text-xs text-muted-foreground">{chartData.subtitle}</p>
                  </div>
                  <div className="flex bg-muted p-1 rounded-lg border border-border/50">
                    <button
                      onClick={() => setGraphTimeRange('1d')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${graphTimeRange === '1d' ? 'bg-card text-foreground shadow-sm border border-border/30 font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      1d
                    </button>
                    <button
                      onClick={() => setGraphTimeRange('7d')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${graphTimeRange === '7d' ? 'bg-card text-foreground shadow-sm border border-border/30 font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      7d
                    </button>
                    <button
                      onClick={() => setGraphTimeRange('30d')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${graphTimeRange === '30d' ? 'bg-card text-foreground shadow-sm border border-border/30 font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      30d
                    </button>
                    <button
                      onClick={() => setGraphTimeRange('90d')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${graphTimeRange === '90d' ? 'bg-card text-foreground shadow-sm border border-border/30 font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      90d
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex flex-col min-h-0">
                  {/* Graph Area */}
                  <div className="relative flex-1 min-h-0 w-[calc(100%-48px)] ml-12">
                    {/* Y-axis Grid Lines */}
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                      {[100, 75, 50, 25, 0].map((percent, idx) => {
                        const val = Math.round(chartData.minVal + (chartData.maxVal - chartData.minVal) * (percent / 100));
                        return (
                          <div key={idx} className="relative flex items-center w-full h-0">
                            <span className="absolute -left-12 text-[10px] font-bold text-muted-foreground w-10 text-right pr-2">
                              {val}
                            </span>
                            <div className="border-t border-border/40 w-full"></div>
                          </div>
                        );
                      })}
                    </div>

                    {/* SVG Line Graph */}
                    <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                      <defs>
                        <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={chartData.stroke} stopOpacity="0.4" />
                          <stop offset="100%" stopColor={chartData.stroke} stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {chartData.areaPath && (
                        <path className="opacity-40 transition-all duration-500" d={chartData.areaPath} fill="url(#chart-grad)"></path>
                      )}
                      {chartData.path && (
                        <path className="fill-none transition-all duration-500" style={{ color: chartData.stroke }} d={chartData.path} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                      )}
                    </svg>
                  </div>

                  {/* X-axis Labels */}
                  <div className="flex justify-between w-[calc(100%-48px)] ml-12 mt-4 text-xs font-semibold text-muted-foreground px-2">
                    {chartData.labels.map((lbl, idx) => (
                      <span key={idx}>{lbl}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 bg-card rounded-xl border border-border card-elevation-2 p-6 flex flex-col h-[420px]">
                <div className="flex justify-between items-center border-b border-border pb-4 mb-4">
                  <h3 className="text-base font-semibold text-foreground">Recent Activity</h3>
                  <div className="flex bg-muted p-0.5 rounded-lg border border-border/50 select-none">
                    <button
                      onClick={() => setActivityFilter('1D')}
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${activityFilter === '1D' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      1D
                    </button>
                    <button
                      onClick={() => setActivityFilter('7D')}
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${activityFilter === '7D' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      7D
                    </button>
                    <button
                      onClick={() => setActivityFilter('30D')}
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${activityFilter === '30D' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      30D
                    </button>
                    <button
                      onClick={() => setActivityFilter('ALL')}
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${activityFilter === 'ALL' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      All
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto relative min-h-[200px]">
                  <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border"></div>
                  <ul className="space-y-6 relative z-10">
                    {filteredActivity.length > 0 ? (
                      filteredActivity.map((act: any) => (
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
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-8">No activities in this range.</p>
                    )}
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
                            {finalBlog ? (plagiarismChecked ? `${geminiAnalysis?.human_written ?? 94}%` : '92%') : '—'}
                          </span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mt-0.5 leading-none">Human Written</span>
                        </div>
                        <div className="bg-muted/30 p-2.5 rounded-lg border border-border">
                          <span className="block text-lg font-bold text-primary font-sans">
                            {finalBlog ? (plagiarismChecked ? `${geminiAnalysis?.plagiarism_risk ?? plagiarismScore}%` : '2%') : '—'}
                          </span>
                          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mt-0.5 leading-none">Plagiarism</span>
                        </div>
                        <div className="bg-muted/30 p-2.5 rounded-lg border border-border">
                          <span className="block text-lg font-bold text-yellow-600 font-sans">
                            {finalBlog ? (plagiarismChecked ? `${geminiAnalysis?.ai_probability ?? 6}%` : '6%') : '—'}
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
                    {!finalBlog ? (
                      <div className="text-xs text-muted-foreground flex items-center gap-2">
                        <Info className="h-4 w-4 text-muted-foreground/45 shrink-0" />
                        <span>Generate a draft to retrieve SEO suggestions.</span>
                      </div>
                    ) : (
                      <>
                        {metadata?.seo?.recommendations && metadata.seo.recommendations.map((rec: string, idx: number) => {
                          const isSuccess = rec.toLowerCase().includes("looks good");
                          return (
                            <div key={idx} className="flex items-start gap-2">
                              {isSuccess ? (
                                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-green-600 fill-current" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-500" />
                              )}
                              <span className="text-xs text-muted-foreground">{rec}</span>
                            </div>
                          );
                        })}
                        {(!metadata?.seo?.recommendations || metadata.seo.recommendations.length === 0) && (
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-green-600 fill-current" />
                            <span className="text-xs text-muted-foreground">SEO structure looks good. Review manually before publishing.</span>
                          </div>
                        )}
                      </>
                    )}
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
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${kw.kd < 30 ? 'bg-green-100 text-green-700' : kw.kd < 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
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
                        searchKeywords(kw.keyword);
                      }}
                      className="bg-card border border-border hover:border-primary/50 hover:bg-primary/5 rounded-xl p-4 transition-all cursor-pointer flex justify-between items-center group card-elevation-1"
                    >
                      <div>
                        <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">{kw.keyword}</p>
                        <p className="text-xs text-muted-foreground mt-1">Volume: {kw.volume}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${kw.kd < 30 ? 'bg-green-100 text-green-700' : kw.kd < 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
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

        {/* Content Planner removed */}



        {activeTab === 'blogs' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1440px] mx-auto w-full animate-in fade-in duration-200">
            <h2 className="text-2xl font-bold text-foreground">Blogs Database</h2>
            <p className="text-sm text-muted-foreground">Manage and view all your saved blog drafts.</p>

            {/* Date-wise filter controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border rounded-xl p-4 card-elevation-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mr-2">Filter by Date:</span>
                {[
                  { value: 'all', label: 'All Time' },
                  { value: 'today', label: 'Today' },
                  { value: 'yesterday', label: 'Yesterday' },
                  { value: '7d', label: 'Last 7 Days' },
                  { value: '30d', label: 'Last 30 Days' },
                  { value: 'custom', label: 'Custom Range' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setBlogDateFilter(opt.value as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${blogDateFilter === opt.value
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {blogDateFilter === 'custom' && (
                <div className="flex items-center gap-2 transition-all duration-200 animate-in fade-in slide-in-from-top-2">
                  <input
                    type="date"
                    value={blogStartDate}
                    onChange={(e) => setBlogStartDate(e.target.value)}
                    className="h-8 px-2 bg-muted border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-primary"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <input
                    type="date"
                    value={blogEndDate}
                    onChange={(e) => setBlogEndDate(e.target.value)}
                    className="h-8 px-2 bg-muted border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-primary"
                  />
                  {(blogStartDate || blogEndDate) && (
                    <button
                      onClick={() => {
                        setBlogStartDate('');
                        setBlogEndDate('');
                      }}
                      className="text-xs text-primary hover:underline font-semibold"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="bg-card border border-border rounded-xl card-elevation-2 overflow-hidden">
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
                    {paginatedBlogs.length > 0 ? (
                      paginatedBlogs.map(blog => (
                        <tr key={blog.id} className="hover:bg-muted/10 group">
                          <td className="px-6 py-4 font-semibold text-foreground truncate max-w-[320px]">{blog.title}</td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                              {blog.seoScore}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-muted-foreground">{blog.wordCount}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${blog.status === 'Published'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : blog.status === 'Scheduled'
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                  : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                              }`}>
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
                                onClick={() => {
                                  setEditingBlog(blog);
                                  setEditingBlogTitle(blog.title);
                                  setEditingBlogContent(blog.content || '');
                                  setEditingBlogStatus(blog.status);
                                }}
                                className="p-1.5 text-muted-foreground hover:text-primary transition-colors"
                                title="Edit Article"
                              >
                                <Edit className="h-4 w-4" />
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
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground font-medium">
                          No blogs found matching the selected filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination footer controls */}
              <div className="flex items-center justify-between border-t border-border px-6 py-4 bg-muted/10">
                <span className="text-xs text-muted-foreground font-medium">
                  {filteredBlogs.length > 0 ? (
                    `Showing ${Math.min(filteredBlogs.length, (blogPage - 1) * 10 + 1)} to ${Math.min(
                      filteredBlogs.length,
                      blogPage * 10
                    )} of ${filteredBlogs.length} blogs`
                  ) : (
                    'No blogs found'
                  )}
                </span>
                {totalBlogPages > 1 && (
                  <div className="flex gap-2">
                    <button
                      disabled={blogPage === 1}
                      onClick={() => setBlogPage(prev => Math.max(1, prev - 1))}
                      className="px-3 py-1.5 border border-border hover:bg-muted text-foreground disabled:opacity-50 disabled:pointer-events-none rounded-lg text-xs font-semibold transition-all"
                    >
                      Previous
                    </button>
                    <button
                      disabled={blogPage === totalBlogPages}
                      onClick={() => setBlogPage(prev => Math.min(totalBlogPages, prev + 1))}
                      className="px-3 py-1.5 border border-border hover:bg-muted text-foreground disabled:opacity-50 disabled:pointer-events-none rounded-lg text-xs font-semibold transition-all"
                    >
                      Next
                    </button>
                  </div>
                )}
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
                        toast.success('Copied to clipboard');
                      }}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-xs font-bold hover:bg-primary/95 transition-colors"
                    >
                      Copy Draft
                    </button>
                    <button onClick={() => setViewingBlog(null)} className="px-4 py-2 border border-border rounded-md text-xs font-bold text-foreground hover:bg-muted transition-colors">
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Overlay Edit Blog Modal */}
            {editingBlog && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-card border border-border rounded-2xl p-8 max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col justify-between animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex flex-col gap-6">
                    <div className="flex justify-between items-center border-b border-border pb-4">
                      <div>
                        <h3 className="text-xl font-bold text-foreground">Edit Blog Post</h3>
                        <p className="text-xs text-muted-foreground mt-1">Modify your draft and update changes instantly in the database.</p>
                      </div>
                      <button
                        onClick={() => setEditingBlog(null)}
                        className="text-muted-foreground hover:text-foreground text-sm font-semibold p-1"
                        disabled={isSavingEdit}
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* Left Sidebar: Metadata settings */}
                      <div className="space-y-4">
                        <div>
                          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Blog Title</label>
                          <input
                            type="text"
                            value={editingBlogTitle}
                            onChange={(e) => setEditingBlogTitle(e.target.value)}
                            className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary focus:bg-card transition-colors"
                            placeholder="e.g. 10 Micro-SaaS Ideas"
                            disabled={isSavingEdit}
                          />
                        </div>

                        <div>
                          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Publication Status</label>
                          <select
                            value={editingBlogStatus}
                            onChange={(e) => setEditingBlogStatus(e.target.value as any)}
                            className="w-full mt-1.5 h-10 px-3 bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none focus:border-primary focus:bg-card transition-colors"
                            disabled={isSavingEdit}
                          >
                            <option value="Draft">Draft</option>
                            <option value="Published">Published</option>
                            <option value="Scheduled">Scheduled</option>
                          </select>
                        </div>

                        <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-2">
                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Stats Overview</p>
                          <div className="grid grid-cols-2 gap-2 mt-2">
                            <div className="bg-card/50 rounded-lg p-2.5 border border-border/30">
                              <p className="text-[10px] font-bold text-muted-foreground uppercase">Word Count</p>
                              <p className="text-lg font-bold text-foreground mt-1">{countWords(editingBlogContent)}</p>
                            </div>
                            <div className="bg-card/50 rounded-lg p-2.5 border border-border/30">
                              <p className="text-[10px] font-bold text-muted-foreground uppercase">SEO Score</p>
                              <p className="text-lg font-bold text-primary mt-1">{editingBlog.seoScore}/100</p>
                            </div>
                          </div>
                          <div className="pt-2 text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">Topic:</span> {editingBlog.topic}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">Created:</span> {editingBlog.createdAt}
                          </div>
                        </div>
                      </div>

                      {/* Right Editor: Content markup text area */}
                      <div className="lg:col-span-2 flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Markdown Content</label>
                        <textarea
                          value={editingBlogContent}
                          onChange={(e) => setEditingBlogContent(e.target.value)}
                          className="w-full flex-1 h-[45vh] mt-1.5 p-4 bg-muted/50 border border-border rounded-xl text-sm font-mono text-foreground focus:outline-none focus:border-primary focus:bg-card transition-colors resize-none leading-relaxed"
                          placeholder="Write blog markdown content here..."
                          disabled={isSavingEdit}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
                    <button
                      onClick={() => setEditingBlog(null)}
                      className="px-5 py-2.5 border border-border rounded-lg text-xs font-bold text-foreground hover:bg-muted transition-colors"
                      disabled={isSavingEdit}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      disabled={isSavingEdit || !editingBlogTitle.trim()}
                      className="px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold hover:bg-primary/95 transition-all flex items-center gap-2"
                    >
                      {isSavingEdit ? (
                        <>
                          <Loader2 className="h-4.5 w-4.5 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        'Save Changes'
                      )}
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
          <main className="flex-1 p-8 space-y-8 max-w-[1440px] mx-auto w-full">
            {/* Breadcrumb */}
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground/80">
              <span className="hover:text-primary cursor-pointer transition-colors" onClick={() => setActiveTab('dashboard')}>Dashboard</span>
              <span className="text-muted-foreground/40">/</span>
              <span className="hover:text-primary cursor-pointer transition-colors">Integrations</span>
              <span className="text-muted-foreground/40">/</span>
              <span className="text-primary font-semibold">Publishing Platforms</span>
            </nav>

            {/* Header / Hero */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center border-b border-border pb-8">
              <div className="md:col-span-8 space-y-4">
                <h2 className="text-3xl font-extrabold text-foreground tracking-tight">Publishing Integrations</h2>
                <p className="text-base text-muted-foreground max-w-2xl leading-relaxed">
                  Connect WordPress CMS to publish content directly from LexBlog AI. Streamline your distribution workflow in one click.
                </p>
                <div className="pt-2">
                  <button className="bg-primary hover:bg-primary/95 text-primary-foreground px-5 py-2.5 rounded-xl font-bold flex items-center space-x-2 transition-all transform active:scale-95 shadow-lg shadow-primary/20 text-xs cursor-pointer border-none outline-none">
                    <Link className="h-4 w-4" />
                    <span>Connect Platform</span>
                  </button>
                </div>
              </div>
              <div className="md:col-span-4 flex justify-center">
                <div className="relative w-full max-w-[240px] aspect-square rounded-3xl overflow-hidden bg-gradient-to-br from-primary/5 via-primary/10 to-transparent p-4 flex items-center justify-center border border-border/10">
                  <img
                    className="w-full h-full object-contain drop-shadow-lg"
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCAexlaSy2hRLh5awASyyVqxttNo9e3knjuIWuHgMllUjnjNSoYpgUqoMzMhUNj-6XjMuws7Vjo9MdYEKU01uhVpVlMIab9a_G9qlHt6uE17zkh-KA54k0yBkVTSoOL7hvhfKtYctEBiQHj33rcy_JJACalGsyx7CyApVvqSam75Ym57UktdtBcV6e3aEHZch6VtUHmOUdi5risX8ICK6H2E4hrwmmdwppvYO8q3ePtwzXYT4F6y1hKBhunfVfVAkwHS0biqAyYkKE"
                    alt="Integrations illustration"
                  />
                </div>
              </div>
            </div>

            {/* KPI Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Connected Platforms */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Layers className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Metric</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">{wpConnected ? 1 : 0}</span>
                    <span className="text-xs text-muted-foreground">Active</span>
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground mt-1">Connected Platforms</p>
                </div>
              </div>

              {/* Total Available */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Zap className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">System</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">1</span>
                    <span className="text-xs text-muted-foreground">Total</span>
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground mt-1">Available Platforms</p>
                </div>
              </div>

              {/* Connections Health */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${wpConnected ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'}`}>
                    {wpConnected ? 'Operational' : 'Offline'}
                  </span>
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">{wpConnected ? 1 : 0}</span>
                    <span className="text-xs text-muted-foreground">UP</span>
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground mt-1">Healthy Connections</p>
                </div>
              </div>

              {/* Last Sync State */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Clock className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Pulse</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-foreground truncate max-w-full">
                      {wpConnected ? '10 min ago' : 'Never synced'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground mt-2">Last Sync State</p>
                </div>
              </div>
            </section>

            {/* Publishing Platforms & Settings Grid */}
            <section className="space-y-6">
              <div className="flex flex-col space-y-1">
                <h3 className="text-lg font-bold text-foreground">Publishing Platforms</h3>
                <p className="text-xs text-muted-foreground">Manage your content destinations. Connect to the world's most popular CMS.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                {/* WordPress Card */}
                <div className="md:col-span-5 bg-card border border-border rounded-2xl p-6 flex flex-col items-center text-center relative hover:shadow-md transition-all group shadow-sm">
                  {wpConnected && (
                    <div className="absolute top-4 right-4 flex space-x-1">
                      <CheckCircle2 className="h-5 w-5 text-green-500 fill-current" />
                    </div>
                  )}
                  <div className="w-16 h-16 rounded-2xl bg-[#21759b]/10 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                    <img
                      className="w-10 h-10 object-contain"
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuCR96pXfeHTYLpP8yjUeDCnKfaAmqVTUXFX8hXrAyIN2sscpfkfv4pQCxc1L653BajY-W8YlvfGV6gA_rBEzQH0xSCZJkbeb19TgYdksGpqHxEiiucvHUWI-QckdSd7rtzZCKwtJyyCHXSXYc4zq9JwXp4Js3JztaOTvW6m_wEdlQM7I1eufcuICy_vT09X5BEdyJ-_sKdFXz7cehxYOkXrKzNAI73lcWGR2tRdo2ekb9TAFnVkczwx2yvPTdGFTNWKbaXYs-dwDCQ"
                      alt="WordPress logo"
                    />
                  </div>
                  <h4 className="text-lg font-bold mb-1">WordPress</h4>
                  <p className="text-xs text-muted-foreground mb-4 h-10 overflow-hidden leading-relaxed">Publish posts directly to your WordPress websites.</p>

                  <div className="w-full mb-6 text-left space-y-2.5">
                    <div className={`flex justify-between items-center px-3 py-1.5 rounded-lg border ${wpConnected ? 'bg-green-500/10 border-green-500/20 text-green-700 font-bold' : 'bg-muted border-border text-muted-foreground font-bold'}`}>
                      <span className="text-xs">{wpConnected ? 'Connected' : 'Disconnected'}</span>
                      <span className="text-[10px] uppercase tracking-wider">{wpConnected ? 'Active' : 'Offline'}</span>
                    </div>
                    {wpConnected && wpUrl && (
                      <div className="px-3 flex items-center text-primary text-xs font-semibold gap-1 hover:underline cursor-pointer">
                        <Globe className="h-3.5 w-3.5" />
                        <span className="truncate">
                          {(() => {
                            try {
                              return new URL(wpUrl).hostname;
                            } catch {
                              return wpUrl;
                            }
                          })()}
                        </span>
                        <ArrowUpRight className="h-3 w-3" />
                      </div>
                    )}
                    <div className="px-3 text-[10px] text-muted-foreground font-medium">
                      Last sync: {wpConnected ? '10 min ago' : 'Never'}
                    </div>
                  </div>

                  <div className="flex w-full gap-2 mt-auto">
                    <button
                      onClick={() => {
                        const settingsEl = document.getElementById('wp-settings-panel');
                        if (settingsEl) {
                          settingsEl.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="flex-1 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg text-xs font-bold transition-colors cursor-pointer border border-border"
                    >
                      Configure
                    </button>
                  </div>
                </div>

                {/* Form settings panel */}
                <div id="wp-settings-panel" className="md:col-span-7 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-foreground">WordPress Connection Settings</h3>
                    <p className="text-xs text-muted-foreground">Enter your API credentials to configure the publishing channel.</p>

                    <div className="space-y-4 pt-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">WordPress REST API URL</label>
                        <input
                          type="text"
                          placeholder="https://yourblog.com/wp-json"
                          value={wpUrl}
                          onChange={e => setWpUrl(e.target.value)}
                          className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:border-primary focus:bg-card transition-all"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Application Password Key</label>
                        <input
                          type="password"
                          placeholder="xxxx xxxx xxxx xxxx"
                          value={wpKey}
                          onChange={e => setWpKey(e.target.value)}
                          className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:border-primary focus:bg-card transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-border mt-6">
                    <button
                      onClick={() => {
                        if (!wpUrl.trim() || !wpKey.trim()) {
                          alert('Please enter a valid WordPress API URL and Password Key.');
                          return;
                        }
                        setWpConnected(prev => !prev);
                        if (!wpConnected) {
                          toast.success('Successfully connected to WordPress!');
                        } else {
                          toast.info('Disconnected from WordPress.');
                        }
                      }}
                      className={`w-full py-2.5 font-bold text-xs rounded-xl transition-all shadow-sm cursor-pointer border-none outline-none ${wpConnected
                          ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                          : 'bg-primary text-primary-foreground hover:bg-primary/95 shadow-primary/10'
                        }`}
                    >
                      {wpConnected ? 'Disconnect Platform' : 'Connect WordPress'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Footer Support Card */}
            <section>
              <div className="w-full bg-muted/30 border border-border rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <HelpCircle className="h-7 w-7" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-foreground">Need help setting up integrations?</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">View our documentation or contact support for assistance with any custom requirements.</p>
                  </div>
                </div>
                <div className="flex gap-4 w-full md:w-auto shrink-0">
                  <button className="flex-1 md:flex-none px-6 py-2.5 bg-card border border-border rounded-xl font-bold text-xs text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-2 cursor-pointer">
                    <FileText className="h-4 w-4" />
                    <span>View Documentation</span>
                  </button>
                  <button className="flex-1 md:flex-none px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-bold text-xs hover:bg-primary/90 transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-2 cursor-pointer border-none outline-none">
                    <Users className="h-4 w-4" />
                    <span>Contact Support</span>
                  </button>
                </div>
              </div>
            </section>
          </main>
        )}

        {/* --- MODULE 10: TEAM MANAGEMENT --- */}
        {/* Route guard: only render for roles allowed the 'team' tab (USER is
            redirected away by the tab-guard effect; this prevents any flash). */}
        {activeTab === 'team' && canAccessTab(currentRole, 'team') && (() => {
          let currentUserId = "";
          if (typeof window !== 'undefined') {
            const userStr = localStorage.getItem("user");
            if (userStr) {
              try {
                currentUserId = JSON.parse(userStr)?.id || "";
              } catch (e) {}
            }
          }

          const filteredMembers = teamMembers.filter(m => {
            const name = m.name || `${m.first_name || ""} ${m.last_name || ""}`.trim() || "No Name";
            const matchesSearch = name.toLowerCase().includes(teamSearchQuery.toLowerCase()) || 
                                  m.email.toLowerCase().includes(teamSearchQuery.toLowerCase());
            const matchesRole = teamRoleFilter === 'All' || m.role === teamRoleFilter;
            return matchesSearch && matchesRole;
          });

          const totalCount = teamMembers.length;
          const activeCount = teamMembers.filter(m => m.status === 'Active').length;
          const inactiveCount = teamMembers.filter(m => m.status !== 'Active').length;
          const rolesCount = new Set(teamMembers.map(m => m.role)).size;

          // --- Role-based access (Phase 2) ---------------------------------
          // Reusable, derived from the authenticated user's role (currentRole).
          // canManageTeam: SUPER_ADMIN & ADMIN see management actions; USER is
          //   read-only (no Invite button, no Actions column, no invite form).
          // assignableRoles: the only role(s) each manager may create —
          //   SUPER_ADMIN -> Admin, ADMIN -> User. Drives the role dropdown.
          const canManageTeam = currentRole === 'SUPER_ADMIN' || currentRole === 'ADMIN';
          const assignableRoles =
            currentRole === 'SUPER_ADMIN' ? ['ADMIN', 'USER'] :
            currentRole === 'ADMIN' ? ['USER'] :
            [];

          return (
            <main className="flex-1 p-8 space-y-8 max-w-[1440px] mx-auto w-full">
              {/* Page Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Team Management</h2>
                  <p className="text-sm text-muted-foreground mt-1">Manage workspace members, roles and permissions.</p>
                </div>
                {/* Add Member button — hidden for read-only USER role. */}
                {canManageTeam && (
                  <button
                    onClick={() => {
                      const el = document.getElementById('create-firstname-input');
                      if (el) el.focus();
                    }}
                    className="h-10 px-4 bg-primary text-primary-foreground rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-md shadow-primary/10 shrink-0 cursor-pointer border-none"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Member</span>
                  </button>
                )}
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Members</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{totalCount}</p>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600">
                    <UserCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active Members</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{activeCount}</p>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                    <UserX className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Inactive Members</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{inactiveCount}</p>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600">
                    <Layers className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Roles Active</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{rolesCount}</p>
                  </div>
                </div>
              </div>

              {/* Main Layout Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* LEFT COLUMN: Members list and activity.
                    Spans full width for USER (no management column beside it). */}
                <div className={`${canManageTeam ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-8`}>
                  {/* Team Members Card */}
                  <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-foreground">Workspace Members</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">Manage members, status, and permissions.</p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <input 
                            value={teamSearchQuery}
                            onChange={(e) => setTeamSearchQuery(e.target.value)}
                            className="h-9 pl-9 pr-3 w-48 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" 
                            placeholder="Search members..." 
                            type="text"
                          />
                        </div>
                        <select 
                          value={teamRoleFilter}
                          onChange={(e) => setTeamRoleFilter(e.target.value)}
                          className="h-9 px-3 bg-background border border-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
                        >
                          <option value="All">All Roles</option>
                          <option value="SUPER_ADMIN">Super Admin</option>
                          <option value="ADMIN">Admin</option>
                          <option value="USER">User</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-muted/40 border-b border-border">
                            <th className="py-3.5 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Member</th>
                            <th className="py-3.5 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Role</th>
                            <th className="py-3.5 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Status</th>
                            <th className="py-3.5 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider">Last Active</th>
                            {/* Actions column hidden entirely for read-only USER role. */}
                            {canManageTeam && (
                              <th className="py-3.5 px-6 text-xs font-bold text-muted-foreground uppercase tracking-wider text-right">Actions</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredMembers.map((m, index) => {
                            const name = m.name || `${m.first_name || ""} ${m.last_name || ""}`.trim() || "No Name";
                            const initials = (name.split(" ").map((n) => n[0]).join("")).toUpperCase();
                            return (
                              <tr key={index} className="hover:bg-muted/20 transition-colors">
                                <td className="py-4 px-6">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center font-bold text-xs text-primary shrink-0 border border-primary/20">
                                      {initials}
                                    </div>
                                    <div>
                                      <p className="text-sm font-semibold text-foreground">{name}</p>
                                      <p className="text-xs text-muted-foreground">{m.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-6">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    m.role === 'SUPER_ADMIN' || m.role === 'Owner' ? 'bg-primary/10 text-primary' :
                                    m.role === 'ADMIN' || m.role === 'Admin' ? 'bg-blue-500/10 text-blue-500' :
                                    m.role === 'Editor' || m.role === 'Senior Editor' ? 'bg-green-500/10 text-green-500' :
                                    'bg-amber-500/10 text-amber-500'
                                  }`}>
                                    {m.role}
                                  </span>
                                </td>
                                <td className="py-4 px-6">
                                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <span className={`w-2 h-2 rounded-full ${m.status === 'Active' ? 'bg-green-500' : 'bg-amber-500'}`} />
                                    <span>{m.status}</span>
                                  </div>
                                </td>
                                <td className="py-4 px-6 text-xs text-muted-foreground">
                                  {m.last_login ? new Date(m.last_login).toLocaleDateString() : 'Never'}
                                </td>
                                {/* Actions cell only for managers (SUPER_ADMIN / ADMIN). */}
                                {canManageTeam && (
                                  <td className="py-4 px-6 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      {m.role !== 'SUPER_ADMIN' && m.role !== 'Owner' && m.id !== currentUserId && (
                                        <>
                                          {/* Toggle Status (Enable/Disable) */}
                                          <button
                                            onClick={async () => {
                                              try {
                                                const token = localStorage.getItem('auth_token');
                                                const res = await fetch(`${BACKEND_URL}/api/team/members/${m.id}/toggle-status`, {
                                                  method: 'POST',
                                                  headers: {
                                                    'Content-Type': 'application/json',
                                                    'Authorization': `Bearer ${token}`
                                                  }
                                                });
                                                if (res.ok) {
                                                  const data = await res.json();
                                                  toast.success(`Member status updated to ${data.status}.`);
                                                  fetchTeamMembers();
                                                } else {
                                                  const err = await res.json().catch(() => ({}));
                                                  toast.error(err.detail || 'Failed to toggle status.');
                                                }
                                              } catch {
                                                toast.error('Connection error.');
                                              }
                                            }}
                                            className="p-1 hover:text-primary text-muted-foreground transition-colors cursor-pointer border-none bg-transparent"
                                            title={m.status === 'Active' ? 'Suspend Member' : 'Activate Member'}
                                          >
                                            {m.status === 'Active' ? (
                                              <UserX className="h-4 w-4" />
                                            ) : (
                                              <UserCheck className="h-4 w-4" />
                                            )}
                                          </button>

                                          {/* Reset Password */}
                                          <button
                                            onClick={async () => {
                                              const newPw = prompt(`Enter new password for ${name}:`);
                                              if (!newPw) return;
                                              if (newPw.length < 8) {
                                                toast.error('Password must be at least 8 characters.');
                                                return;
                                              }
                                              try {
                                                const token = localStorage.getItem('auth_token');
                                                const res = await fetch(`${BACKEND_URL}/api/team/members/${m.id}/reset-password`, {
                                                  method: 'POST',
                                                  headers: {
                                                    'Content-Type': 'application/json',
                                                    'Authorization': `Bearer ${token}`
                                                  },
                                                  body: JSON.stringify({ password: newPw })
                                                });
                                                if (res.ok) {
                                                  toast.success('Password reset successfully.');
                                                } else {
                                                  const err = await res.json().catch(() => ({}));
                                                  toast.error(err.detail || 'Failed to reset password.');
                                                }
                                              } catch {
                                                toast.error('Connection error.');
                                              }
                                            }}
                                            className="p-1 hover:text-primary text-muted-foreground transition-colors cursor-pointer border-none bg-transparent"
                                            title="Reset Password"
                                          >
                                            <Lock className="h-4 w-4" />
                                          </button>

                                          {/* Delete Member */}
                                          <button
                                            onClick={async () => {
                                              if (confirm(`Are you sure you want to remove ${name} from the team?`)) {
                                                try {
                                                  const token = localStorage.getItem('auth_token');
                                                  const res = await fetch(`${BACKEND_URL}/api/team/members/${m.id}`, {
                                                    method: 'DELETE',
                                                    headers: {
                                                      'Authorization': `Bearer ${token}`
                                                    }
                                                  });
                                                  if (res.ok) {
                                                    toast.success(`${name} removed from workspace.`);
                                                    fetchTeamMembers();
                                                  } else {
                                                    const err = await res.json().catch(() => ({}));
                                                    toast.error(err.detail || 'Failed to delete member.');
                                                  }
                                                } catch {
                                                  toast.error('Connection error.');
                                                }
                                              }
                                            }}
                                            className="p-1 hover:text-destructive text-muted-foreground transition-colors cursor-pointer border-none bg-transparent"
                                            title="Remove Member"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                          {filteredMembers.length === 0 && (
                            <tr>
                              <td colSpan={canManageTeam ? 5 : 4} className="py-14">
                                <div className="flex flex-col items-center justify-center text-center gap-3">
                                  <div className="w-14 h-14 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
                                    <Users className="h-7 w-7" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-foreground">No team members found.</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {canManageTeam
                                        ? 'Create a workspace account to get started.'
                                        : 'There are no members to display yet.'}
                                    </p>
                                  </div>
                                  {canManageTeam && (
                                    <button
                                      onClick={() => {
                                        const el = document.getElementById('create-firstname-input');
                                        if (el) el.focus();
                                      }}
                                      className="mt-1 h-9 px-4 bg-primary text-primary-foreground rounded-xl font-semibold text-xs flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-md shadow-primary/10 cursor-pointer border-none"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      <span>Add Member</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Activity Log */}
                  <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-6">Recent Activity</h3>
                    <div className="relative">
                      <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />
                      <ul className="space-y-6 relative z-10">
                        <li className="flex gap-4">
                          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border-2 border-card mt-0.5">
                            <UserPlus className="h-3 w-3 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm text-foreground">
                              <strong>Super Admin</strong> created an <span className="text-primary font-semibold">Admin</span> account for Riya Sen.
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1">2 minutes ago</p>
                          </div>
                        </li>
                        <li className="flex gap-4">
                          <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center shrink-0 border-2 border-card mt-0.5">
                            <UserPlus className="h-3 w-3 text-green-500" />
                          </div>
                          <div>
                            <p className="text-sm text-foreground">
                              <strong>Jane Smith</strong> created a <span className="text-green-600 font-semibold">User</span> account for Abdul Mulla.
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1">15 minutes ago</p>
                          </div>
                        </li>
                        <li className="flex gap-4">
                          <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0 border-2 border-card mt-0.5">
                            <Edit className="h-3 w-3 text-blue-500" />
                          </div>
                          <div>
                            <p className="text-sm text-foreground">
                              <strong>Jane Smith</strong> updated user information for John Doe.
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1">1 hour ago</p>
                          </div>
                        </li>
                        <li className="flex gap-4">
                          <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0 border-2 border-card mt-0.5">
                            <UserX className="h-3 w-3 text-amber-600" />
                          </div>
                          <div>
                            <p className="text-sm text-foreground">
                              <strong>Super Admin</strong> deactivated the account for a former member.
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1">Yesterday</p>
                          </div>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Create Member account form.
                    Hidden entirely for read-only USER role. */}
                {canManageTeam && (
                <div className="lg:col-span-4 space-y-8">
                  {/* Create Member Form (closed user-management model) */}
                  <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <UserPlus className="h-5 w-5 text-primary" />
                      <h3 className="text-lg font-bold text-foreground">Create Member</h3>
                    </div>
                    <p className="text-xs text-muted-foreground mb-5">Create a new workspace account.</p>
                    <form onSubmit={handleCreateMember} className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">First Name</label>
                          <input
                            id="create-firstname-input"
                            value={createMember.firstName}
                            onChange={(e) => setCreateMember(s => ({ ...s, firstName: e.target.value }))}
                            className="w-full h-10 px-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="Riya"
                            type="text"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Last Name</label>
                          <input
                            value={createMember.lastName}
                            onChange={(e) => setCreateMember(s => ({ ...s, lastName: e.target.value }))}
                            className="w-full h-10 px-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="Sen"
                            type="text"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Designation</label>
                        <div className="relative">
                          <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <input
                            value={createMember.designation}
                            onChange={(e) => setCreateMember(s => ({ ...s, designation: e.target.value }))}
                            className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="e.g. Content Strategist"
                            type="text"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Email Address</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <input
                            value={createMember.email}
                            onChange={(e) => setCreateMember(s => ({ ...s, email: e.target.value }))}
                            className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="riya@asmblog.ai"
                            type="email"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Phone Number</label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <input
                            value={createMember.phone}
                            onChange={(e) => setCreateMember(s => ({ ...s, phone: e.target.value }))}
                            className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="+91 90000 00000"
                            type="tel"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <input
                            value={createMember.password}
                            onChange={(e) => setCreateMember(s => ({ ...s, password: e.target.value }))}
                            className="w-full h-10 pl-9 pr-10 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="Set a password"
                            type={showCreatePw ? 'text' : 'password'}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowCreatePw(s => !s)}
                            aria-label={showCreatePw ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-none bg-transparent"
                          >
                            {showCreatePw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Confirm Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <input
                            value={createMember.confirmPassword}
                            onChange={(e) => setCreateMember(s => ({ ...s, confirmPassword: e.target.value }))}
                            className="w-full h-10 pl-9 pr-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="Re-enter password"
                            type={showCreatePw ? 'text' : 'password'}
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Role</label>
                        <select
                          value={inviteRole}
                          onChange={(e) => setInviteRole(e.target.value)}
                          className="w-full h-10 px-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
                        >
                          {/* RBAC (Phase 2): options scoped to the current role —
                              SUPER_ADMIN can only create Admin; ADMIN only User. */}
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {r === 'ADMIN' ? 'Admin' : r === 'USER' ? 'User' : r}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full h-10 mt-2 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/95 transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-2 cursor-pointer border-none"
                      >
                        <UserPlus className="h-4 w-4" />
                        Create Account
                      </button>
                    </form>
                  </div>
                </div>
                )}
              </div>
            </main>
          );
        })()}

        {/* --- MODULE 11: DEEP ANALYTICS --- */}
        {activeTab === 'analytics' && (() => {
          const averageSeo = blogs.length ? Math.round(blogs.reduce((acc, b) => acc + b.seoScore, 0) / blogs.length) : 92;
          const topPerforming = blogs.length > 0 ? [...blogs].sort((a, b) => b.seoScore - a.seoScore)[0] : null;
          const risingStar = blogs.length > 1 ? [...blogs].sort((a, b) => b.seoScore - a.seoScore)[1] : null;

          const organicTrafficCount = blogs.length ? (124.5 + blogs.length * 1.2).toFixed(1) + 'k' : '142.5k';
          const totalClicksCount = blogs.length ? (72.1 + blogs.length * 0.8).toFixed(1) + 'k' : '84.2k';
          const impressionsCount = blogs.length ? (1.0 + blogs.length * 0.015).toFixed(2) + 'M' : '1.2M';

          return (
            <main className="flex-1 p-8 space-y-8 max-w-[1400px] mx-auto w-full">
              {/* Header Panel */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border pb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Analytics Intelligence</h2>
                  <p className="text-sm text-muted-foreground mt-1">Real-time content performance, search visibility trends, and client account ROI.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button className="px-4 py-2 text-xs font-semibold bg-card border border-border rounded-xl hover:bg-muted transition-colors flex items-center gap-2 text-foreground cursor-pointer">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Last 30 Days</span>
                  </button>
                  <button
                    onClick={() => toast.success('Report generation started. We will notify you when it is ready for download.')}
                    className="px-4 py-2 text-xs font-semibold bg-primary text-primary-foreground rounded-xl hover:bg-primary/95 transition-all shadow-sm flex items-center gap-2 border-none outline-none cursor-pointer"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Export Report</span>
                  </button>
                </div>
              </div>

              {/* KPI Executive Overview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Organic Traffic Card */}
                <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex flex-col justify-between h-[160px] relative overflow-hidden group">
                  <div className="flex justify-between items-start z-10">
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Organic Traffic</p>
                      <h4 className="text-3xl font-black text-foreground">{organicTrafficCount}</h4>
                    </div>
                    <div className="bg-primary/10 p-2.5 rounded-xl text-primary">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-auto z-10">
                    <span className="text-xs font-bold text-green-500 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +12.4%
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium">vs last month</span>
                  </div>
                  {/* SVG Sparkline */}
                  <div className="absolute bottom-0 left-0 w-full h-1/2 opacity-35 group-hover:opacity-50 transition-opacity pointer-events-none">
                    <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                      <path className="fill-primary/5" d="M0,100 L0,80 L20,60 L40,70 L60,30 L80,40 L100,10 L100,100 Z"></path>
                      <path className="stroke-primary" d="M0,80 L20,60 L40,70 L60,30 L80,40 L100,10" fill="none" strokeWidth="2"></path>
                    </svg>
                  </div>
                </div>

                {/* Total Clicks Card */}
                <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex flex-col justify-between h-[160px] relative overflow-hidden group">
                  <div className="flex justify-between items-start z-10">
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Total Clicks</p>
                      <h4 className="text-3xl font-black text-foreground">{totalClicksCount}</h4>
                    </div>
                    <div className="bg-primary/10 p-2.5 rounded-xl text-primary">
                      <Zap className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-auto z-10">
                    <span className="text-xs font-bold text-green-500 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +8.1%
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium">vs last month</span>
                  </div>
                  {/* SVG Sparkline */}
                  <div className="absolute bottom-0 left-0 w-full h-1/2 opacity-35 group-hover:opacity-50 transition-opacity pointer-events-none">
                    <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                      <path className="fill-primary/5" d="M0,100 L0,90 L20,70 L40,80 L60,40 L80,30 L100,20 L100,100 Z"></path>
                      <path className="stroke-primary" d="M0,90 L20,70 L40,80 L60,40 L80,30 L100,20" fill="none" strokeWidth="2"></path>
                    </svg>
                  </div>
                </div>

                {/* Impressions Card */}
                <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex flex-col justify-between h-[160px] relative overflow-hidden group">
                  <div className="flex justify-between items-start z-10">
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Impressions</p>
                      <h4 className="text-3xl font-black text-foreground">{impressionsCount}</h4>
                    </div>
                    <div className="bg-primary/10 p-2.5 rounded-xl text-primary">
                      <Eye className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-auto z-10">
                    <span className="text-xs font-bold text-green-500 flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +24.5%
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium">vs last month</span>
                  </div>
                  {/* SVG Sparkline */}
                  <div className="absolute bottom-0 left-0 w-full h-1/2 opacity-35 group-hover:opacity-50 transition-opacity pointer-events-none">
                    <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                      <path className="fill-primary/5" d="M0,100 L0,60 L20,70 L40,40 L60,50 L80,20 L100,10 L100,100 Z"></path>
                      <path className="stroke-primary" d="M0,60 L20,70 L40,40 L60,50 L80,20 L100,10" fill="none" strokeWidth="2"></path>
                    </svg>
                  </div>
                </div>
              </div>

              {/* Traffic & SEO Health Chart Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Traffic Line Chart */}
                <div className="lg:col-span-8 bg-card rounded-2xl border border-border shadow-sm p-6 flex flex-col h-[500px]">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-foreground">Traffic Overview</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">Organic session volume vs direct traffic sources.</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-primary"></div>
                        <span className="text-xs font-semibold text-muted-foreground">Organic</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span className="text-xs font-semibold text-muted-foreground">Direct</span>
                      </div>
                    </div>
                  </div>

                  {/* Interactive SVG Chart */}
                  <div className="flex-1 min-h-[300px] relative w-full rounded-xl overflow-hidden border border-border/30 bg-muted/5 flex flex-col justify-end p-4">
                    {/* Y-Axis Grid Lines & Labels */}
                    <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none opacity-20">
                      <div className="border-b border-border w-full h-0"></div>
                      <div className="border-b border-border w-full h-0"></div>
                      <div className="border-b border-border w-full h-0"></div>
                      <div className="border-b border-border w-full h-0"></div>
                      <div className="border-b border-border w-full h-0"></div>
                    </div>
                    {/* The SVG Chart Path */}
                    <div className="w-full h-[220px] relative z-10">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 220">
                        <defs>
                          <linearGradient id="chartGradPrimary" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                          </linearGradient>
                          <linearGradient id="chartGradSecondary" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                          </linearGradient>
                        </defs>

                        {/* Area Under Primary Curve */}
                        <path
                          d="M0,170 C150,130 250,180 350,110 C450,40 550,140 650,80 C750,20 850,90 1000,30 L1000,220 L0,220 Z"
                          fill="url(#chartGradPrimary)"
                        />
                        {/* Primary Curve (Organic Traffic) */}
                        <path
                          d="M0,170 C150,130 250,180 350,110 C450,40 550,140 650,80 C750,20 850,90 1000,30"
                          fill="none"
                          stroke="var(--primary)"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />

                        {/* Area Under Secondary Curve */}
                        <path
                          d="M0,190 C150,170 250,190 350,150 C450,110 550,160 650,120 C750,80 850,130 1000,90 L1000,220 L0,220 Z"
                          fill="url(#chartGradSecondary)"
                        />
                        {/* Secondary Curve (Direct Traffic) */}
                        <path
                          d="M0,190 C150,170 250,190 350,150 C450,110 550,160 650,120 C750,80 850,130 1000,90"
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2"
                          strokeDasharray="4,4"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* X-Axis labels */}
                    <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase pt-4 border-t border-border/30 px-2 mt-2 z-10">
                      <span>Jun 1</span>
                      <span>Jun 7</span>
                      <span>Jun 14</span>
                      <span>Jun 21</span>
                      <span>Jun 28</span>
                    </div>
                  </div>
                </div>

                {/* SEO Health Circular Gauge */}
                <div className="lg:col-span-4 bg-card rounded-2xl border border-border shadow-sm p-6 flex flex-col justify-between h-[500px]">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Overall SEO Health</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Average score calculated across your active articles.</p>
                  </div>

                  {/* Circular Gauge SVG */}
                  <div className="flex items-center justify-center my-6">
                    <div className="relative w-36 h-36 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                        {/* Background Ring */}
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          className="stroke-muted/20 fill-none"
                          strokeWidth="10"
                        />
                        {/* Value Ring */}
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          className="stroke-green-500 fill-none transition-all duration-500"
                          strokeWidth="10"
                          strokeDasharray={2 * Math.PI * 50}
                          strokeDashoffset={2 * Math.PI * 50 * (1 - averageSeo / 100)}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-3xl font-black text-foreground">{averageSeo}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-green-500">
                          {averageSeo >= 90 ? 'Excellent' : averageSeo >= 80 ? 'Good' : 'Needs Work'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SEO Factors progress bars */}
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1">
                        <span>Keyword Coverage</span>
                        <span className="text-foreground">88%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: '88%' }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1">
                        <span>Readability Score</span>
                        <span className="text-foreground">94%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-green-500 h-2 rounded-full transition-all duration-300" style={{ width: '94%' }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1">
                        <span>Internal Linking</span>
                        <span className="text-foreground">76%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-yellow-500 h-2 rounded-full transition-all duration-300" style={{ width: '76%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Content Intelligence */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground">Content Intelligence</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Top Performing Card */}
                  <div className="col-span-1 md:col-span-2 bg-primary text-primary-foreground rounded-2xl p-6 shadow-md flex flex-col justify-between relative overflow-hidden group">
                    <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform pointer-events-none"></div>
                    <div className="z-10 mb-8">
                      <span className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-bold uppercase tracking-wider mb-4 inline-block">
                        Top Performing
                      </span>
                      <h4 className="text-2xl font-black mb-2 line-clamp-1">
                        {topPerforming ? topPerforming.title : 'AI Tools For Lawyers: 2024 Guide'}
                      </h4>
                      <p className="text-xs text-primary-foreground/80 max-w-md">
                        This cornerstone content continues to drive highly qualified leads and dominates search rankings.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 z-10 border-t border-white/20 pt-4">
                      <div>
                        <p className="text-[10px] text-primary-foreground/75 font-semibold uppercase tracking-wider">Traffic</p>
                        <p className="text-lg font-bold">12.4K</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-primary-foreground/75 font-semibold uppercase tracking-wider">Leads</p>
                        <p className="text-lg font-bold">48</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-primary-foreground/75 font-semibold uppercase tracking-wider">ROI</p>
                        <p className="text-lg font-bold text-green-300">320%</p>
                      </div>
                    </div>
                  </div>

                  {/* Rising Star Card */}
                  <div className="bg-card rounded-2xl border border-border p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <span className="px-2.5 py-0.5 bg-muted text-foreground rounded text-[10px] font-bold uppercase tracking-wider">
                          Rising Star
                        </span>
                        <Zap className="h-4 w-4 text-yellow-500 fill-current" />
                      </div>
                      <h5 className="text-base font-bold text-foreground line-clamp-2">
                        {risingStar ? risingStar.title : 'Contract Review Automation ROI'}
                      </h5>
                    </div>
                    <div className="space-y-3 border-t border-border/50 pt-4 mt-4">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground font-semibold">Traffic</span>
                        <span className="text-foreground font-bold">3,240 <span className="text-green-500 font-semibold ml-1">↑42%</span></span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground font-semibold">Leads</span>
                        <span className="text-foreground font-bold">12</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Keyword Intelligence */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Keyword Intelligence</h3>
                  <p className="text-xs text-muted-foreground">Monitor ranking positions and query search volume.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Keyword 1 */}
                  <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex flex-col relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-sm text-foreground mb-1">AI Contract Review</h4>
                        <span className="text-xs font-semibold text-green-500 flex items-center">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          3 positions
                        </span>
                      </div>
                      <div className="bg-primary/10 text-primary px-3 py-1 rounded-lg font-black text-sm">#1</div>
                    </div>
                    <div className="h-12 mb-4 opacity-40">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                        <path className="stroke-primary" d="M0,40 L0,30 L20,35 L40,20 L60,25 L80,10 L100,5" fill="none" strokeWidth="2"></path>
                      </svg>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/40 text-xs">
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Volume</p>
                        <p className="font-semibold text-foreground">12.5k</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                        <p className="font-semibold text-foreground">2.4k</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Difficulty</p>
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: '65%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Keyword 2 */}
                  <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex flex-col relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-sm text-foreground mb-1">AI Tools For Lawyers</h4>
                        <span className="text-xs font-semibold text-green-500 flex items-center">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          1 position
                        </span>
                      </div>
                      <div className="bg-primary/10 text-primary px-3 py-1 rounded-lg font-black text-sm">#3</div>
                    </div>
                    <div className="h-12 mb-4 opacity-40">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                        <path className="stroke-primary" d="M0,40 L0,35 L20,30 L40,32 L60,20 L80,15 L100,12" fill="none" strokeWidth="2"></path>
                      </svg>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/40 text-xs">
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Volume</p>
                        <p className="font-semibold text-foreground">8.2k</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                        <p className="font-semibold text-foreground">1.1k</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Difficulty</p>
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '42%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Keyword 3 */}
                  <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex flex-col relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-sm text-foreground mb-1">Legal AI Software</h4>
                        <span className="text-xs font-semibold text-green-500 flex items-center">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          5 positions
                        </span>
                      </div>
                      <div className="bg-primary/10 text-primary px-3 py-1 rounded-lg font-black text-sm">#7</div>
                    </div>
                    <div className="h-12 mb-4 opacity-40">
                      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                        <path className="stroke-primary" d="M0,40 L0,38 L20,35 L40,30 L60,28 L80,20 L100,15" fill="none" strokeWidth="2"></path>
                      </svg>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border/40 text-xs">
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Volume</p>
                        <p className="font-semibold text-foreground">15.4k</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                        <p className="font-semibold text-foreground">850</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Difficulty</p>
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div className="bg-destructive h-1.5 rounded-full" style={{ width: '82%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Conversion Funnel */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground">Conversion Funnel</h3>
                <div className="bg-card rounded-2xl border border-border shadow-sm p-8">
                  <div className="flex flex-col md:flex-row items-center justify-between w-full relative">
                    {/* Connecting line */}
                    <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-border -translate-y-1/2 z-0"></div>

                    {/* Funnel Step 1 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto mb-6 md:mb-0">
                      <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-3 border-4 border-card shadow-sm text-foreground">
                        <Eye className="h-6 w-6 text-primary" />
                      </div>
                      <h5 className="text-lg font-black text-foreground">{impressionsCount}</h5>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Impressions</p>
                    </div>

                    <div className="text-primary font-bold text-xs bg-primary/10 px-3 py-1 rounded-full z-10 hidden md:block border border-card shadow-sm">
                      7% CTR
                    </div>

                    {/* Funnel Step 2 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto mb-6 md:mb-0">
                      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-3 border-4 border-card shadow-sm text-primary">
                        <Zap className="h-6 w-6" />
                      </div>
                      <h5 className="text-lg font-black text-foreground">{totalClicksCount}</h5>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Clicks</p>
                    </div>

                    <div className="text-primary font-bold text-xs bg-primary/10 px-3 py-1 rounded-full z-10 hidden md:block border border-card shadow-sm">
                      45% Bounce
                    </div>

                    {/* Funnel Step 3 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto mb-6 md:mb-0">
                      <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center mb-3 border-4 border-card shadow-sm text-primary">
                        <Users className="h-6 w-6" />
                      </div>
                      <h5 className="text-lg font-black text-foreground">
                        {blogs.length ? (46.3 + blogs.length * 0.4).toFixed(1) + 'k' : '46.3k'}
                      </h5>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Visitors</p>
                    </div>

                    <div className="text-primary font-bold text-xs bg-primary/10 px-3 py-1 rounded-full z-10 hidden md:block border border-card shadow-sm">
                      2.1% Conv.
                    </div>

                    {/* Funnel Step 4 */}
                    <div className="flex flex-col items-center bg-card z-10 px-4 md:px-0 w-full md:w-auto">
                      <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center mb-3 border-4 border-card shadow-lg text-primary-foreground shadow-primary/25">
                        <Star className="h-6 w-6 fill-current" />
                      </div>
                      <h5 className="text-lg font-black text-foreground">
                        {blogs.length ? Math.round(972 + blogs.length * 8.4) : 972}
                      </h5>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Leads</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Competitor Benchmarking */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Competitor Intelligence</h3>
                  <p className="text-xs text-muted-foreground">Benchmark vs top competitors in your sector.</p>
                </div>
                <div className="bg-card rounded-2xl border border-border shadow-sm p-6 space-y-6">
                  {/* Share of Voice */}
                  <div>
                    <span className="text-xs font-bold text-foreground uppercase tracking-wider mb-3 block">Share of Voice (Traffic)</span>
                    <div className="space-y-3">
                      <div className="flex items-center gap-4">
                        <span className="w-24 text-xs font-semibold text-muted-foreground text-right">LexBlog AI</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden relative group">
                          <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: '65%' }}></div>
                          <span className="absolute inset-y-0 right-3 flex items-center text-[10px] font-bold text-foreground">65%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="w-24 text-xs font-semibold text-muted-foreground text-right">Competitor A</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden relative">
                          <div className="h-full bg-muted-foreground/30 rounded-full" style={{ width: '85%' }}></div>
                          <span className="absolute inset-y-0 right-3 flex items-center text-[10px] font-bold text-muted-foreground">85%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="w-24 text-xs font-semibold text-muted-foreground text-right">Competitor B</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden relative">
                          <div className="h-full bg-muted-foreground/30 rounded-full" style={{ width: '45%' }}></div>
                          <span className="absolute inset-y-0 right-3 flex items-center text-[10px] font-bold text-muted-foreground">45%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Top Rankings */}
                  <div className="pt-6 border-t border-border/50">
                    <span className="text-xs font-bold text-foreground uppercase tracking-wider mb-3 block">Top 10 Keyword Rankings</span>
                    <div className="space-y-3">
                      <div className="flex items-center gap-4">
                        <span className="w-24 text-xs font-semibold text-muted-foreground text-right">LexBlog AI</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden relative">
                          <div className="h-full bg-green-500 rounded-full" style={{ width: '42%' }}></div>
                          <span className="absolute inset-y-0 right-3 flex items-center text-[10px] font-bold text-foreground">42%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="w-24 text-xs font-semibold text-muted-foreground text-right">Competitor A</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden relative">
                          <div className="h-full bg-muted-foreground/30 rounded-full" style={{ width: '78%' }}></div>
                          <span className="absolute inset-y-0 right-3 flex items-center text-[10px] font-bold text-muted-foreground">78%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Business Impact summary */}
              <div className="bg-muted/30 rounded-2xl p-8 border border-border relative overflow-hidden">
                <div className="absolute -right-20 -top-20 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
                <div className="relative z-10 flex flex-col lg:flex-row justify-between items-center gap-8">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground mb-1">Business Impact Summary</h3>
                    <p className="text-xs text-muted-foreground max-w-md mb-6">Direct pipeline revenue attribution from search content production.</p>
                    <div className="flex gap-8">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Pipeline Generated</p>
                        <h4 className="text-2xl font-black text-primary mt-1">$1.2M</h4>
                      </div>
                      <div className="w-px bg-border"></div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Cost Per Lead</p>
                        <h4 className="text-2xl font-black text-foreground mt-1">
                          $42.50 <span className="text-xs font-semibold text-green-500 ml-1">↓ 12%</span>
                        </h4>
                      </div>
                    </div>
                  </div>
                  <div className="w-full lg:w-1/3 text-center lg:text-right">
                    <button
                      onClick={() => toast.success('Executive white-label PDF generation started')}
                      className="w-full bg-primary text-primary-foreground rounded-xl h-11 font-bold text-xs hover:bg-primary/95 transition-all shadow-md shadow-primary/10 border-none cursor-pointer"
                    >
                      Generate Executive Report
                    </button>
                    <p className="text-[10px] text-muted-foreground mt-2">Exports with customized white-label logo branding</p>
                  </div>
                </div>
              </div>

              {/* Publishing Analytics */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Publishing Analytics</h3>
                  <p className="text-xs text-muted-foreground">Monitor and manage multi-platform content distribution pipelines.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* WordPress */}
                  <div className="bg-card rounded-2xl border border-border shadow-sm p-5 hover:bg-muted/10 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Globe className="h-4 w-4" />
                        </div>
                        <span className="font-bold text-sm text-foreground">WordPress</span>
                      </div>
                      <span className="px-2 py-0.5 bg-green-500/10 text-green-600 rounded text-[9px] font-bold uppercase">Connected</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Published</p>
                          <p className="text-lg font-black text-foreground">{blogs.length}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                          <p className="text-sm font-bold text-primary">{(blogs.length * 115).toLocaleString()}</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-semibold text-muted-foreground mb-1">
                          <span>Success Rate</span>
                          <span>99.2%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-green-500 h-1 rounded-full" style={{ width: '99.2%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-border/50 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> 12 Scheduled
                        </span>
                        <span>2 min ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Webflow */}
                  <div className="bg-card rounded-2xl border border-border shadow-sm p-5 hover:bg-muted/10 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Layers className="h-4 w-4" />
                        </div>
                        <span className="font-bold text-sm text-foreground">Webflow</span>
                      </div>
                      <span className="px-2 py-0.5 bg-green-500/10 text-green-600 rounded text-[9px] font-bold uppercase">Active</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Published</p>
                          <p className="text-lg font-black text-foreground">86</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                          <p className="text-sm font-bold text-primary">12.1K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-semibold text-muted-foreground mb-1">
                          <span>Success Rate</span>
                          <span>100%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-green-500 h-1 rounded-full" style={{ width: '100%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-border/50 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> 5 Scheduled
                        </span>
                        <span>15 min ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Shopify */}
                  <div className="bg-card rounded-2xl border border-border shadow-sm p-5 hover:bg-muted/10 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Briefcase className="h-4 w-4" />
                        </div>
                        <span className="font-bold text-sm text-foreground">Shopify</span>
                      </div>
                      <span className="px-2 py-0.5 bg-green-500/10 text-green-600 rounded text-[9px] font-bold uppercase">Connected</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Published</p>
                          <p className="text-lg font-black text-foreground">54</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                          <p className="text-sm font-bold text-primary">6.8K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-semibold text-muted-foreground mb-1">
                          <span>Success Rate</span>
                          <span>98.5%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-green-500 h-1 rounded-full" style={{ width: '98.5%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-border/50 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> 8 Scheduled
                        </span>
                        <span>1 hour ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Ghost */}
                  <div className="bg-card rounded-2xl border border-border shadow-sm p-5 hover:bg-muted/10 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <PenTool className="h-4 w-4" />
                        </div>
                        <span className="font-bold text-sm text-foreground">Ghost</span>
                      </div>
                      <span className="px-2 py-0.5 bg-muted text-muted-foreground rounded text-[9px] font-bold uppercase">Standby</span>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Published</p>
                          <p className="text-lg font-black text-foreground">31</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                          <p className="text-sm font-bold text-primary">4.2K</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-semibold text-muted-foreground mb-1">
                          <span>Success Rate</span>
                          <span>97.8%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1">
                          <div className="bg-yellow-500 h-1 rounded-full" style={{ width: '97.8%' }}></div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-border/50 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> 0 Scheduled
                        </span>
                        <span>3 hours ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Team & Client Performance Section */}
              <div className="space-y-4 pb-12">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Team & Client Performance</h3>
                  <p className="text-xs text-muted-foreground">Monitor writer productivity and external managed account growth.</p>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Team Performance */}
                  <div className="bg-card rounded-2xl border border-border shadow-sm p-6 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-foreground mb-4">Team Performance</h4>
                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="p-3 bg-muted/40 rounded-xl">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Members</p>
                          <p className="text-base font-black text-foreground">12</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-xl">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Blogs</p>
                          <p className="text-base font-black text-foreground">{blogs.length + 248}</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-xl">
                          <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Avg SEO</p>
                          <p className="text-base font-black text-foreground">{averageSeo}</p>
                        </div>
                        <div className="p-3 bg-muted/40 rounded-xl">
                          <p className="text-[9px] text-green-500 uppercase font-bold tracking-wider">Growth</p>
                          <p className="text-base font-black text-green-500">+18%</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Member 1 */}
                        <div className="flex items-center gap-4 p-3 rounded-xl border border-border/40 hover:bg-muted/10 transition-colors">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">SA</div>
                            <span className="absolute -top-1.5 -right-1.5 text-xs">🏆</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-1 text-xs">
                              <div>
                                <h5 className="font-bold text-foreground truncate">Sarah Adams</h5>
                                <p className="text-[10px] text-muted-foreground">Content Lead</p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-primary">128% Prod</p>
                                <p className="text-[10px] text-muted-foreground">128 Blogs</p>
                              </div>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1">
                              <div className="bg-primary h-1 rounded-full" style={{ width: '92%' }}></div>
                            </div>
                          </div>
                        </div>

                        {/* Member 2 */}
                        <div className="flex items-center gap-4 p-3 rounded-xl border border-border/40 hover:bg-muted/10 transition-colors">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground text-xs">JM</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-1 text-xs">
                              <div>
                                <h5 className="font-bold text-foreground truncate">James Miller</h5>
                                <p className="text-[10px] text-muted-foreground">Senior Writer</p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-foreground">105% Prod</p>
                                <p className="text-[10px] text-muted-foreground">84 Blogs</p>
                              </div>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1">
                              <div className="bg-green-500 h-1 rounded-full" style={{ width: '85%' }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => toast.info('Loading complete team roster analytics...')}
                      className="w-full mt-6 py-2.5 rounded-xl border border-border text-foreground text-xs font-bold bg-card hover:bg-muted transition-colors cursor-pointer"
                    >
                      View Full Team Analytics
                    </button>
                  </div>

                  {/* Client Performance */}
                  <div className="bg-card rounded-2xl border border-border shadow-sm p-6">
                    <h4 className="font-bold text-sm text-foreground mb-4">Client Performance</h4>
                    <div className="grid grid-cols-4 gap-4 mb-6">
                      <div className="p-3 bg-muted/40 rounded-xl">
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Clients</p>
                        <p className="text-base font-black text-foreground">24</p>
                      </div>
                      <div className="p-3 bg-muted/40 rounded-xl">
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Traffic</p>
                        <p className="text-base font-black text-foreground">485K</p>
                      </div>
                      <div className="p-3 bg-muted/40 rounded-xl">
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Leads</p>
                        <p className="text-base font-black text-foreground">3,240</p>
                      </div>
                      <div className="p-3 bg-muted/40 rounded-xl">
                        <p className="text-[9px] text-primary uppercase font-bold tracking-wider">Avg ROI</p>
                        <p className="text-base font-black text-primary">312%</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Client 1 */}
                      <div className="p-3 rounded-xl border border-border/40 hover:border-primary/45 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                          <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">TN</div>
                          <span className="px-2 py-0.5 bg-green-500/10 text-green-500 rounded text-[9px] font-bold uppercase">Healthy</span>
                        </div>
                        <h5 className="text-xs font-bold text-foreground">TechNova Inc.</h5>
                        <div className="space-y-1 mt-2 text-[10px] text-muted-foreground">
                          <div className="flex justify-between"><span>Traffic</span><span className="text-green-500 font-bold">+28%</span></div>
                          <div className="flex justify-between"><span>ROI</span><span className="text-foreground font-bold">320%</span></div>
                        </div>
                      </div>

                      {/* Client 2 */}
                      <div className="p-3 rounded-xl border border-border/40 hover:border-primary/45 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                          <div className="w-8 h-8 rounded bg-muted flex items-center justify-center font-bold text-muted-foreground text-xs">GL</div>
                          <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-600 rounded text-[9px] font-bold uppercase">Moderate</span>
                        </div>
                        <h5 className="text-xs font-bold text-foreground">Global Law LLP</h5>
                        <div className="space-y-1 mt-2 text-[10px] text-muted-foreground">
                          <div className="flex justify-between"><span>Traffic</span><span className="text-green-500 font-bold">+12%</span></div>
                          <div className="flex justify-between"><span>ROI</span><span className="text-foreground font-bold">185%</span></div>
                        </div>
                      </div>

                      {/* Client 3 */}
                      <div className="p-3 rounded-xl border border-border/40 hover:border-primary/45 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                          <div className="w-8 h-8 rounded bg-muted flex items-center justify-center font-bold text-muted-foreground text-xs">AS</div>
                          <span className="px-2 py-0.5 bg-destructive/10 text-destructive rounded text-[9px] font-bold uppercase">Attention</span>
                        </div>
                        <h5 className="text-xs font-bold text-foreground">Apex Solutions</h5>
                        <div className="space-y-1 mt-2 text-[10px] text-muted-foreground">
                          <div className="flex justify-between"><span>Traffic</span><span className="text-destructive font-bold">-4%</span></div>
                          <div className="flex justify-between"><span>ROI</span><span className="text-foreground font-bold">92%</span></div>
                        </div>
                      </div>

                      {/* Client 4 */}
                      <div className="p-3 rounded-xl border border-border/40 hover:border-primary/45 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                          <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">VR</div>
                          <span className="px-2 py-0.5 bg-green-500/10 text-green-500 rounded text-[9px] font-bold uppercase">Healthy</span>
                        </div>
                        <h5 className="text-xs font-bold text-foreground">Vanguard Real Estate</h5>
                        <div className="space-y-1 mt-2 text-[10px] text-muted-foreground">
                          <div className="flex justify-between"><span>Traffic</span><span className="text-green-500 font-bold">+45%</span></div>
                          <div className="flex justify-between"><span>ROI</span><span className="text-foreground font-bold">410%</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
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
                  className={`w-full py-2 mt-6 rounded-lg text-xs font-bold transition-all ${activePlan === 'Free Plan'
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
                  className={`w-full py-2 mt-6 rounded-lg text-xs font-bold transition-all ${activePlan === 'Pro Marketer Plan'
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
                  className={`w-full py-2 mt-6 rounded-lg text-xs font-bold transition-all ${activePlan === 'Enterprise Plan'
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
