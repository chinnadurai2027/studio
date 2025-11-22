
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BrainCircuit, Zap, AlertTriangle, TrendingUp, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generatePredictiveAnalysis, PredictiveAnalysisOutput } from '@/ai/flows/predictive-analysis-flow';
import { Skeleton } from '@/components/ui/skeleton';

export default function PredictiveAnalysisPage() {
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<PredictiveAnalysisOutput | null>(null);
  const { toast } = useToast();

  const handleRunAnalysis = async () => {
    setLoading(true);
    setAnalysis(null);

    try {
      const result = await generatePredictiveAnalysis();
      setAnalysis(result);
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

  useEffect(() => {
    handleRunAnalysis();
  }, []);

  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <BrainCircuit className="w-8 h-8 text-accent" />
          Predictive Threat Analysis
        </h1>
        <p className="text-muted-foreground">
          Leveraging AI to analyze historical data and forecast future vulnerability trends.
        </p>
      </div>

      {loading && (
          <Card>
              <CardHeader>
                  <CardTitle>Analyzing Trends...</CardTitle>
                  <CardDescription>The AI is processing historical data to generate forecasts.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                  <div className="space-y-2">
                      <Skeleton className="h-6 w-1/4" />
                      <Skeleton className="h-20 w-full" />
                  </div>
                   <div className="space-y-4">
                      <Skeleton className="h-6 w-1/3" />
                      <div className="grid gap-4 md:grid-cols-2">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                      </div>
                  </div>
                  <div className="space-y-4">
                      <Skeleton className="h-6 w-1/3" />
                      <div className="grid gap-4 md:grid-cols-2">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                      </div>
                  </div>
              </CardContent>
          </Card>
      )}

      {!loading && analysis && (
        <div className="grid gap-6">
            <Card className="bg-secondary/50">
                <CardHeader>
                    <CardTitle>Overall Security Outlook</CardTitle>
                    <CardDescription>A high-level summary of the predicted landscape for the next 6-12 months.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">{analysis.overallOutlook}</p>
                </CardContent>
            </Card>

            <div>
                <h2 className="text-2xl font-headline mb-4 flex items-center gap-2"><TrendingUp className="text-primary"/>Emerging Threats</h2>
                 <div className="grid gap-4 md:grid-cols-2">
                    {analysis.emergingThreats.map((threat, index) => (
                        <Card key={index}>
                            <CardHeader>
                                <CardTitle className="text-xl flex items-center gap-2"><Zap className="text-primary"/>{threat.technology}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground">{threat.reasoning}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>

            <div>
                <h2 className="text-2xl font-headline mb-4 flex items-center gap-2"><AlertTriangle className="text-destructive"/>CWE Hotspots</h2>
                 <div className="grid gap-4 md:grid-cols-2">
                    {analysis.cweHotspots.map((hotspot, index) => (
                        <Alert key={index}>
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle className="font-bold">{hotspot.cweId}</AlertTitle>
                            <AlertDescription>
                                {hotspot.explanation}
                            </AlertDescription>
                        </Alert>
                    ))}
                </div>
            </div>
            
            <div className="text-center">
                <Button onClick={handleRunAnalysis} variant="outline">
                    <Loader2 className={`mr-2 h-4 w-4 ${!loading && 'hidden'}`} />
                    Re-run Analysis
                </Button>
            </div>
        </div>
      )}
    </div>
  );
}
