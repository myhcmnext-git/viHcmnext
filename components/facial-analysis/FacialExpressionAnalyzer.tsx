"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Card } from "../ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "../ui/progress"
import { Eye, Brain, TrendingUp } from "lucide-react"

interface EmotionData {
  emotion: string
  confidence: number
  timestamp: number
}

interface FacialAnalysisResult {
  dominant_emotion: string
  emotion_distribution: Record<string, number>
  confidence_score: number
  analysis_duration: number
  total_frames: number
}

interface FacialExpressionAnalyzerProps {
  videoStream?: MediaStream | null
  onAnalysisUpdate?: (emotions: EmotionData[]) => void
  onAnalysisComplete?: (result: FacialAnalysisResult) => void
  isActive?: boolean
}

export default function FacialExpressionAnalyzer({
  videoStream,
  onAnalysisUpdate,
  onAnalysisComplete,
  isActive = false,
}: FacialExpressionAnalyzerProps) {
  const [currentEmotion, setCurrentEmotion] = useState("neutral")
  const [confidence, setConfidence] = useState(0)
  const [emotionHistory, setEmotionHistory] = useState<EmotionData[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [faceDetected, setFaceDetected] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const emotionCountsRef = useRef<Record<string, number>>({})

  // 🧠 Mock emotion detection
  const detectEmotion = useCallback(async (): Promise<EmotionData | null> => {
    if (!videoRef.current || !canvasRef.current) {
      console.log("Facial analysis: No video or canvas available")
      return null
    }

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx || video.videoWidth === 0) return null

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.drawImage(video, 0, 0)

    const emotions = ["happy", "sad", "angry", "surprised", "fearful", "disgusted", "neutral"]
    const mockEmotion = emotions[Math.floor(Math.random() * emotions.length)]
    const mockConfidence = Math.random() * 0.4 + 0.6 // 60–100%
    const detected = Math.random() > 0.1 // 90% chance

    setFaceDetected(detected)
    if (!detected) return null

    return {
      emotion: mockEmotion,
      confidence: mockConfidence,
      timestamp: Date.now(),
    }
  }, [])

  // 🎬 Start analysis
  const startAnalysis = useCallback(() => {
    if (!videoStream || !videoRef.current) return
    setIsAnalyzing(true)
    emotionCountsRef.current = {}

    intervalRef.current = setInterval(async () => {
      const emotionData = await detectEmotion()
      if (emotionData) {
        setCurrentEmotion(emotionData.emotion)
        setConfidence(emotionData.confidence)

        setEmotionHistory((prev) => {
          const updated = [...prev, emotionData].slice(-100)
          return updated
        })

        emotionCountsRef.current[emotionData.emotion] =
          (emotionCountsRef.current[emotionData.emotion] || 0) + 1
      }
    }, 1000)
  }, [videoStream, detectEmotion, onAnalysisUpdate])

  // 🛑 Stop analysis
  const stopAnalysis = useCallback(() => {
    setIsAnalyzing(false)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    if (emotionHistory.length > 0) {
      const totalFrames = emotionHistory.length
      const counts = emotionCountsRef.current
      const total = Object.values(counts).reduce((a, b) => a + b, 0)
      const distribution: Record<string, number> = {}
      Object.entries(counts).forEach(([e, c]) => (distribution[e] = (c / total) * 100))
      const dominant = Object.entries(distribution).sort(([, a], [, b]) => b - a)[0]?.[0] || "neutral"
      const avgConfidence = emotionHistory.reduce((s, d) => s + d.confidence, 0) / emotionHistory.length

      const result: FacialAnalysisResult = {
        dominant_emotion: dominant,
        emotion_distribution: distribution,
        confidence_score: avgConfidence,
        analysis_duration: emotionHistory.length,
        total_frames: totalFrames,
      }
      onAnalysisComplete?.(result)
    }
  }, [emotionHistory, onAnalysisComplete])

  // 🎥 Set video stream
  useEffect(() => {
    if (videoStream && videoRef.current) {
      videoRef.current.srcObject = videoStream
    }
  }, [videoStream])

  // 🔄 Control based on isActive
  useEffect(() => {
    console.log("=== FACIAL ANALYSIS DEBUG ===")
    console.log("isActive:", isActive)
    console.log("videoStream available:", !!videoStream)
    console.log("videoRef.current available:", !!videoRef.current)
    
    if (isActive && videoStream) {
      console.log("Starting facial analysis...")
      startAnalysis()
    } else {
      console.log("Stopping facial analysis...")
      stopAnalysis()
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isActive, videoStream, startAnalysis, stopAnalysis])

  // 📊 Notify parent of emotion updates (avoiding render cycle issues)
  useEffect(() => {
    if (emotionHistory.length > 0 && onAnalysisUpdate) {
      onAnalysisUpdate(emotionHistory)
    }
  }, [emotionHistory, onAnalysisUpdate])

  // 📊 Get emotion distribution
  const distribution = (() => {
    const counts: Record<string, number> = {}
    emotionHistory.forEach((d) => (counts[d.emotion] = (counts[d.emotion] || 0) + 1))
    const total = emotionHistory.length
    const dist: Record<string, number> = {}
    Object.entries(counts).forEach(([e, c]) => (dist[e] = (c / total) * 100))
    return Object.entries(dist).sort(([, a], [, b]) => b - a)
  })()

  return (
    <div className="space-y-4">
      <video ref={videoRef} autoPlay muted playsInline className="hidden" />
      <canvas ref={canvasRef} className="hidden" />

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold">Facial Expression Analysis</h3>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                isAnalyzing ? "bg-green-500 animate-pulse" : "bg-gray-400"
              }`}
            />
            <span className="text-sm text-gray-600">{isAnalyzing ? "Analyzing" : "Inactive"}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <Eye className="w-4 h-4" />
          <span className="text-sm">
            Face Detection:{" "}
            {faceDetected ? (
              <Badge variant="default" className="bg-green-500 text-white">
                Active
              </Badge>
            ) : (
              <Badge variant="secondary">No Face</Badge>
            )}
          </span>
        </div>

        {isAnalyzing && faceDetected && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Current Emotion:</span>
              <Badge variant="outline" className="capitalize">
                {currentEmotion}
              </Badge>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>Confidence</span>
                <span>{Math.round(confidence * 100)}%</span>
              </div>
              <Progress value={confidence * 100} className="h-2" />
            </div>
          </div>
        )}
      </Card>

      {distribution.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-green-500" />
            <h3 className="font-semibold">Emotion Distribution</h3>
          </div>
          <div className="space-y-3">
            {distribution.slice(0, 5).map(([emotion, percent]) => (
              <div key={emotion} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="capitalize">{emotion}</span>
                  <span>{Math.round(percent)}%</span>
                </div>
                <Progress value={percent} className="h-2" />
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-gray-500">
            Based on {emotionHistory.length} analysis frames
          </div>
        </Card>
      )}
    </div>
  )
}
