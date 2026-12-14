
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyAxSGi6KbKEqO0gGQEnumCAEsBeOWIiIqs",
  authDomain: "fbuliders.firebaseapp.com",
  projectId: "fbuliders",
  storageBucket: "fbuliders.firebasestorage.app",
  messagingSenderId: "350222596955",
  appId: "1:350222596955:web:7cfe6797987c7cff2f787e",
  measurementId: "G-ZW76NHG9E1"
}

const app = initializeApp(firebaseConfig)

export const MEMBERS = {
  ABI: '8SsONef1aebdbeUXz2SBHecWUrC2',
  HARI: 'GZw736Q1VcNWf7OyFAN4HCFqV3y1'
}

export const auth = getAuth(app)
export const db = getFirestore(app)
