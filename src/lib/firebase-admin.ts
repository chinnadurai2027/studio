
import * as admin from 'firebase-admin';

// This file now exports the initialized db instance.
// The initialization logic is handled in a central place (e.g., src/ai/genkit.ts)
// to prevent race conditions and ensure it runs once.

// This function can be used to get the initialized instance.
export const getDb = () => {
  // If the app is already initialized, return the existing firestore instance.
  if (admin.apps.length > 0) {
      return admin.firestore();
  }
  // Return null if it's not initialized, and the calling code should handle this.
  return null;
}
