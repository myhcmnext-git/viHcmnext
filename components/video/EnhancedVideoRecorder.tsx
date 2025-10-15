"use client"

import { useState, useRef, useCallback, useEffect, forwardRef, useImperativeHandle } from "react"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Video, VideoOff, Square, Play, Pause, Download, Brain } from "lucide-react"
import { toast } from "sonner"
import FacialExpressionAnalyzer from "../facial-analysis/FacialExpressionAnalyzer"
import { type EmotionData, type FacialAnalysisResult } from "@/lib/facial-analysis"


interface EnhancedVideoRecorderProps {
  onVideoRecorded?: (videoBlob: Blob, videoUrl: string) => void
  onVideoUploaded?: (uploadedUrl: string) => void
  onFacialAnalysisComplete?: (analysis: FacialAnalysisResult) => void
  autoStart?: boolean
  maxDuration?: number
  enableFacialAnalysis?: boolean
  interview_id?: string
  candidate_id?: string
}

const EnhancedVideoRecorder = forwardRef<any, EnhancedVideoRecorderProps>(({
  onVideoRecorded,
  onVideoUploaded,
  onFacialAnalysisComplete,
  autoStart = false,
  maxDuration = 1800,
  enableFacialAnalysis = true,
  interview_id,
  candidate_id,
}, ref) => {
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [emotionTimeline, setEmotionTimeline] = useState<EmotionData[]>([])
  const [facialAnalysisResult, setFacialAnalysisResult] = useState<FacialAnalysisResult | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  
  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    stopRecording: () => {
      console.log("=== MANUAL STOP RECORDING CALLED ===")
      stopRecording()
    },
    stopFacialAnalysis: () => {
      console.log("=== MANUAL STOP FACIAL ANALYSIS CALLED ===")
      // The facial analysis will stop automatically when the component unmounts
      // or when the stream is stopped
    },
    uploadVideo: () => {
      console.log("=== MANUAL UPLOAD VIDEO CALLED ===")
      uploadVideo()
    }
  }))

  // Start camera preview
  const startCamera = useCallback(async () => {
    try {
      console.log("=== CAMERA ACCESS DEBUG ===")
      console.log("Requesting camera and microphone access...")
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      })

      console.log("Camera access granted!")
      console.log("Stream tracks:", mediaStream.getTracks().map(track => ({
        kind: track.kind,
        enabled: track.enabled,
        readyState: track.readyState
      })))

      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        console.log("Video element updated with stream")
      }
    } catch (error: any) {
      console.warn("Error accessing camera:", error)
      console.warn("Error details:", error.name, error.message)
      
      if (error.name === 'NotAllowedError') {
        toast.error("Camera access denied. Please allow camera and microphone permissions.")
      } else if (error.name === 'NotFoundError') {
        toast.error("No camera found. Please connect a camera and try again.")
      } else {
        toast.error("Failed to access camera and microphone: " + error.message)
      }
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

  // Upload video
  const uploadVideo = useCallback(async () => {
    console.log("=== VIDEO UPLOAD DEBUG ===")
    console.log("Recorded video URL:", recordedVideoUrl)
    console.log("Interview ID:", interview_id)
    console.log("Candidate ID:", candidate_id)
    
    if (!recordedVideoUrl) {
      console.log("No recorded video URL available")
      return
    }

    if (!interview_id) {
      console.log("No interview_id available")
      toast.error("Interview ID is required for video upload")
      return
    }

    setIsUploading(true)
    try {
      console.log("Fetching video blob...")
      const response = await fetch(recordedVideoUrl)
      const videoBlob = await response.blob()
      console.log("Video blob fetched:", videoBlob.size, "bytes")

      const formData = new FormData()
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-")
      const filename = `interview-recording-${timestamp}.webm`
      formData.append("file", videoBlob, filename)
      formData.append("interview_id", interview_id)
      if (candidate_id) {
        formData.append("candidate_id", candidate_id)
      }
      console.log("Uploading video with filename:", filename)
      console.log("Interview ID:", interview_id)
      console.log("Candidate ID:", candidate_id)

      const uploadResponse = await fetch("/api/video/upload-supabase", {
        method: "POST",
        body: formData,
      })

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json()
        throw new Error(errorData.error || "Upload failed")
      }

      const result = await uploadResponse.json()
      console.log("Video upload successful:", result.url)
      onVideoUploaded?.(result.url)
      toast.success("Video uploaded successfully")

      return result.url
    } catch (error) {
      console.warn("Error uploading video:", error)
      toast.error("Failed to upload video: " + (error as Error).message)
    } finally {
      setIsUploading(false)
    }
  }, [recordedVideoUrl, onVideoUploaded, interview_id, candidate_id])

  // Check supported MIME types
  const getSupportedMimeType = () => {
    const types = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8", 
      "video/webm",
      "video/mp4",
      "video/ogg"
    ]
    
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        console.log("Using supported MIME type:", type)
        return type
      }
    }
    
    console.log("No specific MIME type supported, using default")
    return undefined
  }

  // Start recording
  const startRecording = useCallback(async () => {
    console.log("=== VIDEO RECORDING DEBUG ===")
    console.log("Stream available:", !!stream)
    console.log("Current recording state:", isRecording)
    
    if (!stream) {
      console.log("No stream available, starting camera...")
      await startCamera()
      return
    }

    // Check if stream has active tracks
    const activeTracks = stream.getTracks().filter(track => track.readyState === 'live')
    console.log("Active tracks:", activeTracks.length)
    console.log("Track details:", activeTracks.map(track => ({
      kind: track.kind,
      enabled: track.enabled,
      readyState: track.readyState,
      muted: track.muted
    })))

    if (activeTracks.length === 0) {
      console.warn("No active tracks in stream - camera may not be ready yet")
      toast.error("Camera stream is not active. Please check camera permissions.")
      return
    }

    try {
      console.log("Creating MediaRecorder...")
      const mimeType = getSupportedMimeType()
      const options = mimeType ? { mimeType } : {}
      
      console.log("MediaRecorder options:", options)
      const mediaRecorder = new MediaRecorder(stream, options)

      // Validate MediaRecorder creation
      if (!mediaRecorder) {
        throw new Error("Failed to create MediaRecorder")
      }

      console.log("MediaRecorder created successfully")
      console.log("MediaRecorder state:", mediaRecorder.state)
      console.log("MediaRecorder mimeType:", mediaRecorder.mimeType)

      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
          console.log("Video chunk received:", event.data.size, "bytes")
        }
      }

      mediaRecorder.onstop = () => {
        console.log("Recording stopped, creating video blob...")
        console.log("Chunks collected:", chunksRef.current.length)
        console.log("Total chunks size:", chunksRef.current.reduce((total, chunk) => total + chunk.size, 0), "bytes")
        
        if (chunksRef.current.length === 0) {
          console.warn("No video chunks recorded!")
          toast.error("No video data was recorded. Please check camera permissions.")
          return
        }
        
        const videoBlob = new Blob(chunksRef.current, { type: "video/webm" })
        console.log("Video blob created:", videoBlob.size, "bytes")
        
        if (videoBlob.size === 0) {
          console.warn("Video blob is empty!")
          toast.error("Video recording failed - empty file generated.")
          return
        }
        
        const videoUrl = URL.createObjectURL(videoBlob)
        console.log("Video URL created:", videoUrl)
        setRecordedVideoUrl(videoUrl)
        onVideoRecorded?.(videoBlob, videoUrl)
        
        // Automatically upload the video after recording stops
        setTimeout(() => {
          console.log("Auto-uploading video after recording completion...")
          uploadVideo()
        }, 2000) // Give a moment for the blob to be ready
      }

      // Add a small delay to ensure stream is ready
      setTimeout(() => {
        try {
          console.log("Starting MediaRecorder...")
          console.log("MediaRecorder state before start:", mediaRecorder.state)
          
          // Try different chunk intervals if needed
          const chunkInterval = 1000 // Start with 1 second
          mediaRecorder.start(chunkInterval)
          
          console.log("MediaRecorder state after start:", mediaRecorder.state)
          setIsRecording(true)
          setIsPaused(false)
          console.log("Recording started successfully")
        } catch (startError: any) {
          console.warn("Error starting MediaRecorder:", startError)
          console.warn("Start error details:", startError.name, startError.message)
          
          // Try with a different approach
          try {
            console.log("Retrying with different parameters...")
            mediaRecorder.start() // Try without chunk interval
            setIsRecording(true)
            setIsPaused(false)
            console.log("Recording started with fallback method")
          } catch (retryError: any) {
            console.warn("Retry also failed:", retryError)
            toast.error("Failed to start recording: " + startError.message)
          }
        }
      }, 100)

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
    } catch (error: any) {
      console.warn("Error starting recording:", error)
      console.warn("Error details:", error.name, error.message)
      
      if (error.name === 'NotSupportedError') {
        toast.error("Video recording not supported in this browser. Please try a different browser.")
      } else if (error.name === 'InvalidStateError') {
        toast.error("Camera is not ready for recording. Please try again.")
      } else {
        toast.error("Failed to start recording: " + error.message)
      }
    }
  }, [stream, startCamera, maxDuration, onVideoRecorded, isRecording, uploadVideo])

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

  // Toggle pause/resume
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

  // Handle facial analysis updates
  const handleAnalysisUpdate = useCallback((emotions: EmotionData[]) => {
    setEmotionTimeline(emotions)
  }, [])

  // Handle facial analysis completion
  const handleAnalysisComplete = useCallback(
    async (result: FacialAnalysisResult) => {
      console.log("=== FACIAL ANALYSIS COMPLETE ===")
      console.log("Analysis result:", result)
      console.log("Setting facial analysis result...")
      setFacialAnalysisResult(result)
      onFacialAnalysisComplete?.(result)

      // Facial analysis will be saved to interview-feedback table when feedback is generated
      console.log("Facial analysis completed, will be saved with feedback data")
    },
    [onFacialAnalysisComplete],
  )

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // Auto-start if requested - simplified approach
  useEffect(() => {
    console.log("=== AUTO-START EFFECT ===")
    console.log("autoStart:", autoStart)
    console.log("Current stream:", !!stream)
    console.log("Current isRecording:", isRecording)
    
    if (autoStart && !stream && !isRecording) {
      console.log("Auto-starting camera...")
      
      const initializeRecording = async () => {
        try {
          console.log("Starting camera...")
          await startCamera()
          
          // Wait a bit for camera to initialize
          setTimeout(() => {
            console.log("Camera started, now starting recording...")
            if (!isRecording) {
              startRecording()
            }
          }, 2000)
          
        } catch (error: any) {
          console.warn("Error in auto-start:", error)
          toast.error("Failed to start camera automatically")
        }
      }
      
      initializeRecording()
    }

    return () => {
      console.log("Cleaning up video recorder...")
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [autoStart]) // Only depend on autoStart to avoid re-renders

  // Monitor stream availability and auto-start recording
  useEffect(() => {
    if (autoStart && stream && !isRecording && videoRef.current) {
      console.log("=== STREAM AVAILABLE - AUTO STARTING RECORDING ===")
      console.log("Stream:", !!stream)
      console.log("Video element:", !!videoRef.current)
      console.log("Currently recording:", isRecording)
      
      // Small delay to ensure everything is ready
      setTimeout(() => {
        if (stream && !isRecording) {
          console.log("Starting recording now that stream is available...")
          startRecording()
        }
      }, 1000)
    }
  }, [stream, autoStart, isRecording, startRecording])

  return (
    <div className="hidden">
      {/* Hidden video element for recording only */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-1 h-1 opacity-0 pointer-events-none"
      />
      
      {/* Hidden facial analysis for background processing */}
      {enableFacialAnalysis && (
        <FacialExpressionAnalyzer
          videoStream={stream}
          onAnalysisUpdate={handleAnalysisUpdate}
          onAnalysisComplete={handleAnalysisComplete}
          isActive={!!stream}
        />
      )}
    </div>
  )
})

EnhancedVideoRecorder.displayName = "EnhancedVideoRecorder"

export default EnhancedVideoRecorder