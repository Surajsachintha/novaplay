import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDw2JuND-PaJ7Av_tqxtCXFNAJ0gai-pP8",
  authDomain: "filmhub-e606f.firebaseapp.com",
  projectId: "filmhub-e606f",
  storageBucket: "filmhub-e606f.firebasestorage.app",
  messagingSenderId: "738199283950",
  appId: "1:738199283950:web:68d35e37cc8446b5bbebff",
  measurementId: "G-3J5C9SQZD9"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const storage = getStorage(app);