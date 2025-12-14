
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { BookOpen, ShieldCheck, Target, BrainCircuit, Layers, CheckCircle, Workflow, FileText, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function DocumentationPage() {
  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <BookOpen className="w-8 h-8 text-primary" />
          VulnLens Documentation
        </h1>
        <p className="text-muted-foreground">
          Your complete technical guide to the architecture, features, and technology behind the VulnLens platform.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>1. Project Overview & Motivation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground">
          <p>
            VulnLens is an advanced CVE (Common Vulnerabilities and Exposures) intelligence platform designed to address a critical problem in modern cybersecurity: **alert fatigue and the lack of contextual awareness.**
          </p>
          <p>
            In today's digital ecosystem, security teams are overwhelmed by thousands of vulnerability alerts. Traditional scoring systems like the Common Vulnerability Scoring System (CVSS) provide a generic severity rating but fail to account for the factors that truly matter to a specific organization. A high-severity vulnerability in a non-critical asset may be less of a threat than a medium-severity one in a public-facing, mission-critical server.
          </p>
           <p>
            VulnLens solves this problem by fusing real-time data from the National Vulnerability Database (NVD) with a powerful suite of generative AI tools. It moves beyond simple data aggregation to deliver prioritized, actionable insights, helping security teams transition from a reactive to a proactive security posture.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Target className="text-accent" />2. Core Concepts</CardTitle>
          <CardDescription>The foundational ideas that make VulnLens powerful.</CardDescription>
        </CardHeader>
        <CardContent>
            <Accordion type="single" collapsible defaultValue="item-1">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-xl font-semibold">2.1. The Organizational Risk Score</AccordionTrigger>
                    <AccordionContent className="space-y-4 text-muted-foreground">
                        <p>The cornerstone of VulnLens's prioritization strategy is the **Organizational Risk Score**. This is a custom-calculated heuristic designed to provide a more realistic measure of a vulnerability's danger to a specific (simulated) organization than the generic CVSS score alone.</p>
                        <p className="font-semibold">The score is calculated using the following weighted formula:</p>
                        <div className='p-4 my-2 border rounded-lg bg-background'>
                            <code className='text-sm'>Risk = (CVSS × 0.4) + (KEV Status × 0.4) + (Asset Criticality × 0.2)</code>
                        </div>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Component</TableHead>
                                    <TableHead>Weight</TableHead>
                                    <TableHead>Description</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="font-medium">CVSS Score</TableCell>
                                    <TableCell>40%</TableCell>
                                    <TableCell>The base severity of the vulnerability (scaled 0-10), as defined by the NVD.</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">CISA KEV Status</TableCell>
                                    <TableCell>40%</TableCell>
                                    <TableCell>A binary score. If the CVE is in the CISA Known Exploited Vulnerabilities (KEV) catalog, it receives a 10; otherwise, it's a 0. This gives immense weight to threats that are actively exploited in the wild.</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">Asset Criticality</TableCell>
                                    <TableCell>20%</TableCell>
                                    <TableCell>A simulated score (0-10) based on the affected software's importance in a typical enterprise. A vulnerability in a core OS (e.g., 'Linux') is weighted higher than one in a niche library.</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-2">
                    <AccordionTrigger className="text-xl font-semibold">2.2. AI-Powered Analysis via Prompt Engineering</AccordionTrigger>
                    <AccordionContent className="space-y-4 text-muted-foreground">
                        <p>VulnLens uses Google's powerful **Gemini 2.0 Flash** model to provide deep, on-demand analysis. The project does not involve training a new model. Instead, it employs a technique called **Prompt Engineering** to guide the highly capable pre-trained model to perform specific, expert-level tasks.</p>
                        <p>For each AI feature, a unique, highly-detailed prompt is constructed on the server. This prompt typically includes:</p>
                        <ul className="list-disc list-inside pl-4 space-y-2">
                            <li><strong>Persona Assignment:</strong> The AI is instructed to act as a specific expert (e.g., "You are an ethical hacker" or "You are a senior cybersecurity engineer").</li>
                            <li><strong>Contextual Grounding:</strong> All relevant data for the CVE (ID, description, weakness type, etc.) is injected directly into the prompt.</li>
                            <li><strong>Strict Output Schema:</strong> The AI is commanded to return its response in a specific JSON format, which is then validated using Zod schemas. This ensures the data sent back to the frontend is reliable, predictable, and free of conversational filler.</li>
                        </ul>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BrainCircuit className="text-primary"/>3. AI-Driven Features</CardTitle>
          <CardDescription>A breakdown of the on-demand AI analysis tools available for each CVE.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><FileText className="text-primary"/>Generate Remediation Playbook</h4>
                <p className="text-sm text-muted-foreground mt-1">This flow is for the **developer**. It generates a step-by-step guide on how to fix the vulnerability, including an explanation of the root cause and secure code examples relevant to the user's provided context.</p>
            </div>
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><Workflow className="text-destructive"/>Simulate Attack Path</h4>
                <p className="text-sm text-muted-foreground mt-1">This flow is for the **defender**. The AI thinks like an attacker and outlines a plausible, step-by-step chain of actions a hacker might take to exploit the vulnerability, from initial access to data exfiltration.</p>
            </div>
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><CheckCircle className="text-green-500"/>Predict Exploitability</h4>
                <p className="text-sm text-muted-foreground mt-1">This flow is for the **analyst**. It assesses factors like the vulnerability's age, type, and KEV status to generate a dynamic 0-10 score on how likely it is to be exploited in the real world, adjusted for user-provided context.</p>
            </div>
             <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold flex items-center gap-2"><Zap className="text-accent"/>Threat Intelligence Briefing</h4>
                <p className="text-sm text-muted-foreground mt-1">This flow is for the **strategist**. It synthesizes open-source threat intelligence, correlating the CVE with known threat actors (e.g., APT groups), malware campaigns, and specific MITRE ATT&CK patterns.</p>
            </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Layers className="text-green-500" />4. Technology Stack & Architecture</CardTitle>
           <CardDescription>The tools and frameworks used to build VulnLens.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Badge variant="secondary" className="text-base p-2 justify-center">Next.js 15 (App Router)</Badge>
            <Badge variant="secondary" className="text-base p-2 justify-center">React 18 (Server Components)</Badge>
            <Badge variant="secondary" className="text-base p-2 justify-center">TypeScript</Badge>
            <Badge variant="secondary" className="text-base p-2 justify-center">Tailwind CSS</Badge>
            <Badge variant="secondary" className="text-base p-2 justify-center">ShadCN UI</Badge>
            <Badge variant="secondary"className="text-base p-2 justify-center">Genkit (AI Framework)</Badge>
            <Badge variant="secondary" className="text-base p-2 justify-center">Google Gemini 2.0 Flash</Badge>
            <Badge variant="secondary" className="text-base p-2 justify-center">Vercel / Server Actions</Badge>
          </div>
          <div className="text-muted-foreground space-y-2 pt-4">
            <p><strong className="text-card-foreground">Frontend:</strong> Built with Next.js using the App Router. This enables a hybrid approach where some components are rendered on the server for fast initial loads (Server Components), while interactive components are rendered on the client ('use client').</p>
            <p><strong className="text-card-foreground">AI Backend:</strong> All AI logic is handled by server-side TypeScript functions managed by the Genkit framework. These "flows" are invoked securely from the frontend using Next.js Server Actions, ensuring no sensitive logic or keys are exposed to the browser.</p>
            <p><strong className="text-card-foreground">Data Layer:</strong> The application is stateless, meaning it does not use a persistent database. It fetches data in real-time from the NVD and CISA APIs to ensure the information is always current. While suitable for a prototype, a production version would evolve to include a dedicated database for performance and scalability.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

  
