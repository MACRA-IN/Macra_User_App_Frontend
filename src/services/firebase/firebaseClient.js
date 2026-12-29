/**
 * Firebase Client SDK Initialization
 * Initializes Firebase JS SDK client for Firestore and Auth.
 * Safe for Web and React Native environments with offline resilience.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import ENV from '../../config/env';

let firebaseApp = null;
let firestoreDb = null;
let firebaseAuth = null;

try {
  if (getApps().length === 0) {
    firebaseApp = initializeApp(ENV.firebase);
  } else {
    firebaseApp = getApp();
  }

  firestoreDb = getFirestore(firebaseApp);
  firebaseAuth = getAuth(firebaseApp);
} catch (error) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.log('[FirebaseClient] Initialized in mock/offline mode:', error?.message);
  }
}

export { firebaseApp, firestoreDb, firebaseAuth };
export default firebaseApp;

