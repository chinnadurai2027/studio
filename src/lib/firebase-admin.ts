
import * as admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

// This function initializes the Firebase Admin SDK.
// It's designed to be called once per application instance.
const initializeFirebaseAdmin = () => {
  // If the app is already initialized, don't do it again.
  if (admin.apps.length > 0) {
    return;
  }

  const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

  if (fs.existsSync(serviceAccountPath)) {
    try {
      const serviceAccountString = fs.readFileSync(serviceAccountPath, 'utf8');
      if (!serviceAccountString || serviceAccountString.trim() === '{}') {
        console.warn(
          'WARNING: service-account.json is empty. Firebase Admin SDK cannot be initialized.'
        );
        return;
      }
      const serviceAccount = JSON.parse(serviceAccountString);
      
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      console.log('Firebase Admin SDK initialized successfully.');
    } catch (error) {
      console.error(
        'ERROR: Failed to initialize Firebase Admin SDK. Please ensure your service-account.json is valid.',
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
 * Returns null if the admin SDK was not initialized, allowing the app to run without crashing.
 * @returns {admin.firestore.Firestore | null} The Firestore instance or null.
 */
export function getDb(): admin.firestore.Firestore | null {
  // Check if initialization was successful by seeing if any apps exist.
  if (admin.apps.length === 0) {
    return null;
  }
  return admin.firestore();
}
