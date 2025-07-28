import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// Firebase Admin SDK is now initialized in firebase-admin.ts
// This ensures that both AI flows and API routes use the same instance.
import '@/lib/firebase-admin';


export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
