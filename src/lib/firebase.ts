// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration is read from environment variables
const firebaseConfig = {
  apiKey: "AIzaSyC2NXvHXX0hqxZcWDEiw3fgymELLth5BUo",
  authDomain: "vulnlens-d60c8.firebaseapp.com",
  projectId: "vulnlens-d60c8",
  storageBucket: "vulnlens-d60c8.appspot.com",
  messagingSenderId: "600087637654",
  appId: "1:600087637654:web:3e5921cc9b95d633b79cb7",
  measurementId: "G-DPVQ04NDDG"
};


// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

export { db };
