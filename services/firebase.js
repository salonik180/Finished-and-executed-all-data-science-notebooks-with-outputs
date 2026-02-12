

import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyAIJoM8BZIscu6rkJ5AEcJ1rT1N4Yr1ImM",
  authDomain: "expofirebaseapp-9c671.firebaseapp.com",
  projectId: "expofirebaseapp-9c671",
  storageBucket: "expofirebaseapp-9c671.firebasestorage.app",
  messagingSenderId: "919167193943",
  appId: "1:919167193943:web:a8368caffe51881de3e412",
  measurementId: "G-G9BB0QKXTL"
};
// 1. Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// 2. Initialize Auth with Platform-specific persistence
let auth;
if (Platform.OS === 'web') {
  // Standard Web Auth
  auth = getAuth(app);
} else {
  // Mobile Auth with AsyncStorage persistence
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
  } catch (e) {
    // If already initialized (common during hot reload), use existing
    auth = getAuth(app);
  }
}

// 3. Initialize Firestore and Storage
const db = getFirestore(app);
const storage = getStorage(app);

export { auth, db, storage };
