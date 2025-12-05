import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD91UO5jrGmVuYEOVOR33uV8Vv21cs9oKY",
  authDomain: "udapp-4a994.firebaseapp.com",
  projectId: "udapp-4a994",
  storageBucket: "udapp-4a994.firebasestorage.app",
  messagingSenderId: "660016006102",
  appId: "1:660016006102:web:ab74f4f0d36d002e935a77",
  measurementId: "G-D9HMLNVJDZ",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
export const db = getFirestore(app);
