import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; messageId: string } }
) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    const conversationId = params.id
    const messageId = params.messageId

    // Verify conversation ownership
    const conversationDoc = await adminDb
      .collection('conversations')
      .doc(conversationId)
      .get()

    if (!conversationDoc.exists || conversationDoc.data()?.userId !== userId) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Delete the message
    await adminDb
      .collection(`conversations/${conversationId}/messages`)
      .doc(messageId)
      .delete()

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Delete message error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

