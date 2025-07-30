
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { BrainCircuit, Loader2, FileText } from 'lucide-react';

export type AiAnalysisDialogMode = 'remediation' | 'predict';

interface AiAnalysisDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRunAnalysis: (context?: string) => void;
  loading: boolean;
  mode: AiAnalysisDialogMode;
}

const dialogConfig = {
    remediation: {
        icon: FileText,
        title: "Generate Remediation Playbook",
        description: "Provide optional context about your environment (e.g., tech stack, deployment) to get a more tailored remediation playbook.",
        buttonText: "Generate Playbook",
    },
    predict: {
        icon: BrainCircuit,
        title: "Predict Exploitability",
        description: "Provide temporary environmental context to get a more accurate prediction. This information is not stored.",
        buttonText: "Run Prediction",
    }
}

export function AiAnalysisDialog({
  open,
  onOpenChange,
  onRunAnalysis,
  loading,
  mode,
}: AiAnalysisDialogProps) {
  const [context, setContext] = useState('');

  const handleSubmit = () => {
    onRunAnalysis(context);
    onOpenChange(false);
  };
  
  const config = dialogConfig[mode];
  const Icon = config.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" />
            {config.title}
          </DialogTitle>
          <DialogDescription>
            {config.description}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="context">Environmental Context (Optional)</Label>
            <Textarea
              id="context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g., This is a Node.js server, we use React for the frontend..."
              className="h-24"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {config.buttonText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
