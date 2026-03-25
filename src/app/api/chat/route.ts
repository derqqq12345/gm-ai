import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { generateResponse } from '@/lib/ollama'
import { getModel } from '@/config/models'
import { Timestamp, FieldValue } from 'firebase-admin/firestore'

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    // Parse request body
    const body = await request.json()
    const { message, conversationId, settings } = body

    if (!message || !conversationId) {
      return NextResponse.json(
        { error: 'Message and conversationId are required' },
        { status: 400 }
      )
    }

    // Verify conversation ownership using Admin SDK
    const conversationDoc = await adminDb.collection('conversations').doc(conversationId).get()
    
    if (!conversationDoc.exists || conversationDoc.data()?.userId !== userId) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    const conversation = conversationDoc.data()
    const modelConfig = getModel(conversation!.model)

    // Save user message using Admin SDK
    const userMessageData = {
      conversationId,
      role: 'user',
      content: message,
      model: conversation!.model,
      timestamp: Timestamp.now(),
      tokens: Math.ceil(message.length / 4),
      metadata: {},
    }

    const userMessageRef = await adminDb
      .collection(`conversations/${conversationId}/messages`)
      .add(userMessageData)

    // Generate AI response
    const startTime = Date.now()
    const aiResponse = await generateResponse(
      message,
      settings || conversation!.settings,
      modelConfig.ollamaModel
    )
    const generationTime = Date.now() - startTime

    // Save AI message using Admin SDK
    const assistantMessageData = {
      conversationId,
      role: 'assistant',
      content: aiResponse,
      model: conversation!.model,
      timestamp: Timestamp.now(),
      tokens: Math.ceil(aiResponse.length / 4),
      metadata: {
        tokenCount: Math.ceil(aiResponse.length / 4),
        generationTime,
        temperature: settings?.temperature || conversation!.settings.temperature,
        finishReason: 'stop',
      },
    }

    const aiMessageRef = await adminDb
      .collection(`conversations/${conversationId}/messages`)
      .add(assistantMessageData)

    // Update conversation
    await conversationDoc.ref.update({
      updatedAt: Timestamp.now(),
      lastMessagePreview: aiResponse.substring(0, 100),
      messageCount: FieldValue.increment(2),
    })

    // Update user stats
    await adminDb.collection('users').doc(userId).update({
      'stats.totalMessages': FieldValue.increment(2),
      'stats.tokensUsed': FieldValue.increment(
        Math.ceil(message.length / 4) + Math.ceil(aiResponse.length / 4)
      ),
      updatedAt: Timestamp.now(),
    }).catch(() => {
      // Ignore if user document doesn't exist
    })

    return NextResponse.json({
      userMessage: {
        id: userMessageRef.id,
        role: 'user',
        content: message,
        timestamp: new Date(),
      },
      assistantMessage: {
        id: aiMessageRef.id,
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
        model: conversation!.model,
        metadata: {
          tokenCount: Math.ceil(aiResponse.length / 4),
          generationTime,
          temperature: settings?.temperature || conversation!.settings.temperature,
          finishReason: 'stop',
        },
      },
    })
  } catch (error: any) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

