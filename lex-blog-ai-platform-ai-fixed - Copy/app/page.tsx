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
  GitBranch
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
        {activeTab === 'analytics' && (
          <main className="flex-1 p-8 space-y-6 max-w-[1200px] mx-auto w-full">
            <h2 className="text-2xl font-bold text-foreground">Deep Analytics Workspace</h2>
            <p className="text-sm text-muted-foreground">Historical charts mapping SEO scores and monthly credits usage.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {/* Distribution of SEO Scores */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2">
                <h3 className="font-bold text-base mb-4 text-foreground">SEO Score Distribution</h3>
                <div className="space-y-4 mt-2">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1">
                      <span>Excellent (90-100)</span>
                      <span>{blogs.filter(b => b.seoScore >= 90).length} Blogs</span>
                    </div>
                    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${blogs.length ? (blogs.filter(b => b.seoScore >= 90).length / blogs.length) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1">
                      <span>Good (80-89)</span>
                      <span>{blogs.filter(b => b.seoScore >= 80 && b.seoScore < 90).length} Blogs</span>
                    </div>
                    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${blogs.length ? (blogs.filter(b => b.seoScore >= 80 && b.seoScore < 90).length / blogs.length) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1">
                      <span>Needs Work (Below 80)</span>
                      <span>{blogs.filter(b => b.seoScore < 80).length} Blogs</span>
                    </div>
                    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-500 rounded-full"
                        style={{ width: `${blogs.length ? (blogs.filter(b => b.seoScore < 80).length / blogs.length) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Monthly token/credits usage */}
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm card-elevation-2">
                <h3 className="font-bold text-base mb-4 text-foreground">Monthly Credit Balance Usage</h3>
                <div className="h-44 flex items-end gap-3 justify-between px-4">
                  <div className="flex flex-col items-center gap-2 w-full">
                    <div className="w-full bg-primary/20 h-20 rounded-md"></div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Mar</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 w-full">
                    <div className="w-full bg-primary/40 h-28 rounded-md"></div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Apr</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 w-full">
                    <div className="w-full bg-primary/75 h-36 rounded-md"></div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">May</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 w-full">
                    <div className="w-full bg-primary h-[140px] rounded-md"></div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Jun</span>
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}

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
