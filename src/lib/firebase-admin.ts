
import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// This is the path to the service account key file.
// IMPORTANT: This file should be added to .gitignore and not be committed to version control.
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

// We export a function to get the db instance to ensure it's initialized on-demand.
const getDb = () => {
    // If the app is already initialized, return the existing firestore instance.
    if (admin.apps.length > 0) {
        return admin.firestore();
    }

    // If not initialized, check for the service account file and initialize.
    if (fs.existsSync(serviceAccountPath)) {
      try {
        const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        return admin.firestore();
      } catch (error) {
        console.error('Firebase admin initialization error:', error);
        // Return null if initialization fails.
        return null;
      }
    } else {
        console.warn("service-account.json not found. Firestore Admin SDK cannot be initialized.");
        // Return null if the service account file is missing.
        return null;
    }
}

export { getDb };
