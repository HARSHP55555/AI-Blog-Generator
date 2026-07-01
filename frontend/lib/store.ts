import { create } from 'zustand';

export interface WorkflowStep {
  step_number: number;
  step_name: string;
  status: 'pending' | 'in_progress' | 'complete' | 'error';
  content?: string;
  progress?: number;
  timestamp?: number;
  message?: string;
}

export interface BlogRequest {
  topic: string;
  keywords: string[];
  target_audience: string;
  tone: 'professional' | 'simple' | 'formal' | 'conversational';
  jurisdiction: string;
  word_count: number;
  author_name?: string;
  author_website?: string;
  user_id?: string;
}

export interface BlogMetadata {
  seo?: {
    seo_score?: number;
    word_count?: number;
    keyword_density?: number;
    meta_title?: string;
    meta_description?: string;
    slug?: string;
    recommendations?: string[];
  };
  compliance?: {
    status?: string;
    violations?: string[];
    notes?: string;
  };
  readability?: {
    score?: number;
    average_sentence_length?: number;
    suggestions?: string[];
  };
  intro?: string;
  conclusion?: string;
}

interface BlogStore {
  isGenerating: boolean;
  steps: WorkflowStep[];
  currentStep: number;
  finalBlog: string | null;
  titles: string | null;
  structure: string | null;
  metadata: BlogMetadata | null;
  error: string | null;
  blogRequest: BlogRequest | null;

  generatedImageUrl: string | null;

  plagiarismChecked: boolean;
  isScanningPlagiarism: boolean;
  plagiarismScore: number;
  plagiarismMatches: string[];

  startWorkflow: (request: BlogRequest) => void;
  addOrUpdateProgress: (step: WorkflowStep) => void;
  updateStep: (stepNumber: number, update: Partial<WorkflowStep>) => void;

  setFinalResult: (payload: {
    final_blog?: string;
    titles?: string;
    structure?: string;
    metadata?: BlogMetadata;
  }) => void;

  setGeneratedImageUrl: (url: string | null) => void;

  setPlagiarismResult: (checked: boolean, matches: string[], score: number) => void;
  setIsScanningPlagiarism: (status: boolean) => void;
  rewriteSentence: (original: string, replacement: string) => void;

  setError: (error: string | null) => void;
  resetWorkflow: () => void;
}

export const useBlogStore = create<BlogStore>((set) => ({
  isGenerating: false,
  steps: [],
  currentStep: 0,
  finalBlog: null,
  titles: null,
  structure: null,
  metadata: null,
  error: null,
  blogRequest: null,

  generatedImageUrl: null,

  plagiarismChecked: false,
  isScanningPlagiarism: false,
  plagiarismScore: 2,
  plagiarismMatches: [],

  startWorkflow: (request) =>
    set({
      isGenerating: true,
      blogRequest: request,
      steps: [],
      currentStep: 0,
      finalBlog: null,
      titles: null,
      structure: null,
      metadata: null,
      error: null,
      generatedImageUrl: null,
      plagiarismChecked: false,
      isScanningPlagiarism: false,
      plagiarismMatches: [],
    }),

  addOrUpdateProgress: (step) =>
    set((state) => {
      const exists = state.steps.some(
        (s) => s.step_number === step.step_number
      );

      return {
        currentStep: step.step_number,
        steps: exists
          ? state.steps.map((s) =>
              s.step_number === step.step_number
                ? { ...s, ...step }
                : s
            )
          : [...state.steps, step],
      };
    }),

  updateStep: (stepNumber, update) =>
    set((state) => ({
      steps: state.steps.map((s) =>
        s.step_number === stepNumber
          ? { ...s, ...update }
          : s
      ),
    })),

  setFinalResult: (payload) =>
    set({
      finalBlog: payload.final_blog || null,
      titles: payload.titles || null,
      structure: payload.structure || null,
      metadata: payload.metadata || null,
      isGenerating: false,
    }),

  setGeneratedImageUrl: (url) =>
    set({
      generatedImageUrl: url,
    }),

  setPlagiarismResult: (checked, matches, score) =>
    set({
      plagiarismChecked: checked,
      plagiarismMatches: matches,
      plagiarismScore: score,
    }),

  setIsScanningPlagiarism: (status) =>
    set({
      isScanningPlagiarism: status,
    }),

  rewriteSentence: (original, replacement) =>
    set((state) => {
      if (!state.finalBlog) return {};
      
      const updatedBlog = state.finalBlog.replaceAll(original, replacement);
      const updatedMatches = state.plagiarismMatches.filter(m => m !== original);
      const updatedScore = updatedMatches.length > 0 ? Math.max(1, Math.round((updatedMatches.length / 3) * 10)) : 0;
      
      return {
        finalBlog: updatedBlog,
        plagiarismMatches: updatedMatches,
        plagiarismScore: updatedScore,
      };
    }),

  setError: (error) =>
    set({
      error,
      isGenerating: false,
    }),

  resetWorkflow: () =>
    set({
      isGenerating: false,
      steps: [],
      currentStep: 0,
      finalBlog: null,
      titles: null,
      structure: null,
      metadata: null,
      error: null,
      blogRequest: null,
      generatedImageUrl: null,
      plagiarismChecked: false,
      isScanningPlagiarism: false,
      plagiarismMatches: [],
    }),
}));