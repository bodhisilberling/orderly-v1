'use client'

import React from "react"

import { useState, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Mic, MicOff, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface VoiceButtonProps {
  onRecordingComplete: (audioBlob: Blob) => Promise<void>
  disabled?: boolean
}

export function VoiceButton({ onRecordingComplete, disabled }: VoiceButtonProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const startRecording = useCallback(async () => {
    setError(null)
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      })
      
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop())
        
        setIsProcessing(true)
        try {
          await onRecordingComplete(audioBlob)
        } catch (err) {
          setError('Failed to process audio')
        } finally {
          setIsProcessing(false)
        }
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (err) {
      setError('Microphone permission denied')
      console.error('Failed to start recording:', err)
    }
  }, [onRecordingComplete])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }, [isRecording])

  const handleMouseDown = () => {
    if (!disabled && !isProcessing) {
      startRecording()
    }
  }

  const handleMouseUp = () => {
    stopRecording()
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault()
    if (!disabled && !isProcessing) {
      startRecording()
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault()
    stopRecording()
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button
        size="lg"
        variant={isRecording ? 'destructive' : 'default'}
        className={cn(
          'h-20 w-20 rounded-full transition-all duration-200',
          isRecording && 'scale-110 animate-pulse',
          isProcessing && 'opacity-50'
        )}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={stopRecording}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        disabled={disabled || isProcessing}
      >
        {isProcessing ? (
          <Loader2 className="h-8 w-8 animate-spin" />
        ) : isRecording ? (
          <MicOff className="h-8 w-8" />
        ) : (
          <Mic className="h-8 w-8" />
        )}
        <span className="sr-only">
          {isRecording ? 'Release to stop' : 'Hold to talk'}
        </span>
      </Button>
      
      <p className="text-sm text-muted-foreground text-center">
        {isProcessing ? (
          'Processing...'
        ) : isRecording ? (
          <span className="text-destructive font-medium">Recording... Release to send</span>
        ) : error ? (
          <span className="text-destructive">{error}</span>
        ) : (
          'Hold to talk'
        )}
      </p>
    </div>
  )
}
