import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { getModel } from '@/config/models'
import { Timestamp } from 'firebase-admin/firestore'

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const limitCount = parseInt(searchParams.get('limit') || '50')
    const archived = searchParams.get('archived') === 'true'

    // Get all conversations for user (no complex query to avoid index requirement)
    const conversationsRef = adminDb.collection('conversations')
    const snapshot = await conversationsRef
      .where('userId', '==', userId)
      .get()

    // Sort and filter in memory
    const conversations = snapshot.docs
      .filter((doc) => archived ? doc.data().isArchived : !doc.data().isArchived)
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate().toISOString(),
        updatedAt: doc.data().updatedAt?.toDate().toISOString(),
      }))
      .sort((a: any, b: any) => {
        const aTime = new Date(a.updatedAt).getTime()
        const bTime = new Date(b.updatedAt).getTime()
        return bTime - aTime
      })
      .slice(0, limitCount)

    return NextResponse.json({
      conversations,
      total: conversations.length,
      hasMore: conversations.length >= limitCount,
    })
  } catch (error: any) {
    console.error('Get conversations error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    // Parse request body
    const body = await request.json().catch(() => ({}))
    const { model = 'gm-1.0', settings } = body

    // Get default settings from model config
    const modelConfig = getModel(model)
    const conversationSettings = settings || modelConfig.defaultSettings

    // Create conversation using Admin SDK
    const conversationData = {
      userId,
      title: 'New Chat',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      model,
      settings: conversationSettings,
      isPinned: false,
      isArchived: false,
      messageCount: 0,
      lastMessagePreview: '',
      tags: [],
    }

    const conversationRef = await adminDb.collection('conversations').add(conversationData)

    // Update user stats
    const userRef = adminDb.collection('users').doc(userId)
    await userRef.update({
      'stats.totalConversations': (await userRef.get()).data()?.stats?.totalConversations + 1 || 1,
      updatedAt: Timestamp.now(),
    }).catch(() => {
      // If user document doesn't exist, create it
      userRef.set({
        uid: userId,
        email: decodedToken.email,
        stats: { totalConversations: 1, totalMessages: 0, tokensUsed: 0 },
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      }, { merge: true })
    })

    return NextResponse.json(
      {
        id: conversationRef.id,
        userId,
        model,
        settings: conversationSettings,
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Create conversation error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

