
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { BookOpen, ShieldCheck, Target, BrainCircuit, Layers, CheckCircle, Workflow, FileText, Zap, Cpu } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function DocumentationPage() {
  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <BookOpen className="w-8 h-8 text-primary" />
          VulnLens Documentation
        </h1>
        <p className="text-muted-foreground">
          Your complete guide to understanding the architecture, features, and technology behind the VulnLens platform.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Project Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>
            VulnLens is an advanced CVE (Common Vulnerabilities and Exposures) intelligence platform designed to address a critical problem in modern cybersecurity: **alert fatigue and the lack of contextual awareness.**
          </p>
          <p>
            Security teams are often overwhelmed by thousands of vulnerability alerts. Traditional scoring systems like CVSS provide a generic severity rating but fail to account for what truly matters to a specific organization. VulnLens solves this by fusing real-time data from the National Vulnerability Database (NVD) with powerful generative AI to deliver prioritized, actionable insights. It helps users move from a reactive to a proactive security posture.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Target className="text-accent" />Core Concepts</CardTitle>
          <CardDescription>The foundational ideas that make VulnLens powerful.</CardDescription>
        </CardHeader>
        <CardContent>
            <Accordion type="single" collapsible defaultValue="item-1">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-lg font-semibold">Organizational Risk Score</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-muted-foreground">
                        <p>This is the secret sauce of VulnLens. Instead of relying solely on the generic CVSS score, we calculate a custom risk score tailored to a hypothetical organization's priorities. It provides a more realistic measure of a vulnerability's danger.</p>
                        <p className="font-semibold">It is calculated using a weighted formula:</p>
                        <ul className="list-disc list-inside pl-4 space-y-1">
                            <li><strong>40% CVSS Score:</strong> The base severity of the vulnerability.</li>
                            <li><strong>40% CISA KEV Status:</strong> A massive weight is given if the vulnerability is listed in the CISA Known Exploited Vulnerabilities (KEV) catalog, meaning hackers are actively using it in the wild.</li>
                            <li><strong>20% Asset Criticality:</strong> A simulated score based on the affected software's importance. A vulnerability in a core operating system (e.g., 'Linux', 'Windows') is weighted higher than one in a less common library.</li>
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-2">
                    <AccordionTrigger className="text-lg font-semibold">AI-Powered Analysis</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-muted-foreground">
                        <p>VulnLens uses Google's powerful **Gemini 2.0 Flash** model to provide deep, on-demand analysis. We do not train the model ourselves; instead, we use a technique called **Prompt Engineering** to guide the pre-trained model to perform specific, expert-level tasks.</p>
                        <p>For each AI feature, a unique, highly-detailed prompt is constructed. This prompt includes a persona (e.g., "You are an ethical hacker"), the relevant CVE data, and a strict JSON output schema to ensure the results are accurate and reliable.</p>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BrainCircuit className="text-primary"/>AI-Driven Features</CardTitle>
          <CardDescription>A breakdown of the AI analysis tools available for each CVE.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><FileText className="text-primary"/>Generate Remediation Playbook</h4>
                <p className="text-sm text-muted-foreground mt-1">For the developer. This flow generates a step-by-step guide on how to fix the vulnerability, including an explanation of the root cause and secure code examples.</p>
            </div>
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><Workflow className="text-destructive"/>Simulate Attack Path</h4>
                <p className="text-sm text-muted-foreground mt-1">For the defender. The AI thinks like an attacker and outlines a plausible, step-by-step chain of actions a hacker might take to exploit the vulnerability, from initial access to data exfiltration.</p>
            </div>
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><CheckCircle className="text-green-500"/>Predict Exploitability</h4>
                <p className="text-sm text-muted-foreground mt-1">For the analyst. This flow assesses factors like the vulnerability's age, type, and KEV status to generate a dynamic 0-10 score on how likely it is to be exploited in the real world.</p>
            </div>
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><Zap className="text-accent"/>Threat Intelligence Briefing</h4>
                <p className="text-sm text-muted-foreground mt-1">For the strategist. This flow synthesizes threat intelligence, correlating the CVE with known threat actors, malware campaigns, and specific MITRE ATT&CK patterns.</p>
            </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Layers className="text-green-500" />Technology Stack</CardTitle>
           <CardDescription>The tools and frameworks used to build VulnLens.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="text-base p-2">Next.js 15</Badge>
            <Badge variant="secondary" className="text-base p-2">React 18</Badge>
            <Badge variant="secondary" className="text-base p-2">TypeScript</Badge>
            <Badge variant="secondary" className="text-base p-2">Tailwind CSS</Badge>
            <Badge variant="secondary" className="text-base p-2">ShadCN UI</Badge>
            <Badge variant="secondary"className="text-base p-2">Genkit (AI Framework)</Badge>
            <Badge variant="secondary" className="text-base p-2">Google Gemini 2.0 Flash</Badge>
            <Badge variant="secondary" className="text-base p-2">Vercel / Next.js Server Actions</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
