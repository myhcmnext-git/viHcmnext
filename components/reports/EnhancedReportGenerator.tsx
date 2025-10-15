"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { FileText, Video, Brain, Star, Clock, User, Mail, Calendar } from "lucide-react"
import { toast } from "sonner"
import { generateInterviewPDF, type InterviewReportData } from "@/lib/pdf-generator"
import { generateEmotionInsights } from "@/lib/facial-analysis"

interface EnhancedReportGeneratorProps {
  candidate: {
    userName: string
    userEmail: string
    feedback: {
      feedback: {
        rating: {
          totalRating: number
          technicalSkills: number
          communication: number
          problemSolving: number
          experience: number
        }
        summery: string[]
        recommendation: boolean
        recommendationMsg: string
      }
    }
  }
  interviewId: string
  videoUrl?: string
  facialAnalysis?: any
  interviewDuration?: number
  interviewDate?: string
  conversationTranscript?: string
}

export default function EnhancedReportGenerator({
  candidate,
  interviewId,
  videoUrl,
  facialAnalysis,
  interviewDuration,
  interviewDate,
  conversationTranscript,
}: EnhancedReportGeneratorProps) {
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [isDownloadingVideo, setIsDownloadingVideo] = useState(false)
  const [isDownloadingAudio, setIsDownloadingAudio] = useState(false)

  const feedback = candidate?.feedback?.feedback

  // Generate PDF report
  const handleGeneratePDF = async () => {
    setIsGeneratingPDF(true)
    try {
      const reportData: InterviewReportData = {
        candidate: {
          name: candidate?.userName || candidate?.username || 'Unknown User',
          email: candidate?.userEmail || candidate?.useremail || 'No email provided',
          interview_id: interviewId,
          date: interviewDate || new Date().toISOString(),
        },
        feedback,
        videoUrl,
        interviewDuration,
        facialAnalysis: facialAnalysis
          ? {
              ...facialAnalysis,
              ...generateEmotionInsights(facialAnalysis),
            }
          : undefined,
      }

      const pdfBlob = await generateInterviewPDF(reportData)

      // Download PDF
      const url = URL.createObjectURL(pdfBlob)
      const a = document.createElement("a")
      a.href = url
      a.download = `interview-report-${candidate?.userName || candidate?.username || 'unknown'}-${interviewId}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success("PDF report generated successfully")
    } catch (error) {
      console.error("Error generating PDF:", error)
      toast.error("Failed to generate PDF report")
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  // Download video
  const handleDownloadVideo = async () => {
    if (!videoUrl) return

    setIsDownloadingVideo(true)
    try {
      const response = await fetch(videoUrl)
      const blob = await response.blob()

      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `interview-video-${candidate?.userName || candidate?.username || 'unknown'}-${interviewId}.webm`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success("Video downloaded successfully")
    } catch (error) {
      console.error("Error downloading video:", error)
      toast.error("Failed to download video")
    } finally {
      setIsDownloadingVideo(false)
    }
  }

  // Download audio transcript
  const handleDownloadAudio = async () => {
    if (!conversationTranscript) {
      toast.error("No conversation transcript available")
      return
    }

    setIsDownloadingAudio(true)
    try {
      const transcriptData = typeof conversationTranscript === 'string' 
        ? conversationTranscript 
        : JSON.stringify(conversationTranscript, null, 2)
      
      const blob = new Blob([transcriptData], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `interview-transcript-${candidate?.userName || candidate?.username || 'unknown'}-${interviewId}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast.success("Transcript downloaded successfully")
    } catch (error) {
      console.error("Error downloading transcript:", error)
      toast.error("Failed to download transcript")
    } finally {
      setIsDownloadingAudio(false)
    }
  }

  const getRatingColor = (rating: number) => {
    if (rating >= 7) return "text-green-600"
    if (rating >= 5) return "text-yellow-600"
    return "text-red-600"
  }

  const getRatingBadgeColor = (rating: number) => {
    if (rating >= 7) return "bg-green-100 text-green-800"
    if (rating >= 5) return "bg-yellow-100 text-yellow-800"
    return "bg-red-100 text-red-800"
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center font-bold text-lg">
              {candidate?.userName?.[0]?.toUpperCase() || candidate?.username?.[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <h2 className="text-xl font-bold">{candidate?.userName || candidate?.username || 'Unknown User'}</h2>
              <p className="text-gray-600 flex items-center gap-1">
                <Mail className="w-4 h-4" />
                {candidate?.userEmail || candidate?.useremail || 'No email provided'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${getRatingColor(feedback.rating.totalRating)}`}>
              {feedback.rating.totalRating}/10
            </div>
            <Badge className={getRatingBadgeColor(feedback.rating.totalRating)}>
              {feedback.recommendation ? "Recommended" : "Not Recommended"}
            </Badge>
          </div>
        </div>

        {/* Interview Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <User className="w-4 h-4" />
            <span>Interview ID: {interviewId}</span>
          </div>
          {interviewDate && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>{new Date(interviewDate).toLocaleDateString()}</span>
            </div>
          )}
          {interviewDuration && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>{Math.round(interviewDuration / 60)} minutes</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button onClick={handleGeneratePDF} disabled={isGeneratingPDF} className="flex items-center gap-2">
            {isGeneratingPDF ? (
              <>
                <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Generating...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Download PDF Report
              </>
            )}
          </Button>

          {videoUrl && (
            <Button
              onClick={handleDownloadVideo}
              disabled={isDownloadingVideo}
              variant="outline"
              className="flex items-center gap-2 bg-transparent"
            >
              {isDownloadingVideo ? (
                <>
                  <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-600 border-t-transparent" />
                  Downloading...
                </>
              ) : (
                <>
                  <Video className="w-4 h-4" />
                  Download Video
                </>
              )}
            </Button>
          )}

          {conversationTranscript && (
            <Button
              onClick={handleDownloadAudio}
              disabled={isDownloadingAudio}
              variant="outline"
              className="flex items-center gap-2 bg-transparent"
            >
              {isDownloadingAudio ? (
                <>
                  <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-600 border-t-transparent" />
                  Downloading...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Download Transcript
                </>
              )}
            </Button>
          )}

          {!videoUrl && !conversationTranscript && (
            <div className="text-sm text-gray-500 italic">
              Video and transcript data not available. This may be due to missing database columns.
            </div>
          )}
        </div>
      </Card>

      {/* Skills Assessment */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Star className="w-5 h-5" />
          Skills Assessment
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Technical Skills</span>
              <span className="text-sm">{feedback.rating.technicalSkills}/10</span>
            </div>
            <Progress value={feedback.rating.technicalSkills * 10} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Communication</span>
              <span className="text-sm">{feedback.rating.communication}/10</span>
            </div>
            <Progress value={feedback.rating.communication * 10} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Problem Solving</span>
              <span className="text-sm">{feedback.rating.problemSolving}/10</span>
            </div>
            <Progress value={feedback.rating.problemSolving * 10} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium">Experience</span>
              <span className="text-sm">{feedback.rating.experience}/10</span>
            </div>
            <Progress value={feedback.rating.experience * 10} className="h-2" />
          </div>
        </div>
      </Card>

      {/* Performance Summary */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Performance Summary</h3>
        <div className="bg-gray-50 p-4 rounded-lg">
          {feedback?.summery && Array.isArray(feedback.summery) ? (
            feedback.summery.map((summary, index) => (
              <p key={index} className="mb-2 last:mb-0">
                • {summary}
              </p>
            ))
          ) : (
            <p className="text-gray-500">No performance summary available</p>
          )}
        </div>
      </Card>

      {/* Facial Analysis */}
      {facialAnalysis && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Facial Expression Analysis
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">Dominant Emotion</h4>
              <Badge variant="outline" className="capitalize text-lg px-3 py-1">
                {facialAnalysis.dominant_emotion}
              </Badge>
              <div className="mt-4">
                <p className="text-sm text-gray-600">
                  Confidence: {Math.round(facialAnalysis.confidence_score * 100)}%
                </p>
                <p className="text-sm text-gray-600">Analysis Duration: {facialAnalysis.analysis_duration} seconds</p>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Emotion Distribution</h4>
              <div className="space-y-2">
                {Object.entries(facialAnalysis.emotion_distribution)
                  .sort(([, a], [, b]) => (b as number) - (a as number))
                  .slice(0, 3)
                  .map(([emotion, percentage]) => (
                    <div key={emotion} className="flex justify-between items-center">
                      <span className="capitalize text-sm">{emotion}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={percentage as number} className="w-20 h-2" />
                        <span className="text-sm w-10">{Math.round(percentage as number)}%</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Conversation Transcript */}
      {conversationTranscript && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Conversation Transcript
          </h3>
          <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
            <pre className="whitespace-pre-wrap text-sm text-gray-700">
              {typeof conversationTranscript === 'string' 
                ? conversationTranscript 
                : JSON.stringify(conversationTranscript, null, 2)}
            </pre>
          </div>
        </Card>
      )}

      {/* Recommendation */}
      <Card className={`p-6 ${feedback.recommendation ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
        <h3 className="text-lg font-semibold mb-4">Final Recommendation</h3>
        <div className={`p-4 rounded-lg ${feedback.recommendation ? "bg-green-100" : "bg-red-100"}`}>
          <p className={`font-medium ${feedback.recommendation ? "text-green-800" : "text-red-800"}`}>
            {feedback.recommendation ? "RECOMMENDED" : "NOT RECOMMENDED"}
          </p>
          <p className={`mt-2 ${feedback.recommendation ? "text-green-700" : "text-red-700"}`}>
            {feedback.recommendationMsg}
          </p>
        </div>
      </Card>
    </div>
  )
}