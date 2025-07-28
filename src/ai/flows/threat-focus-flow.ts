
'use server';

/**
 * @fileOverview An AI flow to generate a prioritized threat report based on a user's technology stack.
 *
 * - generateThreatFocusReport - A function that handles the threat analysis process.
 * - ThreatFocusInput - The input type for the generateThreatFocusReport function.
 * - ThreatFocusOutput - The return type for the generateThreatFocusReport function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getDb } from '@/lib/firebase-admin';
import { collection, getDocs, query, where, limit } from 'firebase/firestore';
import { CVE } from '@/types/cve';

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
});
export type ThreatFocusOutput = z.infer<typeof ThreatFocusOutputSchema>;

async function findRelevantCves(technologies: string[]): Promise<CVE[]> {
    const db = getDb();
    if (!db) {
        throw new Error("Firestore database is not initialized. Check your service-account.json setup.");
    }
    if (technologies.length === 0) {
        return [];
    }
    const q = query(
        collection(db, 'cves'),
        where('affectedProducts', 'array-contains-any', technologies),
        limit(50) // Limit to avoid excessive reads
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CVE));
}

const threatFocusPrompt = ai.definePrompt({
  name: 'threatFocusPrompt',
  input: { schema: z.object({ techStack: z.string(), cveData: z.string() }) },
  output: { schema: ThreatFocusOutputSchema },
  prompt: `
    You are a world-class cybersecurity threat analyst. Your task is to provide a prioritized threat intelligence report for a user based on their technology stack.

    The user's technology stack is: {{techStack}}

    Here is a list of relevant CVEs that may affect them, in stringified JSON format. Your job is to analyze these CVEs and determine which ones pose the most immediate and significant risk. Do not just pick the ones with the highest CVSS score; consider the context. For example, a vulnerability in a core framework like Node.js or a widely used database is likely more critical than a vulnerability in a niche utility.

    Based on your analysis, provide:
    1.  An "analysisSummary": A brief, high-level overview of the current threat landscape for their specific technologies. Mention any notable patterns or areas of concern.
    2.  A list of "prioritizedCves": Identify the top 3-5 most critical vulnerabilities that this organization should address immediately. For each CVE, provide the 'id', a concise 'reasoning' for its high priority (e.g., "This targets a core framework in your stack and is being actively exploited"), and a short, actionable 'recommendation' (e.g., "Upgrade to version X.Y.Z immediately.").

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
    const relevantCves = await findRelevantCves(input.technologies);

    if (relevantCves.length === 0) {
      return {
        analysisSummary: "No specific, high-priority threats were identified for your technology stack based on the available data. It's recommended to continue monitoring and practicing good security hygiene.",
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
    
    return output!;
  }
);

export async function generateThreatFocusReport(input: ThreatFocusInput): Promise<ThreatFocusOutput> {
  return generateThreatFocusFlow(input);
}
