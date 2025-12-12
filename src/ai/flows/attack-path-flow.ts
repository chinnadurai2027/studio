
'use server';

/**
 * @fileOverview An AI flow to simulate a plausible attack path for a given CVE.
 *
 * - generateAttackPath - A function that triggers the attack path simulation.
 * - AttackPathInput - The input type for the generateAttackPath function.
 * - AttackPathOutput - The return type for the generateAttackPath function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const AttackPathInputSchema = z.object({
  cveId: z.string().describe("The Common Vulnerability and Exposures (CVE) identifier, e.g., 'CVE-2024-1001'."),
  cweId: z.string().describe("The Common Weakness Enumeration (CWE) identifier, e.g., 'CWE-78'."),
  description: z.string().describe("The detailed description of the vulnerability."),
  affectedProducts: z.array(z.string()).describe("A list of products known to be affected by the CVE."),
});
export type AttackPathInput = z.infer<typeof AttackPathInputSchema>;

const AttackStepSchema = z.object({
    stage: z.string().describe("The stage of the attack, e.g., 'Initial Access', 'Execution', 'Persistence', 'Privilege Escalation', 'Lateral Movement', 'Exfiltration'."),
    description: z.string().describe("A detailed description of the actions an attacker would take at this stage."),
});

const AttackPathOutputSchema = z.object({
  attackVector: z.string().describe("A summary of the most likely attack vector (e.g., 'Unauthenticated remote attacker over the network')."),
  attackChain: z.array(AttackStepSchema).describe("A plausible, step-by-step chain of events an attacker might follow to exploit this vulnerability and achieve a goal."),
  error: z.string().optional(),
});
export type AttackPathOutput = z.infer<typeof AttackPathOutputSchema>;

const attackPathPrompt = ai.definePrompt({
  name: 'attackPathPrompt',
  input: { schema: AttackPathInputSchema },
  output: { schema: AttackPathOutputSchema },
  prompt: `
    You are a creative and experienced ethical hacker and threat analyst. Your task is to simulate a plausible attack chain for a given vulnerability.
    Think like an attacker. Your goal is not just to state the vulnerability, but to narrate a story of how it would be exploited in a realistic (though hypothetical) corporate environment.

    Vulnerability Details:
    - CVE ID: {{cveId}}
    - CWE ID: {{cweId}}
    - Affected Products: {{#each affectedProducts}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
    - Description: {{description}}

    Based on these details,
    1.  **attackVector**: Concisely describe the entry point. How does the attacker interact with the vulnerable system? (e.g., "Via a malicious HTTP request to a public-facing web server," "By tricking a user into opening a specially crafted file.")
    2.  **attackChain**: Create a step-by-step narrative of the attack. It should contain between 3 and 5 steps. Each step must have a 'stage' (from a standard kill chain like 'Initial Access', 'Execution', 'Privilege Escalation', 'Lateral Movement', 'Exfiltration') and a 'description' of the action.

    Make it a compelling and logical story. For example, after gaining initial access, where does the attacker go next? Do they try to escalate privileges? Move to other systems? Steal data? Be specific and creative.

    Example for a remote code execution vulnerability on a web server:
    - Stage: Initial Access, Description: The attacker sends a crafted packet to the vulnerable web server, exploiting the bug to gain a low-privilege shell.
    - Stage: Privilege Escalation, Description: The attacker uses a known kernel exploit on the now-compromised server to gain root access.
    - Stage: Lateral Movement, Description: From the compromised web server, the attacker scans the internal network and finds an unpatched database server. They use the root access to pivot to this new target.
    - Stage: Exfiltration, Description: The attacker compresses sensitive customer data from the database and sends it to an external server they control.

    Generate the simulation for the provided CVE now.
  `,
});

const generateAttackPathFlow = ai.defineFlow(
  {
    name: 'generateAttackPathFlow',
    inputSchema: AttackPathInputSchema,
    outputSchema: AttackPathOutputSchema,
  },
  async (input) => {
    try {
        const { output } = await attackPathPrompt(input);
        return output!;
    } catch (error) {
        console.error("AI Attack Path generation failed:", error);
        if (error instanceof Error && (error.message.includes('429') || error.message.includes('503'))) {
            return { error: 'The AI model is currently overloaded. Please try again in a moment.', attackVector: '', attackChain: [] };
        }
        return { error: 'An unexpected AI error occurred during attack path simulation.', attackVector: '', attackChain: [] };
    }
  }
);

export async function generateAttackPath(input: AttackPathInput): Promise<AttackPathOutput> {
  return generateAttackPathFlow(input);
}
