
import * as admin from 'firebase-admin';
import serviceAccount from '../../service-account.json';

let db: admin.firestore.Firestore | null = null;

/**
 * Initializes the Firebase Admin SDK and Firestore database.
 * This function ensures that initialization only happens once.
 */
function initializeAdmin() {
    if (admin.apps.length === 0) {
        try {
            // Check if the service account has the necessary fields.
            // This is a simple check to prevent crashing if the file is empty.
            if (serviceAccount.project_id && serviceAccount.private_key) {
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
                console.log('Firebase Admin SDK initialized successfully.');
                db = admin.firestore();
            } else {
                console.warn("Service account is missing necessary credentials. Firestore will not be initialized.");
            }
        } catch (error) {
            console.error('FATAL: Firebase Admin SDK initialization failed.', error);
        }
    }
}

// Call initialization when the module is first loaded.
initializeAdmin();

/**
 * Gets the initialized Firestore database instance.
 * @returns {admin.firestore.Firestore | null} The Firestore instance, or null if initialization failed.
 */
export function getDb(): admin.firestore.Firestore | null {
  if (!db) {
    console.warn("Firestore database instance is not available. Initialization may have failed or not completed yet.");
  }
  return db;
}
