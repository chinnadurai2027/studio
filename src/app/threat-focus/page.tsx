
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Target, Sparkles, Loader2, X, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateThreatFocusReport, ThreatFocusOutput } from '@/ai/flows/threat-focus-flow';
import { Skeleton } from '@/components/ui/skeleton';

export default function ThreatFocusPage() {
  const [techInput, setTechInput] = useState('');
  const [technologies, setTechnologies] = useState<string[]>(['React', 'Node.js']);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ThreatFocusOutput | null>(null);
  const { toast } = useToast();

  const handleAddTechnology = () => {
    if (techInput && !technologies.includes(techInput)) {
      setTechnologies([...technologies, techInput]);
      setTechInput('');
    }
  };
  
  const handleRemoveTechnology = (techToRemove: string) => {
    setTechnologies(technologies.filter(tech => tech !== techToRemove));
  };

  const handleGenerateReport = async () => {
    if (technologies.length === 0) {
      toast({
        title: "Technologies required",
        description: "Please add at least one technology to analyze.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setReport(null);

    try {
      const result = await generateThreatFocusReport({ technologies });
      setReport(result);
    } catch (error) {
      console.error(error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "An AI error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <Target className="w-7 h-7 text-accent" />
          AI Threat Focus Analyzer
        </h1>
        <p className="text-muted-foreground">
          Enter your technology stack to get a prioritized report on the threats that matter most to you.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Your Technology Stack</CardTitle>
            <CardDescription>Add the software, frameworks, and products you use.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex gap-2">
                <Input 
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddTechnology()}
                    placeholder="e.g., 'Docker', 'Nginx'"
                />
                <Button onClick={handleAddTechnology}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-2">
                {technologies.map(tech => (
                    <Badge key={tech} variant="secondary" className="flex items-center gap-1">
                        {tech}
                        <button onClick={() => handleRemoveTechnology(tech)} className="rounded-full hover:bg-muted-foreground/20">
                            <X className="h-3 w-3" />
                        </button>
                    </Badge>
                ))}
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleGenerateReport} disabled={loading || technologies.length === 0} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Analyze My Threat Surface
                </>
              )}
            </Button>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Prioritized Threat Report</CardTitle>
            <CardDescription>AI-generated analysis of your specific threat landscape.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && (
              <div className="space-y-6">
                <Skeleton className="h-24 w-full" />
                <div className="space-y-4">
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-28 w-full" />
                </div>
              </div>
            )}
            {!loading && !report && (
              <div className="text-center text-muted-foreground py-12">
                <p>Your prioritized report will appear here once generated.</p>
              </div>
            )}
            {report && (
              <div className="space-y-6">
                <div>
                    <h3 className="font-semibold mb-2 text-lg">Analysis Summary</h3>
                    <p className="text-muted-foreground bg-secondary/50 p-4 rounded-md">{report.analysisSummary}</p>
                </div>
                 <div>
                    <h3 className="font-semibold mb-4 text-lg">Top Priority Vulnerabilities</h3>
                    {report.prioritizedCves.length > 0 ? (
                        <div className="space-y-4">
                            {report.prioritizedCves.map(cve => (
                                <Alert key={cve.id} variant="destructive">
                                    <AlertTriangle className="h-4 w-4" />
                                    <AlertTitle className="font-bold">{cve.id}</AlertTitle>
                                    <AlertDescription>
                                        <p className="font-semibold mt-2">Reasoning:</p>
                                        <p>{cve.reasoning}</p>
                                        <p className="font-semibold mt-2">Recommendation:</p>
                                        <p>{cve.recommendation}</p>
                                    </AlertDescription>
                                </Alert>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No high-priority vulnerabilities were found for your stack.</p>
                    )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
