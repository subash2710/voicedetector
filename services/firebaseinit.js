// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyATBjB07WADzn93sVPB4QqFgGgs45z0mf8",
  authDomain: "voicedetector-64e59.firebaseapp.com",
  projectId: "voicedetector-64e59",
  storageBucket: "voicedetector-64e59.firebasestorage.app",
  messagingSenderId: "357520576426",
  appId: "1:357520576426:web:ce495661b4d17f4465e5d3",
  measurementId: "G-XKQFSFDHE6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);