import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const config = {
  apiKey: "AIzaSyArGrUWsS-TtM37yZzUkv-mGekivqu5ShE",
  authDomain: "tripmate-63479.firebaseapp.com",
  projectId: "tripmate-63479",
  storageBucket: "tripmate-63479.firebasestorage.app",
  messagingSenderId: "673424110157",
  appId: "1:673424110157:web:ae6df7b02c96d6e967a204",
  measurementId: "G-XLKTXCDVLX",
};

export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

let app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;
let _storage: FirebaseStorage | null = null;

if (firebaseConfigured) {
  app = getApps()[0] ?? initializeApp(config);
  _auth = getAuth(app);
  _db = getFirestore(app);
  _storage = getStorage(app);
}

// Non-null asserted accessors — callers must check `firebaseConfigured` first.
export const auth = _auth as Auth;
export const db = _db as Firestore;
export const storage = _storage as FirebaseStorage;
export const firebaseApp = app as FirebaseApp;
