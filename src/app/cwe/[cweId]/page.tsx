
"use client";

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Siren, Package, CheckCircle, AlertTriangle, Lightbulb, ArrowLeft, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateCweAnalysis, CweAnalysisOutput } from '@/ai/flows/root-cause-analysis-flow';

function CweAnalysisClient({ cweId }: { cweId: string }) {
    const [loading, setLoading] = useState(true);
    const [analysis, setAnalysis] = useState<CweAnalysisOutput | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const handleRunAnalysis = async (id: string) => {
            setLoading(true);
            setAnalysis(null);

            try {
                const result = await generateCweAnalysis({ cweId: id });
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

        if (cweId) {
            handleRunAnalysis(cweId);
        }
    }, [cweId, toast]);

    return (
        <div className="p-4 md:p-6 grid gap-6">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" asChild>
                    <Link href="/weaknesses"><ArrowLeft /></Link>
                </Button>
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
                        <Siren className="w-8 h-8 text-accent" />
                        Root Cause Analysis: {cweId}
                    </h1>
                    <p className="text-muted-foreground">
                        An AI-powered deep dive into the fundamental nature of this weakness.
                    </p>
                </div>
            </div>

            {loading && <AnalysisSkeleton />}

            {!loading && !analysis && (
                 <Card>
                    <CardContent className="pt-6">
                        <p className="text-muted-foreground">The AI analysis could not be completed. This may be due to a network issue or an invalid CWE ID.</p>
                    </CardContent>
                </Card>
            )}
            
            {!loading && analysis && (
                <div className="grid gap-6 xl:grid-cols-3">
                    <div className="xl:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Lightbulb className="text-primary"/>Fundamental Cause</CardTitle>
                            </CardHeader>
                            <CardContent className="text-muted-foreground prose prose-sm dark:prose-invert max-w-none">
                                <p>{analysis.fundamentalCause}</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive" />Common Patterns</CardTitle>
                                <CardDescription>Recurring themes observed across vulnerabilities with this weakness.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {analysis.commonPatterns.map((pattern, index) => (
                                    <Alert key={index}>
                                        <AlertTriangle className="h-4 w-4" />
                                        <AlertTitle className="font-semibold">{pattern.pattern}</AlertTitle>
                                        <AlertDescription>
                                            <div className="flex items-center gap-2 mt-2">
                                                <span className="text-xs">Examples:</span>
                                                {pattern.exampleCves.map(cveId => (
                                                    <Badge variant="secondary" key={cveId}>{cveId}</Badge>
                                                ))}
                                            </div>
                                        </AlertDescription>
                                    </Alert>
                                ))}
                            </CardContent>
                        </Card>
                    </div>
                    <div className="xl:col-span-1 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Package className="text-primary"/>Susceptible Products</CardTitle>
                                <CardDescription>Products frequently associated with {cweId}.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {analysis.susceptibleProducts.map((product, index) => (
                                    <div key={index} className="p-3 bg-secondary/50 rounded-lg">
                                        <p className="font-semibold">{product.productName}</p>
                                        <p className="text-xs text-muted-foreground">{product.reasoning}</p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                        <Card className="bg-secondary border-primary">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><CheckCircle className="text-green-500" />Strategic Recommendation</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground">{analysis.strategicRecommendation}</p>
                                <Button size="sm" variant="link" className="px-0 mt-2" asChild>
                                    <a href={`https://cwe.mitre.org/data/definitions/${cweId.split('-')[1]}.html`} target="_blank" rel="noopener noreferrer">
                                        Read more on cwe.mitre.org
                                        <ExternalLink className="ml-1 h-3 w-3" />
                                    </a>
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}
        </div>
    );
}

function AnalysisSkeleton() {
    return (
        <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-7 w-1/3" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-24 w-full" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-7 w-1/2" />
                        <Skeleton className="h-4 w-2/3" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </CardContent>
                </Card>
            </div>
            <div className="xl:col-span-1 space-y-6">
                <Card>
                    <CardHeader>
                         <Skeleton className="h-7 w-1/2" />
                         <Skeleton className="h-4 w-3/4" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                         <Skeleton className="h-7 w-2/3" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-20 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function CweAnalysisPage({ params }: { params: { cweId: string } }) {
    const resolvedParams = use(Promise.resolve(params));
    return <CweAnalysisClient cweId={resolvedParams.cweId} />;
}
