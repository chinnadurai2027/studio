
import * as admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

// Function to safely initialize Firebase Admin SDK
const initializeFirebaseAdmin = () => {
    // Check if the app is already initialized
    if (admin.apps.length > 0) {
        return;
    }

    // Resolve the path to the service account key file
    const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

    // Check if the service account file exists and is not empty
    if (fs.existsSync(serviceAccountPath)) {
        try {
            const serviceAccountString = fs.readFileSync(serviceAccountPath, 'utf8');
            if (serviceAccountString.trim().length === 0 || serviceAccountString.trim() === '{}') {
                 console.warn("service-account.json is empty. Firebase Admin SDK cannot be initialized.");
                 return;
            }
            const serviceAccount = JSON.parse(serviceAccountString);

            // Initialize the app with credentials
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log("Firebase Admin SDK initialized successfully.");

        } catch (error) {
            console.error('Firebase admin initialization error:', error);
            // Log the error but don't re-throw, so the app doesn't crash on startup
            // The getDb function will return null, and callers should handle it.
        }
    } else {
        console.warn("service-account.json not found. Firebase Admin SDK cannot be initialized.");
    }
};

// Call the initialization function when this module is first loaded
initializeFirebaseAdmin();


/**
 * Gets the initialized Firestore database instance.
 * Returns null if the initialization failed, allowing the application to run
 * without crashing if the service account key is not configured.
 * @returns {admin.firestore.Firestore | null} The Firestore instance or null.
 */
export const getDb = (): admin.firestore.Firestore | null => {
  if (admin.apps.length > 0) {
      return admin.firestore();
  }
  return null;
}
