'use client';

import { useBlogStore } from '@/lib/store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Clock, AlertCircle, Loader2 } from 'lucide-react';

export function WorkflowProgress() {
  const { steps, isGenerating, currentStep } = useBlogStore();

  if (!isGenerating && steps.length === 0) {
    return null;
  }

  return (
    <Card className="w-full border-border rounded-xl card-elevation-2 bg-card">
      <CardHeader>
        <CardTitle>Blog Generation Progress</CardTitle>
        <CardDescription className="text-muted-foreground">
          Watch your blog post being created step by step. Each step optimizes different aspects of your content.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {steps.map((step) => (
          <div key={step.step_number} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {step.status === 'complete' && (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                )}
                {step.status === 'in_progress' && (
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                )}
                {step.status === 'pending' && (
                  <Clock className="h-5 w-5 text-muted-foreground/60" />
                )}
                {step.status === 'error' && (
                  <AlertCircle className="h-5 w-5 text-destructive" />
                )}
                <div>
                  <p className="font-semibold text-sm text-foreground">{step.step_name}</p>
                  {step.message && (
                    <p className="text-xs text-muted-foreground mt-0.5">{step.message}</p>
                  )}
                </div>
              </div>
              {step.progress !== undefined && (
                <span className="text-xs font-semibold text-muted-foreground">{step.progress}%</span>
              )}
            </div>
            
            {/* Progress bar for in-progress steps */}
            {step.status === 'in_progress' && step.progress !== undefined && (
              <Progress value={step.progress} className="h-2 bg-muted" />
            )}

            {/* Completion indicator */}
            {step.status === 'complete' && (
              <div className="text-xs text-green-600 font-semibold">Completed</div>
            )}
          </div>
        ))}

        {/* Overall progress */}
        {steps.length > 0 && (
          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-foreground">Overall Progress</span>
              <span className="text-xs font-semibold text-muted-foreground">
                {steps.filter((s) => s.status === 'complete').length} of {steps.length} steps
              </span>
            </div>
            <Progress
              value={(steps.filter((s) => s.status === 'complete').length / steps.length) * 100}
              className="h-2 bg-muted"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
