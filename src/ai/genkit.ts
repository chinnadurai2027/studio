import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// Firebase Admin SDK is now initialized in firebase-admin.ts
// This ensures that all parts of the app use the same instance.
import '@/lib/firebase-admin';


export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
