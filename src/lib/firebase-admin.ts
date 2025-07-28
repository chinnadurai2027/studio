
import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// This is the path to the service account key file.
// IMPORTANT: This file should be added to .gitignore and not be committed to version control.
const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

let db: admin.firestore.Firestore | null = null;

if (fs.existsSync(serviceAccountPath)) {
  try {
    if (!admin.apps.length) {
      const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
      admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
      });
    }
    db = admin.firestore();
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
} else {
    console.warn("service-account.json not found. Firestore Admin SDK will not be initialized. This is expected if you haven't configured it yet.");
}


// We export a function to get the db instance to ensure it's initialized.
const getDb = () => {
    // We return the initialized db instance, or null if it failed or the file doesn't exist.
    // The API routes will need to handle the null case.
    return db;
}

export { getDb };
