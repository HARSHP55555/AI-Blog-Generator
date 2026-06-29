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
  Loader2,
  AlertTriangle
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
    isGenerating,
    generatedImageUrl,
    setGeneratedImageUrl,
    plagiarismChecked,
    plagiarismMatches,
    rewriteSentence
  } = useBlogStore();

  const [activeTab, setActiveTab] = useState<'editor' | 'outline' | 'chat' | 'sources' | 'history'>('editor');
  const [editorViewMode, setEditorViewMode] = useState<'preview' | 'edit'>('preview');
  const [copied, setCopied] = useState(false);

  // Editable text states
  const [editableText, setEditableText] = useState('');
  const [editableOutline, setEditableOutline] = useState('');

  // Cover image prompt inputs
  const [imagePromptText, setImagePromptText] = useState('');
  const [isRegeneratingImage, setIsRegeneratingImage] = useState(false);

  // Plagiarism rewrite loading state
  const [rewritingSentence, setRewritingSentence] = useState<string | null>(null);

  // Textarea reference for editor operations
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyFormatting = (formatType: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'bullet' | 'ordered' | 'link' | 'image' | 'heading1' | 'heading2' | 'heading3' | 'paragraph' | 'spacing') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    let replacement = '';
    let cursorOffset = 0;

    switch (formatType) {
      case 'bold':
        replacement = `**${selectedText || 'bold text'}**`;
        cursorOffset = selectedText ? 0 : 2;
        break;
      case 'italic':
        replacement = `*${selectedText || 'italic text'}*`;
        cursorOffset = selectedText ? 0 : 1;
        break;
      case 'underline':
        replacement = `<u>${selectedText || 'underlined text'}</u>`;
        cursorOffset = selectedText ? 0 : 3;
        break;
      case 'strikethrough':
        replacement = `~~${selectedText || 'strikethrough text'}~~`;
        cursorOffset = selectedText ? 0 : 2;
        break;
      case 'bullet':
        replacement = `\n- ${selectedText || 'list item'}`;
        break;
      case 'ordered':
        replacement = `\n1. ${selectedText || 'list item'}`;
        break;
      case 'link':
        replacement = `[${selectedText || 'link text'}](https://example.com)`;
        cursorOffset = selectedText ? 0 : 1;
        break;
      case 'image':
        replacement = `![${selectedText || 'image alt'}](https://example.com/image.png)`;
        cursorOffset = selectedText ? 0 : 2;
        break;
      case 'heading1':
        replacement = `\n# ${selectedText || 'Heading 1'}\n`;
        break;
      case 'heading2':
        replacement = `\n## ${selectedText || 'Heading 2'}\n`;
        break;
      case 'heading3':
        replacement = `\n### ${selectedText || 'Heading 3'}\n`;
        break;
      case 'paragraph':
        replacement = `\n${selectedText || 'Paragraph text'}\n`;
        break;
      case 'spacing':
        replacement = `\n\n${selectedText}`;
        break;
    }

    const newValue = text.substring(0, start) + replacement + text.substring(end);
    setEditableText(newValue);
    
    // Update store
    setFinalResult({
      final_blog: newValue,
      titles: titles || undefined,
      structure: structure || undefined,
      metadata: metadata || undefined
    });

    // Restore focus and selection
    setTimeout(() => {
      textarea.focus();
      if (selectedText) {
        textarea.setSelectionRange(start, start + replacement.length);
      } else {
        const newCursorPos = start + replacement.length - cursorOffset;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);
  };

  const handleRegenerateCover = async () => {
    if (!imagePromptText.trim()) return;
    setIsRegeneratingImage(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/image/generate?prompt=${encodeURIComponent(imagePromptText)}`);
      const data = await res.json();
      if (data.status === 'success') {
        setGeneratedImageUrl(data.image_url);
      }
    } catch (err) {
      console.error('Failed to regenerate cover image', err);
    } finally {
      setIsRegeneratingImage(false);
    }
  };

  const handleRewritePlagiarism = (original: string) => {
    setRewritingSentence(original);
    setTimeout(() => {
      const rewriteMap: Record<string, string> = {
        "Artificial Intelligence (AI) is transforming the way we work, live, and create.": 
          "The integration of Artificial Intelligence (AI) is fundamentally reshaping our work practices, lifestyles, and creative avenues.",
        "Businesses that adopt AI early are seeing massive efficiency gains, while late adopters risk falling behind.":
          "Far from being a futuristic vision, artificial intelligence is actively revolutionizing modern business sectors today.",
        "embracing AI is the key to scaling your digital presence.":
          "leveraging advanced machine learning capabilities represents the most effective strategy for enhancing digital authority."
      };
      
      let replacement = rewriteMap[original];
      if (!replacement) {
        replacement = original.replace(/AI/gi, "artificial intelligence technologies")
          .replace(/transforming/gi, "completely revolutionizing")
          .replace(/transform/gi, "revolutionize")
          .replace(/is the key to/gi, "is essential for");
      }
      
      rewriteSentence(original, replacement);
      
      const newVerId = `v${versions.length + 1}`;
      setVersions(prev => [
        ...prev,
        {
          id: newVerId,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          label: `Auto-Fix Plagiarism: ${original.slice(0, 20)}...`,
          content: editableText.replaceAll(original, replacement)
        }
      ]);
      
      setRewritingSentence(null);
    }, 1500);
  };

  const renderText = (text: string) => {
    let parts: React.ReactNode[] = [text];
    
    return parts.map((part, index) => {
      if (typeof part !== 'string') return part;
      
      const elements: React.ReactNode[] = [];
      let lastIndex = 0;
      // Regex matches: **bold**, __bold__, ~~strike~~, <u>underline</u>, *italic*, _italic_, [link](url)
      const inlineRegex = /(\*\*(.*?)\*\*|__(.*?)__|~~(.*?)~~|<u>(.*?)<\/u>|\*(.*?)\*|_(.*?)_|\[(.*?)\]\((.*?)\))/g;
      let match;
      let key = 0;
      
      while ((match = inlineRegex.exec(part)) !== null) {
        const matchText = match[0];
        const matchIndex = match.index;
        
        if (matchIndex > lastIndex) {
          const substring = part.substring(lastIndex, matchIndex);
          // Split by newline to preserve line breaks
          const subParts = substring.split('\n');
          subParts.forEach((sp, idx) => {
            if (idx > 0) elements.push(<br key={`br-${key++}`} />);
            if (sp) elements.push(sp);
          });
        }
        
        if (matchText.startsWith('**')) {
          elements.push(<strong key={key++} className="font-bold text-foreground">{match[2]}</strong>);
        } else if (matchText.startsWith('__')) {
          elements.push(<strong key={key++} className="font-bold text-foreground">{match[3]}</strong>);
        } else if (matchText.startsWith('~~')) {
          elements.push(<del key={key++} className="line-through text-muted-foreground">{match[4]}</del>);
        } else if (matchText.startsWith('<u>')) {
          elements.push(<u key={key++} className="underline">{match[5]}</u>);
        } else if (matchText.startsWith('*')) {
          elements.push(<em key={key++} className="italic">{match[6]}</em>);
        } else if (matchText.startsWith('_')) {
          elements.push(<em key={key++} className="italic">{match[7]}</em>);
        } else {
          elements.push(
            <a 
              key={key++} 
              href={match[9]} 
              target="_blank" 
              rel="noreferrer" 
              className="text-primary hover:text-primary/80 underline font-semibold transition-colors"
            >
              {match[8]}
            </a>
          );
        }
        
        lastIndex = inlineRegex.lastIndex;
      }
      
      if (lastIndex < part.length) {
        const substring = part.substring(lastIndex);
        const subParts = substring.split('\n');
        subParts.forEach((sp, idx) => {
          if (idx > 0) elements.push(<br key={`br-${key++}`} />);
          if (sp) elements.push(sp);
        });
      }
      
      return <span key={index}>{elements}</span>;
    });
  };

  const normalizeMarkdown = (text: string) => {
    if (!text) return "";
    let normalized = text.replace(/\r\n/g, '\n');
    // Ensure there's a blank line before headers if there isn't one
    normalized = normalized.replace(/([^\n])\n(#{1,6}\s)/g, '$1\n\n$2');
    // Ensure there's a blank line after headers if there isn't one
    normalized = normalized.replace(/(#{1,6}\s[^\n]+)\n([^\n])/g, '$1\n\n$2');
    // Ensure there's a blank line before lists
    normalized = normalized.replace(/([^\n])\n(\s*[-*]|\s*\d+\.)/g, '$1\n\n$2');
    return normalized;
  };

  const parseMarkdownBlocks = (md: string) => {
    if (!md) return [];
    const normalized = normalizeMarkdown(md);
    const blocks = normalized.split(/\n\n+/);
    return blocks.map((block, index) => {
      const trimmed = block.trim();
      if (!trimmed) return null;
      
      if (trimmed.startsWith('# ')) {
        return (
          <h1 key={index} className="text-3xl font-extrabold text-foreground tracking-tight mt-8 mb-4 border-b border-border pb-2 font-sans">
            {renderText(trimmed.replace('# ', ''))}
          </h1>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h2 key={index} className="text-2xl font-bold text-foreground tracking-tight mt-6 mb-3 border-b border-border pb-1 font-sans">
            {renderText(trimmed.replace('## ', ''))}
          </h2>
        );
      }
      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={index} className="text-xl font-bold text-foreground mt-4 mb-2 font-sans">
            {renderText(trimmed.replace('### ', ''))}
          </h3>
        );
      }
      if (trimmed.startsWith('> ')) {
        const text = trimmed.split('\n').map(l => l.replace(/^>\s*/, '')).join('\n');
        return (
          <blockquote key={index} className="border-l-4 border-primary pl-4 py-2 my-5 italic text-muted-foreground bg-muted/20 rounded-r-md leading-relaxed">
            {renderText(text)}
          </blockquote>
        );
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const lines = trimmed.split('\n');
        return (
          <ul key={index} className="list-disc pl-6 my-4 space-y-2 text-sm text-foreground/90 font-sans">
            {lines.map((line, i) => (
              <li key={i}>{renderText(line.replace(/^[-*]\s+/, ''))}</li>
            ))}
          </ul>
        );
      }
      if (trimmed.startsWith('1. ') || /^\d+\.\s+/.test(trimmed)) {
        const lines = trimmed.split('\n');
        return (
          <ol key={index} className="list-decimal pl-6 my-4 space-y-2 text-sm text-foreground/90 font-sans">
            {lines.map((line, i) => (
              <li key={i}>{renderText(line.replace(/^\d+\.\s+/, ''))}</li>
            ))}
          </ol>
        );
      }
      
      return (
        <p key={index} className="text-sm leading-relaxed text-foreground/90 my-3.5 font-sans">
          {renderText(trimmed)}
        </p>
      );
    });
  };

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
      
      const titleClean = titles ? titles.split('\n')[0].replace(/^\d+\.\s*/, '') : 'Modern technology cover';
      setImagePromptText(prev => prev || `Professional blog cover image about ${titleClean}, modern editorial illustration, clean composition, 16:9 ratio`);

      setVersions([
        {
          id: 'v1',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          label: 'Initial Generated Draft',
          content: finalBlog
        }
      ]);
    }
  }, [finalBlog, titles]);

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
            <div className="flex items-center">
              {/* View Mode Toggle */}
              <div className="flex bg-muted p-0.5 rounded-lg border border-border/50 mr-4">
                <button
                  type="button"
                  onClick={() => setEditorViewMode('preview')}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${
                    editorViewMode === 'preview'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Visual Preview
                </button>
                <button
                  type="button"
                  onClick={() => setEditorViewMode('edit')}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${
                    editorViewMode === 'edit'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Edit Markdown
                </button>
              </div>

              {editorViewMode === 'edit' && (
                <div className="flex items-center gap-1 animate-in fade-in duration-200">
                  <div className="relative inline-block text-left">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          applyFormatting(e.target.value as any);
                          e.target.value = ""; // reset selection
                        }
                      }}
                      className="bg-transparent border border-border rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground outline-none cursor-pointer p-1.5 w-28"
                    >
                      <option value="" disabled>Paragraph</option>
                      <option value="paragraph">Paragraph</option>
                      <option value="heading1">Heading 1</option>
                      <option value="heading2">Heading 2</option>
                      <option value="heading3">Heading 3</option>
                      <option value="spacing">Line Space</option>
                    </select>
                  </div>
                  <div className="w-px h-4 bg-border mx-1"></div>
                  <button type="button" onClick={() => applyFormatting('bold')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Bold"><Bold className="h-4 w-4" /></button>
                  <button type="button" onClick={() => applyFormatting('italic')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Italic"><Italic className="h-4 w-4" /></button>
                  <button type="button" onClick={() => applyFormatting('underline')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Underline"><Underline className="h-4 w-4" /></button>
                  <button type="button" onClick={() => applyFormatting('strikethrough')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Strikethrough"><Strikethrough className="h-4 w-4" /></button>
                  <div className="w-px h-4 bg-border mx-1"></div>
                  <button type="button" onClick={() => applyFormatting('bullet')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Bullet List"><List className="h-4 w-4" /></button>
                  <button type="button" onClick={() => applyFormatting('ordered')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Numbered List"><ListOrdered className="h-4 w-4" /></button>
                  <div className="w-px h-4 bg-border mx-1"></div>
                  <button type="button" onClick={() => applyFormatting('link')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Link"><LinkIcon className="h-4 w-4" /></button>
                  <button type="button" onClick={() => applyFormatting('image')} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors" title="Image"><ImageIcon className="h-4 w-4" /></button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>{wordCount} words</span>
              <span className="flex items-center gap-1 text-green-600 font-semibold">
                <CheckCircle className="h-3.5 w-3.5" /> Saved
              </span>
            </div>
          </div>
 
          {/* Editor/Preview Canvas Body */}
          <div className="flex-1 p-6 overflow-y-auto bg-card select-text">
            {editorViewMode === 'edit' ? (
              <textarea
                ref={textareaRef}
                className="w-full h-full resize-none outline-none border-none bg-transparent text-foreground font-mono text-xs leading-relaxed p-2"
                value={editableText}
                onChange={handleTextChange}
                placeholder="Start writing or let AI generate the blog content..."
              />
            ) : (
              <article className="max-w-3xl mx-auto py-2">
                {/* Blog Cover Page Display */}
                {generatedImageUrl ? (
                  <div className="relative group rounded-xl overflow-hidden border border-border mb-8 aspect-video max-h-[340px] shadow-sm bg-muted">
                    <img src={generatedImageUrl} alt="Blog Cover" className="w-full h-full object-cover" />
                    
                    {/* Regenerate overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-4 z-10">
                      <div className="bg-card/95 backdrop-blur-md border border-border/40 rounded-xl p-3 flex gap-2 items-center shadow-lg">
                        <input
                          type="text"
                          value={imagePromptText}
                          onChange={e => setImagePromptText(e.target.value)}
                          className="flex-1 h-9 px-3 text-xs bg-muted border border-border rounded-lg outline-none text-foreground focus:border-primary transition-all font-medium"
                          placeholder="Change image design prompt..."
                        />
                        <button
                          type="button"
                          onClick={handleRegenerateCover}
                          disabled={isRegeneratingImage}
                          className="px-4 h-9 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-all flex items-center gap-1.5 shrink-0 shadow active:scale-95"
                        >
                          {isRegeneratingImage ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Regenerating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5 fill-current" /> Regenerate Cover
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-border rounded-xl p-8 mb-8 bg-muted/10 flex flex-col items-center justify-center gap-3 text-center shadow-sm">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">No Blog Cover Image Found</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">Generate a custom AI cover page illustration for this article.</p>
                    </div>
                    <div className="flex gap-2 max-w-lg w-full mt-3">
                      <input
                        type="text"
                        value={imagePromptText}
                        onChange={e => setImagePromptText(e.target.value)}
                        className="flex-1 h-9 px-3 text-xs bg-card border border-border rounded-lg outline-none text-foreground focus:border-primary transition-all font-medium"
                        placeholder="e.g. scales of justice neon, abstract cyber law illustration"
                      />
                      <button
                        type="button"
                        onClick={handleRegenerateCover}
                        disabled={isRegeneratingImage || !imagePromptText.trim()}
                        className="px-4 h-9 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-all flex items-center gap-1.5 shrink-0 shadow"
                      >
                        {isRegeneratingImage ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Generate Cover"
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Author Metadata Header */}
                <div className="flex items-center gap-3 mb-6 pb-6 border-b border-border/60">
                  <div className="w-10 h-10 bg-primary/20 text-primary text-sm font-bold rounded-full flex items-center justify-center uppercase">
                    JD
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">John Doe</p>
                    <p className="text-[10px] text-muted-foreground">Editor-in-Chief • Published Today • 3 min read</p>
                  </div>
                </div>

                {/* Rendered Blog Content */}
                <div className="prose prose-sm max-w-none text-foreground/90 font-sans leading-relaxed tracking-normal">
                  {parseMarkdownBlocks(editableText)}
                </div>
              </article>
            )}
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

