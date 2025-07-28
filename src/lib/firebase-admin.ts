
import * as admin from 'firebase-admin';

let db: admin.firestore.Firestore | null = null;

function initializeDb() {
  if (admin.apps.length === 0) {
    try {
      // Use Application Default Credentials, the standard for Google Cloud environments.
      admin.initializeApp();
      console.log('Firebase Admin SDK initialized successfully using Application Default Credentials.');
    } catch (error) {
      console.error('FATAL: Firebase Admin SDK initialization failed.', error);
      // In a real production environment, you might want to throw or handle this more gracefully.
      // For now, we log the error and db will remain null.
      return;
    }
  }
  db = admin.firestore();
}

// Call initialization right away when the module is first loaded.
initializeDb();

/**
 * Gets the initialized Firestore database instance.
 * @returns {admin.firestore.Firestore | null} The Firestore instance, or null if initialization failed.
 */
export function getDb(): admin.firestore.Firestore | null {
  if (!db) {
    console.warn("Firestore database instance is not available. Initialization may have failed or not completed.");
  }
  return db;
}
