"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Video, VideoOff, Square, Play, Pause, Download } from "lucide-react"
import { toast } from "sonner"

interface VideoRecorderProps {
  onVideoRecorded?: (videoBlob: Blob, videoUrl: string) => void
  onVideoUploaded?: (uploadedUrl: string) => void
  autoStart?: boolean
  maxDuration?: number // in seconds
  interview_id?: string
  candidate_id?: string
}

export default function VideoRecorder({
  onVideoRecorded,
  onVideoUploaded,
  autoStart = false,
  maxDuration = 1800, // 30 minutes default
  interview_id,
  candidate_id,
}: VideoRecorderProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Start camera preview
  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      })

      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (error) {
      console.error("Error accessing camera:", error)
      toast.error("Failed to access camera and microphone")
    }
  }, [])

  // Stop camera
  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [stream])

  // Start recording
  const startRecording = useCallback(async () => {
    if (!stream) {
      await startCamera()
      return
    }

    try {
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp9",
      })

      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const videoBlob = new Blob(chunksRef.current, { type: "video/webm" })
        const videoUrl = URL.createObjectURL(videoBlob)
        setRecordedVideoUrl(videoUrl)
        onVideoRecorded?.(videoBlob, videoUrl)
      }

      mediaRecorder.start(1000) // Collect data every second
      setIsRecording(true)
      setIsPaused(false)

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const newTime = prev + 1
          if (newTime >= maxDuration) {
            stopRecording()
          }
          return newTime
        })
      }, 1000)

      toast.success("Recording started")
    } catch (error) {
      console.error("Error starting recording:", error)
      toast.error("Failed to start recording")
    }
  }, [stream, startCamera, maxDuration, onVideoRecorded])

  // Stop recording
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsPaused(false)

      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }

      toast.success("Recording stopped")
    }
  }, [isRecording])

  // Pause/Resume recording
  const togglePause = useCallback(() => {
    if (mediaRecorderRef.current) {
      if (isPaused) {
        mediaRecorderRef.current.resume()
        setIsPaused(false)
        toast.success("Recording resumed")
      } else {
        mediaRecorderRef.current.pause()
        setIsPaused(true)
        toast.success("Recording paused")
      }
    }
  }, [isPaused])

  // Upload video to Supabase
  const uploadVideo = useCallback(async () => {
    if (!recordedVideoUrl) return

    if (!interview_id) {
      toast.error("Interview ID is required for video upload")
      return
    }

    setIsUploading(true)
    try {
      // Convert blob URL back to blob
      const response = await fetch(recordedVideoUrl)
      const videoBlob = await response.blob()

      // Create form data
      const formData = new FormData()
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-")
      const filename = `interview-recording-${timestamp}.webm`
      formData.append("file", videoBlob, filename)
      formData.append("interview_id", interview_id)
      if (candidate_id) {
        formData.append("candidate_id", candidate_id)
      }

      // Upload to Supabase
      const uploadResponse = await fetch("/api/video/upload-supabase", {
        method: "POST",
        body: formData,
      })

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json()
        throw new Error(errorData.error || "Upload failed")
      }

      const result = await uploadResponse.json()
      onVideoUploaded?.(result.url)
      toast.success("Video uploaded successfully")

      return result.url
    } catch (error) {
      console.error("Error uploading video:", error)
      toast.error("Failed to upload video: " + (error as Error).message)
    } finally {
      setIsUploading(false)
    }
  }, [recordedVideoUrl, onVideoUploaded, interview_id, candidate_id])

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // Auto-start if requested
  useEffect(() => {
    if (autoStart) {
      startCamera()
    }

    return () => {
      stopCamera()
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [autoStart, startCamera, stopCamera])

  return (
    <Card className="p-6 space-y-4">
      <div className="relative">
        <video ref={videoRef} autoPlay muted playsInline className="w-full h-64 bg-gray-900 rounded-lg object-cover" />

        {/* Recording indicator */}
        {isRecording && (
          <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-500 text-white px-3 py-1 rounded-full">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            <span className="text-sm font-medium">
              {isPaused ? "PAUSED" : "REC"} {formatTime(recordingTime)}
            </span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4">
        {!stream && (
          <Button onClick={startCamera} variant="outline">
            <Video className="w-4 h-4 mr-2" />
            Start Camera
          </Button>
        )}

        {stream && !isRecording && (
          <Button onClick={startRecording} className="bg-red-500 hover:bg-red-600">
            <Video className="w-4 h-4 mr-2" />
            Start Recording
          </Button>
        )}

        {isRecording && (
          <>
            <Button onClick={togglePause} variant="outline">
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </Button>
            <Button onClick={stopRecording} variant="destructive">
              <Square className="w-4 h-4 mr-2" />
              Stop
            </Button>
          </>
        )}

        {stream && (
          <Button onClick={stopCamera} variant="outline">
            <VideoOff className="w-4 h-4 mr-2" />
            Stop Camera
          </Button>
        )}
      </div>

      {/* Recorded video preview and upload */}
      {recordedVideoUrl && (
        <div className="space-y-4">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">Recording completed</p>
            <video src={recordedVideoUrl} controls className="w-full h-48 bg-gray-900 rounded-lg" />
          </div>

          <div className="flex items-center justify-center gap-4">
            <Button onClick={uploadVideo} disabled={isUploading} className="bg-green-500 hover:bg-green-600">
              {isUploading ? (
                <>
                  <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Uploading...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Upload Video
                </>
              )}
            </Button>

            <Button
              onClick={() => {
                const a = document.createElement("a")
                a.href = recordedVideoUrl
                a.download = `interview-recording-${new Date().toISOString()}.webm`
                a.click()
              }}
              variant="outline"
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}