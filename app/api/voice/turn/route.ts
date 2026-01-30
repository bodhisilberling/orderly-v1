import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const sessionId = formData.get('sessionId') as string
    const audioFile = formData.get('audio') as Blob

    if (!sessionId || !audioFile) {
      return NextResponse.json({ error: 'Session ID and audio required' }, { status: 400 })
    }

    // Create FormData for OpenAI Whisper API
    const whisperFormData = new FormData()
    whisperFormData.append('file', audioFile, 'audio.webm')
    whisperFormData.append('model', 'whisper-1')

    // Call OpenAI Whisper API directly
    const transcriptionResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: whisperFormData,
    })

    if (!transcriptionResponse.ok) {
      throw new Error(`Whisper API error: ${transcriptionResponse.status}`)
    }

    const transcriptionData = await transcriptionResponse.json()
    const transcript = transcriptionData.text

    if (!transcript || transcript.trim().length === 0) {
      return NextResponse.json({
        transcript: '',
        assistantMessage: "I didn't catch that. Could you speak a bit louder or try again?",
        clarifyingQuestion: null,
        cart: null,
        appliedActions: [],
        errors: ['No speech detected']
      })
    }

    // Forward to chat endpoint for processing
    const chatResponse = await fetch(new URL('/api/chat/turn', request.url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, text: transcript })
    })

    const chatData = await chatResponse.json()

    return NextResponse.json({
      ...chatData,
      transcript
    })
  } catch (err) {
    console.error('Voice turn error:', err)
    return NextResponse.json({
      transcript: '',
      assistantMessage: "I had trouble processing your voice. Please try typing your order instead.",
      clarifyingQuestion: null,
      cart: null,
      appliedActions: [],
      errors: ['Voice processing failed']
    })
  }
}
