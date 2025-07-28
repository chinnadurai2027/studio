
import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

let db: admin.firestore.Firestore | null = null;

// Function to safely read and parse the service account file
function getServiceAccount() {
    try {
        // Construct the path to the service account file in the project's root
        const serviceAccountPath = path.resolve(process.cwd(), 'service-account.json');
        
        // Check if the file exists
        if (!fs.existsSync(serviceAccountPath)) {
            console.warn(`[FIREBASE_ADMIN] service-account.json not found at: ${serviceAccountPath}. Firestore will not be initialized.`);
            return null;
        }

        // Read and parse the file
        const serviceAccountFile = fs.readFileSync(serviceAccountPath, 'utf8');
        if (!serviceAccountFile) {
            console.warn("[FIREBASE_ADMIN] service-account.json is empty. Firestore will not be initialized.");
            return null;
        }

        const serviceAccount = JSON.parse(serviceAccountFile);

        // Basic validation of the parsed object
        if (!serviceAccount.project_id || !serviceAccount.private_key) {
             console.warn("[FIREBASE_ADMIN] service-account.json is missing necessary fields (project_id, private_key). Firestore will not be initialized.");
             return null;
        }

        return serviceAccount;
    } catch (error) {
        console.error("[FIREBASE_ADMIN] Error reading or parsing service-account.json:", error);
        return null;
    }
}


/**
 * Initializes the Firebase Admin SDK and Firestore database.
 * This function ensures that initialization only happens once.
 */
function initializeAdmin() {
    if (admin.apps.length > 0) {
        if (!db) {
            db = admin.firestore();
        }
        return;
    }

    const serviceAccount = getServiceAccount();

    if (serviceAccount) {
        try {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
            console.log('[FIREBASE_ADMIN] Firebase Admin SDK initialized successfully.');
            db = admin.firestore();
        } catch (error) {
            console.error('[FIREBASE_ADMIN] FATAL: Firebase Admin SDK initialization failed.', error);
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
    console.warn("[FIREBASE_ADMIN] Firestore database instance is not available. Initialization may have failed or was skipped.");
  }
  return db;
}
