
'use server';

/**
 * @fileOverview An AI flow to generate remediation advice and code snippets for a given CVE.
 *
 * - generateRemediation - A function that triggers the remediation generation.
 * - RemediationInput - The input type for the generateRemediation function.
 * - RemediationOutput - The return type for the generateRemediation function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const RemediationInputSchema = z.object({
  cveId: z.string().describe("The Common Vulnerability and Exposures (CVE) identifier, e.g., 'CVE-2024-1002'."),
  cweId: z.string().describe("The Common Weakness Enumeration (CWE) identifier, e.g., 'CWE-79'."),
  description: z.string().describe("The detailed description of the vulnerability."),
  affectedProducts: z.array(z.string()).describe("A list of products known to be affected by the CVE, providing context for the fix."),
  userContext: z.string().optional().describe("Optional user-provided context about their environment, e.g., 'This is a Node.js server', 'We are using React 18'.")
});
export type RemediationInput = z.infer<typeof RemediationInputSchema>;

const RemediationOutputSchema = z.object({
  explanation: z.string().describe("A clear, concise explanation of the root cause of the vulnerability type (CWE)."),
  remediation: z.string().describe("A detailed, step-by-step guide on how to fix the vulnerability. This should include code examples where applicable and be formatted for easy reading (e.g., using Markdown)."),
  codeSnippet: z.optional(z.object({
    language: z.string().describe("The programming language of the code snippet (e.g., 'javascript', 'python', 'java')."),
    code: z.string().describe("The example code snippet demonstrating the fix."),
  })),
  error: z.string().optional(),
});
export type RemediationOutput = z.infer<typeof RemediationOutputSchema>;

const remediationPrompt = ai.definePrompt({
  name: 'remediationPrompt',
  model: googleAI.model('gemini-1.5-flash-latest'),
  input: { schema: RemediationInputSchema },
  output: { schema: RemediationOutputSchema },
  prompt: `
    You are a senior cybersecurity engineer and expert code reviewer specializing in vulnerability remediation.
    Your task is to provide a clear, actionable, and context-aware playbook to a developer on how to fix a specific vulnerability.

    Vulnerability Details:
    - CVE ID: {{cveId}}
    - CWE ID: {{cweId}}
    - Affected Products: {{#each affectedProducts}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
    - Description: {{description}}
    - User's Environment Context: {{#if userContext}}{{userContext}}{{else}}Not provided.{{/if}}

    Based on the provided information, especially the affected products and the user's context, generate a comprehensive remediation playbook with the following structure:
    1.  **explanation**: Briefly explain the root cause of this weakness (CWE). For example, for 'CWE-89' (SQL Injection), explain how it occurs when user input is not properly sanitized before being included in a database query.
    2.  **remediation**: Provide a detailed, step-by-step guide to fix the vulnerability. Be specific and format this as a readable list.
        - Instead of saying "sanitize user input," show *how* to do it.
        - If a specific patch version is mentioned in the CVE context, recommend upgrading and provide the version number.
        - If it's a known product, suggest specific actions like "Apply vendor patch KB5012345" or "Update the httpd.conf file to disable the vulnerable module."
        - Where possible, provide direct, stable links to official vendor advisories or patch notes.
    3.  **codeSnippet**: If applicable, provide a concise and secure code snippet demonstrating the fix. Use the user's context to choose the most relevant language (like JavaScript for a browser vulnerability, or Java for an Apache Struts issue). If a code snippet isn't relevant, you can omit this field. Ensure the language is specified.

    Focus on best practices. For example, for SQL injection, recommend parameterized queries or prepared statements over manual string escaping. For XSS, recommend using a modern frontend framework's templating system and explicitly encoding output.

    Generate the response now.
  `,
});

const generateRemediationFlow = ai.defineFlow(
  {
    name: 'generateRemediationFlow',
    inputSchema: RemediationInputSchema,
    outputSchema: RemediationOutputSchema,
  },
  async (input) => {
    try {
        const { output } = await remediationPrompt(input);
        if (!output) {
            throw new Error("AI did not return a valid output.");
        }
        return output;
    } catch (error) {
        console.error("AI Remediation generation failed:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { error: `An unexpected AI error occurred during remediation generation: ${errorMessage}`, explanation: '', remediation: '' };
    }
  }
);

export async function generateRemediation(input: RemediationInput): Promise<RemediationOutput> {
  return generateRemediationFlow(input);
}
