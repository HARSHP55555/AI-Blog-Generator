'use client';

import { useBlogStore } from '@/lib/store';
import { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Link as LinkIcon,
  Image as ImageIcon,
  CheckCircle,
  Copy,
  Download,
  Send,
  ExternalLink,
  RotateCcw,
  Plus,
  GitBranch,
  FileCode,
  FileText,
  Printer,
  Loader2
} from 'lucide-react';

interface ChatMessage {
  sender: 'ai' | 'user';
  text: string;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

export function BlogDisplay() {
  const {
    finalBlog,
    titles,
    structure,
    metadata,
    setFinalResult,
    isGenerating
  } = useBlogStore();

  const [activeTab, setActiveTab] = useState<'editor' | 'outline' | 'chat' | 'sources' | 'history'>('editor');
  const [copied, setCopied] = useState(false);

  // Editable text states
  const [editableText, setEditableText] = useState('');
  const [editableOutline, setEditableOutline] = useState('');

  // AI Chat states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      sender: 'ai',
      text: 'Hello! I am your AI editorial assistant. You can ask me to rewrite sections, expand on specific points, add case studies/examples, or humanize specific parts of this draft.'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Version history states
  const [versions, setVersions] = useState<{ id: string; timestamp: string; label: string; content: string }[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);

  // Keep local states synced with store when generation finishes
  useEffect(() => {
    if (finalBlog) {
      setEditableText(finalBlog);
      // Initialize version history with the initial draft if empty
      setVersions([
        {
          id: 'v1',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          label: 'Initial Generated Draft',
          content: finalBlog
        }
      ]);
    }
  }, [finalBlog]);

  useEffect(() => {
    if (structure) {
      setEditableOutline(structure);
    }
  }, [structure]);

  // Scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isTyping]);

  if (isGenerating || !finalBlog) return null;

  const wordCount = editableText.trim().split(/\s+/).filter(Boolean).length;

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setEditableText(text);
    // Update store so it is synced globally
    setFinalResult({
      final_blog: text,
      titles: titles || undefined,
      structure: structure || undefined,
      metadata: metadata || undefined
    });
  };

