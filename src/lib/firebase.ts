
// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration is read from environment variables
const firebaseConfig = {
  "projectId": "vulnlens-586ro",
  "appId": "1:789958971563:web:02caa66c74dca5dbc267ee",
  "storageBucket": "vulnlens-586ro.firebasestorage.app",
  "apiKey": "AIzaSyB3lUsH_9A9pwmj4mGNmVQNFN48B2z7fbI",
  "authDomain": "vulnlens-586ro.firebaseapp.com",
  "messagingSenderId": "789958971563",
  "measurementId": ""
};


// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

export { db };
