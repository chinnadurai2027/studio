
'use server';

/**
 * @fileOverview An AI flow to generate a threat intelligence briefing for a given CVE.
 *
 * - generateThreatBriefing - A function that triggers the threat intelligence analysis.
 * - ThreatBriefingInput - The input type for the generateThreatBriefing function.
 * - ThreatBriefingOutput - The return type for the generateThreatBriefing function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const ThreatBriefingInputSchema = z.object({
  cveId: z.string().describe("The Common Vulnerability and Exposures (CVE) identifier, e.g., 'CVE-2017-0144'."),
  description: z.string().describe("The detailed description of the vulnerability."),
});
export type ThreatBriefingInput = z.infer<typeof ThreatBriefingInputSchema>;

const RelatedEntitySchema = z.object({
    type: z.enum(["Threat Actor", "Malware", "Attack Pattern"]).describe("The type of the related entity."),
    name: z.string().describe("The name of the entity, e.g., 'APT28', 'WannaCry', 'T1566.001 - Phishing: Spearphishing Link'."),
    description: z.string().describe("A brief description of how this entity is connected to the CVE."),
});

const ThreatBriefingOutputSchema = z.object({
  summary: z.string().describe("A high-level summary of the threat landscape surrounding this CVE, including its overall impact and exploitation status."),
  relatedEntities: z.array(RelatedEntitySchema).describe("A list of correlated threat intelligence entities."),
  error: z.string().optional(),
});
export type ThreatBriefingOutput = z.infer<typeof ThreatBriefingOutputSchema>;


const threatBriefingPrompt = ai.definePrompt({
  name: 'threatBriefingPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: { schema: ThreatBriefingInputSchema },
  output: { schema: ThreatBriefingOutputSchema },
  prompt: `
    You are a world-class Threat Intelligence Analyst working for a top-tier cybersecurity firm. Your task is to create a "Threat Briefing" for a given vulnerability by fusing intelligence from multiple sources (simulated).

    The vulnerability is:
    - CVE ID: {{cveId}}
    - Description: {{description}}

    Your mission is to analyze this vulnerability and, based on your extensive knowledge base (simulating open-source intelligence, security blogs, CTI feeds, and malware analysis reports), produce a structured threat briefing.

    The briefing must contain:
    1.  **summary**: A concise overview of the threat. Is it being actively exploited? What is the main impact (e.g., ransomware deployment, data theft)? What is its significance (e.g., part of the Log4j crisis, used in SolarWinds attack)?
    2.  **relatedEntities**: A list of entities directly connected to this CVE. For each entity, you must provide:
        -   **type**: Is it a "Threat Actor", "Malware", or an "Attack Pattern" (from a framework like MITRE ATT&CK)?
        -   **name**: The specific name of the entity. For Attack Patterns, use the format "TXXXX - [Technique Name]".
        -   **description**: A short sentence explaining the relationship. For example: "APT29 has been observed using this vulnerability to gain initial access" or "The WannaCry ransomware worm exploited this vulnerability to propagate across networks."

    Find at least one of each entity type if plausible. If no public information links this CVE to a specific named entity, you may state that, but try to infer logical connections where possible. For instance, for a path traversal bug, you could link it to "T1083 - File and Directory Discovery".

    Generate the Threat Briefing for the provided CVE now.
  `,
});

const generateThreatBriefingFlow = ai.defineFlow(
  {
    name: 'generateThreatBriefingFlow',
    inputSchema: ThreatBriefingInputSchema,
    outputSchema: ThreatBriefingOutputSchema,
  },
  async (input) => {
    try {
        const { output } = await threatBriefingPrompt(input);
        if (!output) {
            throw new Error("AI did not return a valid output.");
        }
        return output;
    } catch (error) {
        console.error("AI Threat Briefing generation failed:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected AI error occurred during threat briefing generation: ${errorMessage}`, summary: '', relatedEntities: [] };
    }
  }
);

export async function generateThreatBriefing(input: ThreatBriefingInput): Promise<ThreatBriefingOutput> {
  return generateThreatBriefingFlow(input);
}
