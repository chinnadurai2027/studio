
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PackageCheck, Sparkles, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { analyzeDependencies, SupplyChainOutput } from '@/ai/flows/supply-chain-flow';
import { Skeleton } from '@/components/ui/skeleton';

const defaultPackageJson = `{
  "name": "example-project",
  "version": "1.0.0",
  "dependencies": {
    "react": "^18.0.0",
    "express": "^4.18.2",
    "lodash": "^4.17.21",
    "Apache Struts": "2.5.20"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "webpack": "^5.89.0"
  }
}
`;

const severityVariantMap: {
  [key: string]: "destructive" | "default" | "secondary" | "outline";
} = {
  CRITICAL: "destructive",
  HIGH: "default",
  MEDIUM: "secondary",
  LOW: "outline",
  NONE: "outline",
};

export default function SupplyChainPage() {
  const [packageJsonContent, setPackageJsonContent] = useState(defaultPackageJson);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<SupplyChainOutput | null>(null);
  const { toast } = useToast();

  const handleAnalyze = async () => {
    if (!packageJsonContent.trim()) {
      toast({
        title: "Content required",
        description: "Please paste the contents of your package.json file.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setAnalysis(null);

    try {
      const result = await analyzeDependencies({ packageJsonContent });
      setAnalysis(result);
    } catch (error) {
      console.error(error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "An AI or system error occurred.",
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
          <PackageCheck className="w-8 h-8 text-accent" />
          AI Supply Chain Analyzer
        </h1>
        <p className="text-muted-foreground">
          Paste your package.json content to analyze your project's dependencies for known vulnerabilities.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>package.json</CardTitle>
            <CardDescription>Paste your file content here.</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={packageJsonContent}
              onChange={(e) => setPackageJsonContent(e.target.value)}
              className="h-96 font-code text-xs"
              placeholder="Paste your package.json here..."
            />
          </CardContent>
          <CardFooter>
            <Button onClick={handleAnalyze} disabled={loading} className="w-full">
              {loading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
              ) : (
                <><Sparkles className="mr-2 h-4 w-4" />Analyze Dependencies</>
              )}
            </Button>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Analysis Report</CardTitle>
            <CardDescription>AI-generated analysis of your dependency risks.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && <AnalysisSkeleton />}
            {!loading && !analysis && (
              <div className="text-center text-muted-foreground py-12">
                <p>Your dependency analysis report will appear here.</p>
              </div>
            )}
            {analysis && (
              <div className="space-y-6">
                <Card className="bg-secondary/50">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-lg flex items-center gap-2"><ShieldCheck className="text-primary"/>Risk Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">{analysis.riskSummary}</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="pb-4">
                        <CardTitle className="text-lg flex items-center gap-2"><AlertTriangle className="text-destructive"/>Vulnerable Dependencies</CardTitle>
                    </CardHeader>
                    <CardContent>
                       {analysis.vulnerableDependencies.length > 0 ? (
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Package</TableHead>
                                    <TableHead>CVE</TableHead>
                                    <TableHead>Severity</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {analysis.vulnerableDependencies.map(dep => (
                                    <TableRow key={dep.cveId}>
                                        <TableCell className="font-medium">{dep.packageName}@{dep.version}</TableCell>
                                        <TableCell>{dep.cveId}</TableCell>
                                        <TableCell>
                                            <Badge variant={severityVariantMap[dep.severity] || 'secondary'}>
                                                {dep.severity}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                         </Table>
                       ) : (
                         <p className="text-muted-foreground">No vulnerable dependencies found.</p>
                       )}
                    </CardContent>
                </Card>
                <Card className="border-primary">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-lg">Remediation Priority</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">{analysis.remediationPriority}</p>
                    </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AnalysisSkeleton() {
    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <Skeleton className="h-6 w-1/4" />
                <Skeleton className="h-12 w-full" />
            </div>
             <div className="space-y-2">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-24 w-full" />
            </div>
             <div className="space-y-2">
                <Skeleton className="h-6 w-1/4" />
                <Skeleton className="h-10 w-full" />
            </div>
        </div>
    )
}
