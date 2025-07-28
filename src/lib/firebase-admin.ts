
import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// This is the path to the service account key file.
// IMPORTANT: This file should be added to .gitignore and not be committed to version control.
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

if (!admin.apps.length) {
  try {
    // Only attempt to initialize if the file exists.
    if (fs.existsSync(serviceAccountPath)) {
        const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    }
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
}

const db = admin.apps.length ? admin.firestore() : null;

// We export a function to get the db instance to ensure it's initialized.
const getDb = () => {
    if (!db) {
        // This will be the error if the service-account.json is missing or invalid.
        throw new Error("Firestore is not initialized. Check your service-account.json file and server logs.");
    }
    return db;
}

export { getDb };
