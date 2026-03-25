import { NextRequest } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { generateStreamingResponse, generateStreamingResponseWithHistory, ChatMessage } from '@/lib/ollama'
import { nanoid } from 'nanoid'
import { getModel } from '@/config/models'
import { Timestamp, FieldValue } from 'firebase-admin/firestore'

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401 }
      )
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    // Parse request body
    const body = await request.json()
    const { message, images, conversationId, settings } = body

    console.log('[API] 메시지 수신:', {
      messageLength: message?.length,
      imageCount: images?.length || 0,
      conversationId
    })

    if (!message || !conversationId) {
      return new Response(
        JSON.stringify({ error: 'Message and conversationId are required' }),
        { status: 400 }
      )
    }

    // Verify conversation ownership using Admin SDK
    const conversationDoc = await adminDb.collection('conversations').doc(conversationId).get()
    
    if (!conversationDoc.exists || conversationDoc.data()?.userId !== userId) {
      return new Response(
        JSON.stringify({ error: 'Conversation not found' }),
        { status: 404 }
      )
    }

    const conversation = conversationDoc.data()
    const modelConfig = getModel(conversation!.model)
    const isGM2OrHigher = parseFloat(conversation!.model.replace('gm-', '')) >= 2.0

    // GM 2.0 이상인 경우 이전 대화 히스토리 가져오기
    let chatHistory: ChatMessage[] = []
    if (isGM2OrHigher) {
      const messagesSnapshot = await adminDb
        .collection(`conversations/${conversationId}/messages`)
        .orderBy('timestamp', 'asc')
        .limit(20) // 최근 20개 메시지만 (컨텍스트 윈도우 고려)
        .get()

      chatHistory = messagesSnapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          role: data.role as 'user' | 'assistant',
          content: data.content,
          images: data.images, // 이미지 포함
        }
      })

      // 시스템 프롬프트 추가
      chatHistory.unshift({
        role: 'system',
        content: settings?.systemPrompt || conversation!.settings.systemPrompt,
      })

      // 현재 사용자 메시지 추가 (이미지 포함)
      chatHistory.push({
        role: 'user',
        content: message,
        images: images, // 이미지 추가
      })
    }

    // Save user message using Admin SDK
    const userMessageData = {
      conversationId,
      role: 'user',
      content: message,
      images: images || null, // 이미지 추가
      model: conversation!.model,
      timestamp: Timestamp.now(),
      tokens: Math.ceil(message.length / 4),
      metadata: {},
    }

    await adminDb
      .collection(`conversations/${conversationId}/messages`)
      .add(userMessageData)

    // Update conversation
    await conversationDoc.ref.update({
      updatedAt: Timestamp.now(),
      lastMessagePreview: message.substring(0, 100),
      messageCount: FieldValue.increment(1),
    })

    // Create readable stream
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const messageId = nanoid()
          let fullResponse = ''
          const startTime = Date.now()

          // Send start event
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'start',
                messageId,
              })}\n\n`
            )
          )

          // Stream AI response (GM 2.0 이상은 히스토리 포함, GM 1.0은 단일 메시지)
          if (isGM2OrHigher) {
            for await (const chunk of generateStreamingResponseWithHistory(
              chatHistory,
              settings || conversation!.settings,
              modelConfig.ollamaModel
            )) {
              fullResponse += chunk
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: 'chunk',
                    content: chunk,
                  })}\n\n`
                )
              )
            }
          } else {
            for await (const chunk of generateStreamingResponse(
              message,
              settings || conversation!.settings,
              modelConfig.ollamaModel
            )) {
              fullResponse += chunk
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: 'chunk',
                    content: chunk,
                  })}\n\n`
                )
              )
            }
          }

          const generationTime = Date.now() - startTime

          // Save AI message to Firestore using Admin SDK
          const assistantMessageData = {
            conversationId,
            role: 'assistant',
            content: fullResponse,
            model: conversation!.model,
            timestamp: Timestamp.now(),
            tokens: Math.ceil(fullResponse.length / 4),
            metadata: {
              tokenCount: Math.ceil(fullResponse.length / 4),
              generationTime,
              temperature:
                settings?.temperature || conversation!.settings.temperature,
              finishReason: 'stop',
            },
          }

          await adminDb
            .collection(`conversations/${conversationId}/messages`)
            .add(assistantMessageData)

          // Update conversation
          await adminDb.collection('conversations').doc(conversationId).update({
            updatedAt: Timestamp.now(),
            lastMessagePreview: fullResponse.substring(0, 100),
            messageCount: FieldValue.increment(1),
          })

          // Update user stats
          await adminDb.collection('users').doc(userId).update({
            'stats.totalMessages': FieldValue.increment(2), // user + assistant
            'stats.tokensUsed': FieldValue.increment(
              Math.ceil(message.length / 4) + Math.ceil(fullResponse.length / 4)
            ),
            updatedAt: Timestamp.now(),
          }).catch(() => {
            // Ignore if user document doesn't exist
          })

          // Send done event
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'done',
                messageId,
                metadata: {
                  tokenCount: Math.ceil(fullResponse.length / 4),
                  generationTime,
                },
              })}\n\n`
            )
          )

          controller.close()
        } catch (error: any) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'error',
                error: error.message || 'Streaming error',
              })}\n\n`
            )
          )
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error: any) {
    console.error('Streaming API error:', error)
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500 }
    )
  }
}

