import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// Function to initialize Firebase Admin SDK
const initializeFirebaseAdmin = () => {
    if (admin.apps.length > 0) {
        return; // Already initialized
    }

    const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

    if (fs.existsSync(serviceAccountPath)) {
        try {
            const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
            if (Object.keys(serviceAccount).length === 0) {
                console.warn("service-account.json is empty. Firebase Admin SDK cannot be initialized.");
                return;
            }
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log("Firebase Admin SDK initialized successfully.");
        } catch (error) {
            console.error('Firebase admin initialization error:', error);
        }
    } else {
        console.warn("service-account.json not found. Firebase Admin SDK cannot be initialized.");
    }
};

// Initialize Firebase Admin when this module is loaded
initializeFirebaseAdmin();


export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
