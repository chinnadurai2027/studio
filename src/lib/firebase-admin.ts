
import * as admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

// Function to safely initialize Firebase Admin SDK
const initializeFirebaseAdmin = () => {
    // Check if the app is already initialized to prevent re-initialization
    if (admin.apps.length > 0) {
        return;
    }

    // Resolve the path to the service account key file in the project root
    const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');

    // Check if the service account file exists before trying to read it
    if (fs.existsSync(serviceAccountPath)) {
        try {
            const serviceAccountString = fs.readFileSync(serviceAccountPath, 'utf8');
            // Check if the file is empty or just an empty object
            if (serviceAccountString.trim().length === 0 || serviceAccountString.trim() === '{}') {
                 console.warn("WARNING: service-account.json is empty. Firebase Admin SDK cannot be initialized. Please populate it with your credentials from the Firebase Console.");
                 return;
            }
            const serviceAccount = JSON.parse(serviceAccountString);

            // Initialize the app with credentials
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log("Firebase Admin SDK initialized successfully.");

        } catch (error) {
            console.error('ERROR: Firebase admin initialization failed. Check the format of your service-account.json file.', error);
        }
    } else {
        console.warn("WARNING: service-account.json not found. Firebase Admin SDK cannot be initialized. Please create it and add your credentials.");
    }
};

// Call the initialization function when this module is first loaded
initializeFirebaseAdmin();


/**
 * Gets the initialized Firestore database instance.
 * Returns null if the initialization failed, allowing parts of the app to run
 * without crashing if the service account key is not configured.
 * Callers of this function must handle the null case.
 * @returns {admin.firestore.Firestore | null} The Firestore instance or null.
 */
export const getDb = (): admin.firestore.Firestore | null => {
  if (admin.apps.length > 0) {
      return admin.firestore();
  }
  return null;
}
