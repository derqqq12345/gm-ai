import { initializeApp, getApps, cert, type ServiceAccount } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

// Initialize Firebase Admin SDK
const apps = getApps()

if (!apps.length) {
  try {
    const serviceAccount: ServiceAccount = {
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }

    initializeApp({
      credential: cert(serviceAccount),
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    })
  } catch (error) {
    console.error('Firebase admin initialization error:', error)
  }
}

export const adminAuth = apps.length ? getAuth(apps[0]) : getAuth()
export const adminDb = apps.length ? getFirestore(apps[0]) : getFirestore()

