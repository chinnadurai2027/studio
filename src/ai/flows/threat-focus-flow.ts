
'use server';

/**
 * @fileOverview An AI flow to generate a prioritized threat report based on a user's technology stack.
 *
 * - generateThreatFocusReport - A function that handles the threat analysis process.
 * - ThreatFocusInput - The input type for the generateThreatFocusReport function.
 * - ThreatFocusOutput - The return type for the generateThreatFocusReport function.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'zod';
import { CVE } from '@/types/cve';
import { transformNvdToCve } from '@/lib/utils';
import "dotenv/config";


const ThreatFocusInputSchema = z.object({
  technologies: z.array(z.string()).describe("A list of technologies, frameworks, or products used by an organization."),
});
export type ThreatFocusInput = z.infer<typeof ThreatFocusInputSchema>;

const PrioritizedCveSchema = z.object({
  id: z.string().describe("The CVE identifier."),
  reasoning: z.string().describe("A brief explanation of why this CVE is a high priority for the given tech stack."),
  recommendation: z.string().describe("A concise, actionable recommendation for mitigation."),
});

const ThreatFocusOutputSchema = z.object({
  analysisSummary: z.string().describe("A high-level summary of the threat landscape for the specified technologies."),
  prioritizedCves: z.array(PrioritizedCveSchema).describe("An array of the top 3-5 most critical CVEs prioritized for the user's stack."),
  error: z.string().optional(),
});
export type ThreatFocusOutput = z.infer<typeof ThreatFocusOutputSchema>;

async function findRelevantCves(technologies: string[]): Promise<CVE[] | {error: string}> {
    const NVD_API_KEY = process.env.NVD_API_KEY;
    if (!NVD_API_KEY) {
        return { error: 'NVD API key is not configured.' };
    }
    if (technologies.length === 0) return [];

    try {
        const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=1000`;
        
        const response = await fetch(url, { headers: { 'apiKey': NVD_API_KEY } });
        if (!response.ok) {
            return { error: `Failed to fetch data from NVD API. Status: ${response.status}` };
        }
        const data = await response.json();
        const allCves = (data.vulnerabilities || []).map((v: any) => transformNvdToCve(v)).filter(Boolean) as CVE[];

        const lowerCaseTech = technologies.map(t => t.toLowerCase());

        return allCves.filter(cve => 
            cve.affectedProducts.some(p => 
                lowerCaseTech.some(tech => p.toLowerCase().includes(tech))
            )
        );
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected error occurred while fetching CVEs: ${errorMessage}`};
    }
}

const threatFocusPrompt = ai.definePrompt({
  name: 'threatFocusPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: { schema: z.object({ techStack: z.string(), cveData: z.string() }) },
  output: { schema: ThreatFocusOutputSchema },
  prompt: `
    You are a world-class cybersecurity threat analyst providing a proactive and personalized threat intelligence briefing for a user based on their specific technology stack.

    The user's technology stack is: {{techStack}}

    Here is a list of relevant CVEs that may affect their environment, provided in stringified JSON format. Your task is to analyze these CVEs and determine which ones pose the most immediate and significant risk. Do not just pick the ones with the highest CVSS score; consider the context. A vulnerability in a core framework like Node.js or a widely used database is likely more critical than a vulnerability in a niche utility. A recently disclosed vulnerability might be more dangerous than an old one if it's being actively exploited.

    Based on your expert analysis, provide a threat briefing with two sections:
    1.  An "analysisSummary": A brief, high-level overview of the current threat landscape for their specific technologies. Mention any notable patterns or areas of concern. For example, "The current landscape for your stack shows a notable increase in supply chain vulnerabilities targeting Node.js packages."
    2.  A list of "prioritizedCves": Identify the top 3-5 most critical vulnerabilities that this organization should address immediately. For each CVE, provide:
        - The 'id'.
        - A concise 'reasoning' for its high priority (e.g., "This CVE targets a core framework in your stack (React) and is confirmed to be actively exploited in the wild via the CISA KEV catalog.").
        - A short, actionable 'recommendation' (e.g., "Upgrade to React version 18.3.1 immediately.").

    Relevant CVE Data:
    {{{cveData}}}
  `,
});

const generateThreatFocusFlow = ai.defineFlow(
  {
    name: 'generateThreatFocusFlow',
    inputSchema: ThreatFocusInputSchema,
    outputSchema: ThreatFocusOutputSchema,
  },
  async (input) => {
    try {
        const relevantCvesResult = await findRelevantCves(input.technologies);

        if ('error' in relevantCvesResult) {
            return { error: relevantCvesResult.error, analysisSummary: '', prioritizedCves: [] };
        }
        const relevantCves = relevantCvesResult;

        if (relevantCves.length === 0) {
          return {
            analysisSummary: "No specific, high-priority threats were identified for your technology stack based on recent NVD data. It's recommended to continue monitoring and practicing good security hygiene.",
            prioritizedCves: [],
          };
        }

        const cveDataString = JSON.stringify(relevantCves.map(cve => ({
            id: cve.id,
            severity: cve.severity,
            cvssScore: cve.cvssScore,
            description: cve.description,
            affectedProducts: cve.affectedProducts,
        })), null, 2);

        const { output } = await threatFocusPrompt({
            techStack: input.technologies.join(', '),
            cveData: cveDataString,
        });
        
        if (!output) {
            throw new Error("AI did not return a valid output.");
        }
        return output;

    } catch (error) {
        console.error("AI Threat Focus generation failed:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected AI error occurred during threat focus generation: ${errorMessage}`, analysisSummary: '', prioritizedCves: [] };
    }
  }
);

export async function generateThreatFocusReport(input: ThreatFocusInput): Promise<ThreatFocusOutput> {
  return generateThreatFocusFlow(input);
}
