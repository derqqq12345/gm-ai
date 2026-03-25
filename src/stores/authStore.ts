import { create } from 'zustand'
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { createUser, getUser } from '@/lib/firestore-helpers'
import type { User } from '@/types'

interface AuthState {
  user: User | null
  firebaseUser: FirebaseUser | null
  isLoading: boolean
  isInitialized: boolean
  error: string | null

  // Actions
  register: (email: string, password: string, displayName: string) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  logout: () => Promise<void>
  initialize: () => void
  clearError: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  firebaseUser: null,
  isLoading: false,
  isInitialized: false,
  error: null,

  register: async (email: string, password: string, displayName: string) => {
    try {
      set({ isLoading: true, error: null })

      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const firebaseUser = userCredential.user

      // Create user document in Firestore
      await createUser(firebaseUser.uid, email, displayName)

      // Get user data
      const userData = await getUser(firebaseUser.uid)

      set({ 
        firebaseUser,
        user: userData,
        isLoading: false,
      })
    } catch (error: any) {
      const errorMessage = error.code === 'auth/email-already-in-use'
        ? '이미 사용 중인 이메일입니다.'
        : error.code === 'auth/weak-password'
        ? '비밀번호는 최소 6자 이상이어야 합니다.'
        : '회원가입 중 오류가 발생했습니다.'

      set({ 
        error: errorMessage,
        isLoading: false,
      })
      throw error
    }
  },

  login: async (email: string, password: string) => {
    try {
      set({ isLoading: true, error: null })

      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const firebaseUser = userCredential.user

      // Get user data
      const userData = await getUser(firebaseUser.uid)

      set({ 
        firebaseUser,
        user: userData,
        isLoading: false,
      })
    } catch (error: any) {
      const errorMessage = error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password'
        ? '이메일 또는 비밀번호가 올바르지 않습니다.'
        : error.code === 'auth/invalid-credential'
        ? '이메일 또는 비밀번호가 올바르지 않습니다.'
        : '로그인 중 오류가 발생했습니다.'

      set({ 
        error: errorMessage,
        isLoading: false,
      })
      throw error
    }
  },

  loginWithGoogle: async () => {
    try {
      set({ isLoading: true, error: null })

      const provider = new GoogleAuthProvider()
      const userCredential = await signInWithPopup(auth, provider)
      const firebaseUser = userCredential.user

      // Check if user document exists, create if not
      let userData = await getUser(firebaseUser.uid)
      if (!userData) {
        await createUser(
          firebaseUser.uid,
          firebaseUser.email!,
          firebaseUser.displayName
        )
        userData = await getUser(firebaseUser.uid)
      }

      set({ 
        firebaseUser,
        user: userData,
        isLoading: false,
      })
    } catch (error: any) {
      const errorMessage = error.code === 'auth/popup-closed-by-user'
        ? '로그인이 취소되었습니다.'
        : 'Google 로그인 중 오류가 발생했습니다.'

      set({ 
        error: errorMessage,
        isLoading: false,
      })
      throw error
    }
  },

  logout: async () => {
    try {
      await firebaseSignOut(auth)
      set({ 
        user: null,
        firebaseUser: null,
        error: null,
      })
    } catch (error) {
      set({ error: '로그아웃 중 오류가 발생했습니다.' })
      throw error
    }
  },

  initialize: () => {
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userData = await getUser(firebaseUser.uid)
          set({ 
            firebaseUser,
            user: userData,
            isInitialized: true,
          })
        } catch (error) {
          console.error('Failed to load user data:', error)
          set({ 
            firebaseUser,
            user: null,
            isInitialized: true,
          })
        }
      } else {
        set({ 
          firebaseUser: null,
          user: null,
          isInitialized: true,
        })
      }
    })
  },

  clearError: () => set({ error: null }),
}))

