import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// This will run the initialization code in firebase-admin.ts
// when the server starts.
import '@/lib/firebase-admin';


export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
