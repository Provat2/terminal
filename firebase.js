import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB6Opfwb0-ASWGh8r-DIkPf9xs-q1TAyGE",
  authDomain: "terminal-f4f9c.firebaseapp.com",
  projectId: "terminal-f4f9c",
  storageBucket: "terminal-f4f9c.firebasestorage.app",
  messagingSenderId: "303763901668",
  appId: "1:303763901668:web:8857d599e01e0bbc3330f1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
