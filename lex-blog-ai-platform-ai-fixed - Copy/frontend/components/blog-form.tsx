'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useWebSocketBlog } from '@/hooks/useWebSocket';
import { useBlogStore, BlogRequest } from '@/lib/store';
import { Sparkles, Loader2, X, Plus, CheckCircle2, Circle, ArrowRight } from 'lucide-react';

export function BlogForm({ prefill }: { prefill?: any }) {
  const { connect } = useWebSocketBlog();
  const { isGenerating } = useBlogStore();

  // Inputs
  const [topic, setTopic] = useState('The Future of Artificial Intelligence: Complete Guide');
  const [tags, setTags] = useState<string[]>(['AI', 'technology', 'future']);
  const [keywordInput, setKeywordInput] = useState('');
  const [targetAudience, setTargetAudience] = useState('Entrepreneurs, tech enthusiasts, and general readers');
  const [tone, setTone] = useState<'professional' | 'simple' | 'formal' | 'conversational'>('professional');
  const [jurisdiction, setJurisdiction] = useState('');
  const [wordCount, setWordCount] = useState(1500);
  const [instructions, setInstructions] = useState('Include clear headings, subheadings, examples, key takeaways, and a detailed summary.');

  // Option states (Stitch cards)
  const [generateOutline, setGenerateOutline] = useState(true);
  const [includeFaq, setIncludeFaq] = useState(true);
  const [addTakeaways, setAddTakeaways] = useState(true);
  const [metaDescription, setMetaDescription] = useState(false);
  const [generateCta, setGenerateCta] = useState(false);
  const [internalLinking, setInternalLinking] = useState(true);

  useEffect(() => {
    if (prefill) {
      if (prefill.topic) setTopic(prefill.topic);
      if (prefill.tone) setTone(prefill.tone);
      if (prefill.word_count) setWordCount(prefill.word_count);
      if (prefill.instructions) setInstructions(prefill.instructions);
    }
  }, [prefill]);

  // Tag helper functions
  const addTag = () => {
    const trimmed = keywordInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
    }
    setKeywordInput('');
  };

  const removeTag = (indexToRemove: number) => {
    setTags(tags.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  const handleClearAll = () => {
    setTopic('');
    setTags([]);
    setKeywordInput('');
    setTargetAudience('');
    setTone('professional');
    setJurisdiction('');
    setInstructions('');
    setGenerateOutline(false);
    setIncludeFaq(false);
    setAddTakeaways(false);
    setMetaDescription(false);
    setGenerateCta(false);
    setInternalLinking(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert('Please enter a blog topic');
      return;
    }

    // Embed instructions and toggled options in the request topic for the generator agent
    let finalTopic = topic.trim();
    const instructionsList: string[] = [];
    if (instructions.trim()) instructionsList.push(instructions.trim());
    if (includeFaq) instructionsList.push("Include a comprehensive FAQ section.");
    if (addTakeaways) instructionsList.push("Include key takeaways at the top/middle.");
    if (metaDescription) instructionsList.push("Generate an SEO-optimized meta description.");
    if (generateCta) instructionsList.push("Add a practical call-to-action (CTA).");
    if (internalLinking) instructionsList.push("Provide internal linking suggestions.");

    if (instructionsList.length > 0) {
      finalTopic += "\n\n[Writing Instructions]:\n- " + instructionsList.join("\n- ");
    }

    const userStr = typeof window !== 'undefined' ? localStorage.getItem("user") : null;
    const user = userStr ? JSON.parse(userStr) : null;
    const user_id = user?.email || undefined;

    const request: BlogRequest = {
      topic: finalTopic,
      keywords: tags,
      target_audience: targetAudience.trim() || 'general public',
      tone,
      jurisdiction,
      word_count: wordCount,
      author_name: '', // Optional parameters
      author_website: '',
      user_id,
    };

    connect(request);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
      {/* Form Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Let's create your blog</h2>
          <p className="text-xs text-muted-foreground">Provide the details below and AI will generate a fully optimized article.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Topic and Keywords Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Legal Topic */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">
              Blog Topic <span className="text-destructive">*</span>
            </Label>
            <Input
              className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground focus:ring-1 focus:ring-primary focus:border-primary outline-none"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isGenerating}
              required
            />
            <div className="text-right text-[10px] text-muted-foreground">{topic.length}/200</div>
          </div>

          {/* Keywords Tag Input */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Keywords</Label>
            <div className="flex flex-wrap items-center gap-2 p-1.5 min-h-[40px] border border-border rounded-lg bg-muted/30">
              {tags.map((tag, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 bg-card border border-border rounded text-xs font-medium text-foreground">
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(idx)}
                    className="text-muted-foreground hover:text-destructive transition-colors ml-1"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                className="flex-1 bg-transparent border-none text-xs focus:ring-0 outline-none px-2 py-1 min-w-[100px]"
                placeholder={tags.length === 0 ? "+ Add keyword" : ""}
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={addTag}
                disabled={isGenerating}
              />
            </div>
            <div className="text-right text-[10px] text-muted-foreground">
              {tags.join(', ').length}/200
            </div>
          </div>
        </div>

        {/* Dropdowns Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Target Audience */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Target Audience</Label>
            <Input
              className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground focus:ring-1 focus:ring-primary focus:border-primary outline-none"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g. Entrepreneurs"
              disabled={isGenerating}
            />
          </div>

          {/* Writing Tone */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Writing Tone</Label>
            <select
              className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              value={tone}
              onChange={(e: any) => setTone(e.target.value)}
              disabled={isGenerating}
            >
              <option value="professional">Professional</option>
              <option value="simple">Simple</option>
              <option value="formal">Formal</option>
              <option value="conversational">Conversational</option>
            </select>
          </div>

          {/* Word Count */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Word Count</Label>
            <select
              className="w-full h-10 px-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              disabled={isGenerating}
            >
              <option value={650}>650 words</option>
              <option value={750}>750 words</option>
              <option value={850}>850 words</option>
              <option value={1500}>1500 words</option>
            </select>
          </div>
        </div>

        {/* Additional Instructions */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">Additional Instructions</Label>
          <textarea
            className="w-full h-20 p-3 bg-muted/30 border border-border rounded-lg text-sm text-foreground resize-none focus:ring-1 focus:ring-primary focus:border-primary outline-none"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Include latest amendments, landmark judgments, FAQs, examples, case studies..."
            disabled={isGenerating}
          />
          <div className="text-right text-[10px] text-muted-foreground">{instructions.length}/300</div>
        </div>

        {/* Options Cards Grid */}
        <div className="space-y-2">
          <Label className="text-xs font-bold text-foreground">Generation Options</Label>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Generate Outline */}
            <button
              type="button"
              onClick={() => !isGenerating && setGenerateOutline(!generateOutline)}
              className={`flex items-start gap-3 p-3 border rounded-xl text-left transition-all duration-150 ${
                generateOutline
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'border-border text-muted-foreground hover:bg-muted/10'
              }`}
            >
              {generateOutline ? (
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/60 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-foreground">Generate Outline</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">AI will create a detailed outline</div>
              </div>
            </button>

            {/* Include FAQ Section */}
            <button
              type="button"
              onClick={() => !isGenerating && setIncludeFaq(!includeFaq)}
              className={`flex items-start gap-3 p-3 border rounded-xl text-left transition-all duration-150 ${
                includeFaq
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'border-border text-muted-foreground hover:bg-muted/10'
              }`}
            >
              {includeFaq ? (
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/60 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-foreground">Include FAQ Section</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Add FAQ to the article</div>
              </div>
            </button>

            {/* Add Key Takeaways */}
            <button
              type="button"
              onClick={() => !isGenerating && setAddTakeaways(!addTakeaways)}
              className={`flex items-start gap-3 p-3 border rounded-xl text-left transition-all duration-150 ${
                addTakeaways
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'border-border text-muted-foreground hover:bg-muted/10'
              }`}
            >
              {addTakeaways ? (
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/60 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-foreground">Add Key Takeaways</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Include important points</div>
              </div>
            </button>

            {/* Generate Meta Description */}
            <button
              type="button"
              onClick={() => !isGenerating && setMetaDescription(!metaDescription)}
              className={`flex items-start gap-3 p-3 border rounded-xl text-left transition-all duration-150 ${
                metaDescription
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'border-border text-muted-foreground hover:bg-muted/10'
              }`}
            >
              {metaDescription ? (
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/60 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-foreground">Generate Meta Description</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">SEO optimized meta description</div>
              </div>
            </button>

            {/* Generate CTA */}
            <button
              type="button"
              onClick={() => !isGenerating && setGenerateCta(!generateCta)}
              className={`flex items-start gap-3 p-3 border rounded-xl text-left transition-all duration-150 ${
                generateCta
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'border-border text-muted-foreground hover:bg-muted/10'
              }`}
            >
              {generateCta ? (
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/60 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-foreground">Generate CTA</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Add call-to-action</div>
              </div>
            </button>

            {/* Internal Linking Suggestions */}
            <button
              type="button"
              onClick={() => !isGenerating && setInternalLinking(!internalLinking)}
              className={`flex items-start gap-3 p-3 border rounded-xl text-left transition-all duration-150 ${
                internalLinking
                  ? 'border-primary bg-primary/10 text-primary shadow-sm'
                  : 'border-border text-muted-foreground hover:bg-muted/10'
              }`}
            >
              {internalLinking ? (
                <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground/60 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-foreground">Internal Linking Suggestions</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Find relevant internal links</div>
              </div>
            </button>
          </div>
        </div>

        {/* Buttons footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={handleClearAll}
            disabled={isGenerating}
            className="px-4 py-2 border border-border text-foreground text-xs font-bold hover:bg-muted/30 rounded-lg transition-colors"
          >
            Clear All
          </button>
          <button
            type="submit"
            disabled={isGenerating}
            className="px-6 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-sm"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                Generate Blog
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
