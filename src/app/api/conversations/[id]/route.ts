import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase-admin'
import { Timestamp } from 'firebase-admin/firestore'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    // Delete all messages in the conversation
    const messagesSnapshot = await adminDb
      .collection(`conversations/${conversationId}/messages`)
      .get()

    const batch = adminDb.batch()
    messagesSnapshot.docs.forEach((doc) => {
      batch.delete(doc.ref)
    })

    // Delete the conversation itself
    batch.delete(conversationDoc.ref)

    await batch.commit()

    // Update user stats
    await adminDb
      .collection('users')
      .doc(userId)
      .update({
        'stats.totalConversations': Math.max(
          0,
          (conversationDoc.data()?.stats?.totalConversations || 1) - 1
        ),
      })
      .catch(() => {
        // Ignore if user document doesn't exist
      })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Delete conversation error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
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
    const body = await request.json()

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

    // Update conversation
    const updateData: any = {
      updatedAt: Timestamp.now(),
    }

    if (body.title !== undefined) {
      updateData.title = body.title
    }

    if (body.isPinned !== undefined) {
      updateData.isPinned = body.isPinned
    }

    if (body.isArchived !== undefined) {
      updateData.isArchived = body.isArchived
    }

    if (body.model !== undefined) {
      updateData.model = body.model
    }

    await conversationDoc.ref.update(updateData)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Update conversation error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
