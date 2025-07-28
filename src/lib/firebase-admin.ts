
import * as admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

let db: admin.firestore.Firestore | null = null;

const initializeFirebaseAdmin = () => {
  // If the app is already initialized, don't do it again.
  if (admin.apps.length > 0) {
    db = admin.firestore();
    return;
  }

  const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

  if (fs.existsSync(serviceAccountPath)) {
    try {
      const serviceAccountString = fs.readFileSync(serviceAccountPath, 'utf8');
      if (!serviceAccountString || serviceAccountString.trim() === '{}' || serviceAccountString.trim() === '') {
        console.warn(
          'WARNING: service-account.json is present but empty. Firebase Admin SDK cannot be initialized.'
        );
        return;
      }
      const serviceAccount = JSON.parse(serviceAccountString);
      
      // Check if serviceAccount has necessary properties
      if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
        console.warn('WARNING: service-account.json is incomplete. Firebase Admin SDK cannot be initialized.');
        return;
      }

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      console.log('Firebase Admin SDK initialized successfully.');
      db = admin.firestore();
    } catch (error) {
      console.error(
        'ERROR: Failed to initialize Firebase Admin SDK. Please ensure your service-account.json is valid JSON.',
        error
      );
    }
  } else {
    console.warn(
      'WARNING: service-account.json not found. Firebase Admin SDK cannot be initialized.'
    );
  }
};

// Run the initialization logic when this module is first loaded.
initializeFirebaseAdmin();

/**
 * Gets the initialized Firestore database instance.
 * Returns null if the admin SDK was not initialized.
 * @returns {admin.firestore.Firestore | null} The Firestore instance or null.
 */
export function getDb(): admin.firestore.Firestore | null {
  if (!db) {
    // Attempt to re-initialize if db is null, in case the file was created after server start.
    initializeFirebaseAdmin();
  }
  return db;
}
