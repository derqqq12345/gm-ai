import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  type QueryConstraint,
  increment,
} from 'firebase/firestore'
import { db } from './firebase'
import type { User, Conversation, Message, ModelSettings } from '@/types'
import type { FirestoreUser, FirestoreConversation, FirestoreMessage } from '@/types/database'

// ===== User Functions =====

export async function createUser(userId: string, email: string, displayName: string | null): Promise<void> {
  const userRef = doc(db, 'users', userId)
  const userData: FirestoreUser = {
    uid: userId,
    email,
    displayName,
    photoURL: null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    lastLoginAt: Timestamp.now(),
    preferences: {
      theme: 'system',
      language: 'ko',
      defaultModel: 'gm-1.0',
      defaultSettings: {
        temperature: 0.7,
        maxTokens: 2000,
        topP: 0.9,
        systemPrompt: '당신은 친절하고 도움이 되는 AI 어시스턴트입니다.',
      },
    },
    stats: {
      totalConversations: 0,
      totalMessages: 0,
      tokensUsed: 0,
    },
    profile: {
      bio: null,
      location: null,
    },
  }

  await setDoc(userRef, userData)
}

export async function getUser(userId: string): Promise<User | null> {
  const userRef = doc(db, 'users', userId)
  const userSnap = await getDoc(userRef)

  if (!userSnap.exists()) return null

  const data = userSnap.data() as FirestoreUser
  return {
    ...data,
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate(),
    lastLoginAt: data.lastLoginAt.toDate(),
  }
}

export async function updateUser(userId: string, updates: Partial<FirestoreUser>): Promise<void> {
  const userRef = doc(db, 'users', userId)
  await updateDoc(userRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  })
}

// ===== Conversation Functions =====

export async function createConversation(
  userId: string,
  settings: ModelSettings
): Promise<string> {
  const conversationData: Omit<FirestoreConversation, 'id'> = {
    userId,
    title: 'New Chat',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    model: 'gm-1.0',
    settings,
    isPinned: false,
    isArchived: false,
    messageCount: 0,
    lastMessagePreview: '',
    tags: [],
  }

  const docRef = await addDoc(collection(db, 'conversations'), conversationData)

  // Update user stats
  const userRef = doc(db, 'users', userId)
  await updateDoc(userRef, {
    'stats.totalConversations': increment(1),
    updatedAt: Timestamp.now(),
  })

  return docRef.id
}

export async function getConversations(
  userId: string,
  limitCount = 50
): Promise<Conversation[]> {
  const constraints: QueryConstraint[] = [
    where('userId', '==', userId),
    where('isArchived', '==', false),
    orderBy('updatedAt', 'desc'),
    limit(limitCount),
  ]

  const q = query(collection(db, 'conversations'), ...constraints)
  const snapshot = await getDocs(q)

  return snapshot.docs.map((doc) => {
    const data = doc.data() as FirestoreConversation
    return {
      ...data,
      id: doc.id,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    }
  })
}

export async function getConversation(conversationId: string): Promise<Conversation | null> {
  const conversationRef = doc(db, 'conversations', conversationId)
  const conversationSnap = await getDoc(conversationRef)

  if (!conversationSnap.exists()) return null

  const data = conversationSnap.data() as FirestoreConversation
  return {
    ...data,
    id: conversationSnap.id,
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate(),
  }
}

export async function updateConversation(
  conversationId: string,
  updates: Partial<FirestoreConversation>
): Promise<void> {
  const conversationRef = doc(db, 'conversations', conversationId)
  await updateDoc(conversationRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteConversation(conversationId: string): Promise<void> {
  const conversationRef = doc(db, 'conversations', conversationId)
  await deleteDoc(conversationRef)

  // Delete all messages in the conversation
  const messagesQuery = query(
    collection(db, `conversations/${conversationId}/messages`)
  )
  const messagesSnapshot = await getDocs(messagesQuery)

  const deletePromises = messagesSnapshot.docs.map((doc) => deleteDoc(doc.ref))
  await Promise.all(deletePromises)
}

// ===== Message Functions =====

export async function getMessages(conversationId: string): Promise<Message[]> {
  const q = query(
    collection(db, `conversations/${conversationId}/messages`),
    orderBy('timestamp', 'asc')
  )

  const snapshot = await getDocs(q)

  return snapshot.docs.map((doc) => {
    const data = doc.data() as FirestoreMessage
    return {
      ...data,
      id: doc.id,
      timestamp: data.timestamp.toDate(),
    }
  })
}

export async function addMessage(
  conversationId: string,
  message: Omit<FirestoreMessage, 'id' | 'timestamp'>
): Promise<string> {
  const messageData = {
    ...message,
    timestamp: Timestamp.now(),
  }

  const docRef = await addDoc(
    collection(db, `conversations/${conversationId}/messages`),
    messageData
  )

  // Update conversation metadata
  const conversationRef = doc(db, 'conversations', conversationId)
  await updateDoc(conversationRef, {
    updatedAt: Timestamp.now(),
    messageCount: increment(1),
    lastMessagePreview: message.content.substring(0, 100),
  })

  // Update user stats if it's a message (not system)
  if (message.role !== 'system') {
    const conversation = await getConversation(conversationId)
    if (conversation) {
      const userRef = doc(db, 'users', conversation.userId)
      await updateDoc(userRef, {
        'stats.totalMessages': increment(1),
        updatedAt: Timestamp.now(),
      })
    }
  }

  return docRef.id
}

export async function updateMessage(
  conversationId: string,
  messageId: string,
  updates: Partial<FirestoreMessage>
): Promise<void> {
  const messageRef = doc(db, `conversations/${conversationId}/messages`, messageId)
  await updateDoc(messageRef, updates)
}

export async function deleteMessage(conversationId: string, messageId: string): Promise<void> {
  const messageRef = doc(db, `conversations/${conversationId}/messages`, messageId)
  await deleteDoc(messageRef)
}