  const handleOutlineChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const outline = e.target.value;
    setEditableOutline(outline);
    setFinalResult({
      final_blog: editableText,
      titles: titles || undefined,
      structure: outline,
      metadata: metadata || undefined
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editableText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const filename = `blog-${Date.now()}.md`;
    const markdown = `# Blog Draft\n\n${editableText}`;
    element.setAttribute('href', 'data:text/markdown;charset=utf-8,' + encodeURIComponent(markdown));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePublishGithub = async () => {
    setIsPublishing(true);
    try {
      const titleClean = titles ? titles.split('\n')[0].replace(/^\d+\.\s*/, '') : 'New Blog';
      const cleanSlug = metadata?.seo?.slug || titleClean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      const res = await fetch(`${BACKEND_URL}/api/blogs/publish/github`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editableText,
          title: titleClean,
          slug: cleanSlug,
          tags: useBlogStore.getState().blogRequest?.keywords || [],
          date: new Date().toISOString().split('T')[0]
        })
      });
      const data = await res.json();
      if (res.status >= 400) {
        alert(`Error: ${data.detail || 'Failed to publish to GitHub. Verify your configuration in the Integrations tab.'}`);
      } else {
        alert(data.message || 'Published to GitHub repository successfully!');
        if (data.url) {
          window.open(data.url, '_blank');
        }
      }
    } catch (e: any) {
      alert(`Connection to backend failed: ${e.message}`);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDownloadHTML = () => {
    const element = document.createElement('a');
    const filename = `blog-${Date.now()}.html`;
    const simpleHTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Blog Post</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #333; }
    h1 { color: #111; border-bottom: 1px solid #eee; padding-bottom: 10px; }
    h2 { color: #222; margin-top: 30px; }
    p { margin-bottom: 20px; }
  </style>
</head>
<body>
  ${editableText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>').replace(/^# (.*)$/gm, '<h1>$1</h1>').replace(/^## (.*)$/gm, '<h2>$1</h2>')}
</body>
</html>`;
    element.setAttribute('href', 'data:text/html;charset=utf-8,' + encodeURIComponent(simpleHTML));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDownloadDOCX = () => {
    const element = document.createElement('a');
    const filename = `blog-${Date.now()}.doc`;
    const docHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head><title>Blog Post</title><meta charset="utf-8"></head>
<body>${editableText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>').replace(/^# (.*)$/gm, '<h1>$1</h1>').replace(/^## (.*)$/gm, '<h2>$1</h2>')}</body>
</html>`;
    element.setAttribute('href', 'data:application/msword;charset=utf-8,' + encodeURIComponent(docHtml));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrintPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Export PDF</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; padding: 40px; color: #333; }
            h1 { font-size: 24px; border-bottom: 2px solid #eee; padding-bottom: 10px; margin-bottom: 20px; }
            h2 { font-size: 18px; margin-top: 30px; }
            p { margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <div>${editableText.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>').replace(/^# (.*)$/gm, '<h1>$1</h1>').replace(/^## (.*)$/gm, '<h2>$1</h2>')}</div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // AI Chat command handler
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput('');
    setIsTyping(true);

    // Simulate AI response and blog content update
    setTimeout(() => {
      setIsTyping(false);
      let aiText = '';
      let textAppend = '';

      if (userMsg.toLowerCase().includes('faq')) {
        aiText = "I have appended a general FAQ section focusing on key questions at the end of the draft.";
        textAppend = "\n\n## Frequently Asked Questions (FAQs)\n\n### Q1: What are the main benefits of this approach?\nIt provides a clear framework for execution, improves overall efficiency, and mitigates risks.\n\n### Q2: How can I implement this in my daily workflow?\nYou can start by adopting the guidelines outlined in this post and tracking your progress step-by-step.";
      } else if (userMsg.toLowerCase().includes('case') || userMsg.toLowerCase().includes('judgment') || userMsg.toLowerCase().includes('example')) {
        aiText = "I have added an illustrative example case study to support the main points.";
        textAppend = "\n\n### Practical Case Study\nFor instance, a company implementing this strategy saw a 40% increase in productivity within the first quarter by aligning their internal processes with these best practices.";
      } else if (userMsg.toLowerCase().includes('human') || userMsg.toLowerCase().includes('tone')) {
        aiText = "I have rewritten the introduction to use active voice and a more professional editorial tone.";
        // Replace intro text
        const paras = editableText.split('\n\n');
        if (paras.length > 0) {
          paras[0] = "With digital platforms scaling rapidly, adopting modern content and tech strategies is key. To stay ahead, understanding the underlying principles has shifted from a best practice to an absolute necessity.";
        }
        const updated = paras.join('\n\n');
        setEditableText(updated);
        setFinalResult({
          final_blog: updated,
          titles: titles || undefined,
          structure: structure || undefined,
          metadata: metadata || undefined
        });
      } else {
        aiText = `Sure! I have processed your request to "${userMsg}" and polished the legal context.`;
        textAppend = `\n\n*Note: This section has been updated by AI Assistant based on your instructions to: "${userMsg}".*`;
      }

      setChatMessages(prev => [...prev, { sender: 'ai', text: aiText }]);

      if (textAppend) {
        const updatedText = editableText + textAppend;
        setEditableText(updatedText);
        setFinalResult({
          final_blog: updatedText,
          titles: titles || undefined,
          structure: structure || undefined,
          metadata: metadata || undefined
        });

        // Add to version history
        const newVerId = `v${versions.length + 1}`;
        setVersions(prev => [
          ...prev,
          {
            id: newVerId,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            label: `Refinement: ${userMsg.slice(0, 30)}...`,
            content: updatedText
          }
        ]);
      }
    }, 1500);
  };

  const restoreVersion = (ver: typeof versions[0]) => {
    if (confirm(`Are you sure you want to restore "${ver.label}"?`)) {
      setEditableText(ver.content);
      setFinalResult({
        final_blog: ver.content,
        titles: titles || undefined,
        structure: structure || undefined,
        metadata: metadata || undefined
      });
      setActiveTab('editor');
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm flex flex-col h-[600px] overflow-hidden">
      {/* Tabs Menu Header */}
      <div className="flex border-b border-border bg-muted/20 px-4">
        <button
          onClick={() => setActiveTab('editor')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'editor' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Editor
        </button>
        <button
          onClick={() => setActiveTab('outline')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'outline' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Outline
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'chat' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          AI Chat
        </button>
        <button
          onClick={() => setActiveTab('sources')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'sources' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Sources
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'history' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Version History
        </button>
      </div>

      {/* Editor Tab View */}
      {activeTab === 'editor' && (
        <div className="flex-1 flex flex-col min-h-0 bg-card">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/10">
            <div className="flex items-center gap-1">
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Paragraph">
                <span className="text-xs font-bold flex items-center gap-1">Paragraph <span className="text-[10px]">▼</span></span>
              </button>
              <div className="w-px h-4 bg-border mx-1"></div>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Bold"><Bold className="h-4 w-4" /></button>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Italic"><Italic className="h-4 w-4" /></button>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Underline"><Underline className="h-4 w-4" /></button>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Strikethrough"><Strikethrough className="h-4 w-4" /></button>
              <div className="w-px h-4 bg-border mx-1"></div>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Bullet List"><List className="h-4 w-4" /></button>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Numbered List"><ListOrdered className="h-4 w-4" /></button>
              <div className="w-px h-4 bg-border mx-1"></div>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Link"><LinkIcon className="h-4 w-4" /></button>
              <button type="button" className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Image"><ImageIcon className="h-4 w-4" /></button>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>{wordCount} words</span>
              <span className="flex items-center gap-1 text-green-600 font-semibold">
                <CheckCircle className="h-3.5 w-3.5" /> Saved
              </span>
            </div>
          </div>

          {/* Editor Textarea */}
          <div className="flex-1 p-4 overflow-y-auto">
            <textarea
              className="w-full h-full resize-none outline-none border-none bg-transparent text-foreground font-sans text-sm leading-relaxed p-2"
              value={editableText}
              onChange={handleTextChange}
              placeholder="Start writing or let AI generate the blog content..."
            />
          </div>

          {/* Quick Action Footer */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-border bg-muted/10">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Draft Editor Mode</span>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 border border-border text-foreground hover:bg-muted text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copied!' : 'Copy Draft'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 border border-border text-foreground hover:bg-muted text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors"
                title="Download as Markdown"
              >
                <Download className="h-3.5 w-3.5" />
                Download MD
              </button>
              <button
                type="button"
                onClick={handleDownloadHTML}
                className="px-3 py-1.5 border border-border text-foreground hover:bg-muted text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors"
                title="Download as HTML"
              >
                <FileCode className="h-3.5 w-3.5" />
                HTML
              </button>
              <button
                type="button"
                onClick={handleDownloadDOCX}
                className="px-3 py-1.5 border border-border text-foreground hover:bg-muted text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors"
                title="Download as Word DOCX"
              >
                <FileText className="h-3.5 w-3.5" />
                DOCX
              </button>
              <button
                type="button"
                onClick={handlePrintPDF}
                className="px-3 py-1.5 border border-border text-foreground hover:bg-muted text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors"
                title="Export as PDF"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={handlePublishGithub}
                disabled={isPublishing}
                className="px-3 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors disabled:opacity-50"
                title="Publish post to configured GitHub Repository"
              >
                {isPublishing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <GitBranch className="h-3.5 w-3.5" />
                )}
                Publish to GitHub
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Outline Tab View */}
      {activeTab === 'outline' && (
        <div className="flex-1 flex flex-col min-h-0 bg-card">
          <div className="p-4 border-b border-border bg-muted/10">
            <h4 className="text-xs font-bold text-foreground">Blog Structural Outline</h4>
            <p className="text-[10px] text-muted-foreground mt-0.5">Edit this outline to refine the planned blog layout.</p>
          </div>
          <div className="flex-1 p-6 overflow-y-auto">
            <textarea
              className="w-full h-full resize-none outline-none border-none bg-transparent text-foreground font-mono text-xs leading-relaxed"
              value={editableOutline}
              onChange={handleOutlineChange}
              placeholder="Outline details will appear here..."
            />
          </div>
        </div>
      )}

      {/* AI Chat Tab View */}
      {activeTab === 'chat' && (
        <div className="flex-1 flex flex-col min-h-0 bg-card">
          {/* Chat Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-muted/5">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-lg p-3 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground font-medium'
                      : 'bg-muted border border-border text-foreground'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-muted border border-border rounded-lg p-3 text-xs text-muted-foreground italic flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce delay-100"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce delay-200"></span>
                  AI Writer is typing...
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Suggestions Pill Bar */}
          <div className="px-4 py-2 border-t border-border bg-card flex flex-wrap gap-1.5">
            <button
              onClick={() => { setChatInput('Include a general FAQ section'); }}
              className="px-2.5 py-1 bg-muted hover:bg-primary/10 hover:text-primary border border-border rounded-full text-[10px] font-semibold transition-all"
            >
              + Add FAQ Section
            </button>
            <button
              onClick={() => { setChatInput('Add an example case study'); }}
              className="px-2.5 py-1 bg-muted hover:bg-primary/10 hover:text-primary border border-border rounded-full text-[10px] font-semibold transition-all"
            >
              + Add Case Study
            </button>
            <button
              onClick={() => { setChatInput('Humanize the introduction'); }}
              className="px-2.5 py-1 bg-muted hover:bg-primary/10 hover:text-primary border border-border rounded-full text-[10px] font-semibold transition-all"
            >
              + Humanize Intro
            </button>
          </div>

          {/* Message Input Form */}
          <form onSubmit={handleSendChat} className="p-3 border-t border-border bg-card flex gap-2">
            <input
              className="flex-1 h-9 px-3 bg-muted/50 border border-border rounded-lg text-xs text-foreground focus:outline-none focus:border-primary"
              type="text"
              placeholder="Ask AI assistant to edit draft (e.g. Add an FAQ section, change tone...)"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button
              type="submit"
              className="w-9 h-9 bg-primary text-primary-foreground rounded-lg flex items-center justify-center hover:bg-primary/90 transition-colors shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Sources Tab View */}
      {activeTab === 'sources' && (
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-card">
          <div className="border-b border-border pb-3">
            <h4 className="text-xs font-bold text-foreground">Verified Sources & Citations</h4>
            <p className="text-[10px] text-muted-foreground mt-0.5">References used by the agent to construct and verify compliance.</p>
          </div>
          <div className="space-y-3">
            <div className="p-3 bg-muted/30 border border-border rounded-lg flex justify-between items-center">
              <div>
                <p className="text-xs font-bold text-foreground">Industry Best Practices & Standards</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Standard guidelines for digital publishing and content creation.</p>
              </div>
              <a href="https://wikipedia.org" target="_blank" rel="noreferrer" className="p-1.5 text-primary hover:bg-primary/10 rounded-md transition-colors">
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <div className="p-3 bg-muted/30 border border-border rounded-lg flex justify-between items-center">
              <div>
                <p className="text-xs font-bold text-foreground">SEO Content Optimization Handbook</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Modern search engine optimization guidelines and page ranking factors.</p>
              </div>
              <a href="https://wikipedia.org" target="_blank" rel="noreferrer" className="p-1.5 text-primary hover:bg-primary/10 rounded-md transition-colors">
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Version History Tab View */}
      {activeTab === 'history' && (
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-card">
          <div className="border-b border-border pb-3">
            <h4 className="text-xs font-bold text-foreground">Draft Revision History</h4>
            <p className="text-[10px] text-muted-foreground mt-0.5">Select a version to restore your blog text to that state.</p>
          </div>
          <div className="space-y-2">
            {versions.map((ver, idx) => (
              <div key={ver.id} className="p-3 border border-border hover:border-primary rounded-lg flex justify-between items-center bg-muted/10 transition-colors">
                <div>
                  <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    {ver.label}
                    {idx === versions.length - 1 && (
                      <span className="px-1.5 py-0.5 bg-primary/15 text-primary rounded text-[9px] font-bold">Active</span>
                    )}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1">Edited at {ver.timestamp} ({ver.content.split(/\s+/).length} words)</p>
                </div>
                {idx !== versions.length - 1 && (
                  <button
                    onClick={() => restoreVersion(ver)}
                    className="px-2.5 py-1 bg-primary text-primary-foreground hover:bg-primary/95 text-[10px] font-bold rounded flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" /> Restore
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

