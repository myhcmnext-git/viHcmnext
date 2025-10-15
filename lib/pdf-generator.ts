import jsPDF from "jspdf"

export interface InterviewReportData {
  candidate: {
    name: string
    email: string
    interview_id: string
    date: string
  }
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
  facialAnalysis?: {
    dominant_emotion: string
    emotion_distribution: Record<string, number>
    confidence_score: number
    analysis_duration: number
    insights: string[]
    recommendations: string[]
  }
  videoUrl?: string
  interviewDuration?: number
}

export class InterviewPDFGenerator {
  private doc: jsPDF
  private pageHeight: number
  private pageWidth: number
  private margin: number
  private currentY: number

  constructor() {
    this.doc = new jsPDF()
    this.pageHeight = this.doc.internal.pageSize.height
    this.pageWidth = this.doc.internal.pageSize.width
    this.margin = 20
    this.currentY = this.margin
  }

  private addNewPageIfNeeded(requiredHeight: number) {
    if (this.currentY + requiredHeight > this.pageHeight - this.margin) {
      this.doc.addPage()
      this.currentY = this.margin
    }
  }

  private addTitle(title: string, fontSize = 16) {
    this.doc.setFontSize(fontSize)
    this.doc.setFont("helvetica", "bold")
    this.doc.text(title, this.margin, this.currentY)
    this.currentY += fontSize * 0.6
  }

  private addText(text: string, fontSize = 12, style: "normal" | "bold" = "normal") {
    this.doc.setFontSize(fontSize)
    this.doc.setFont("helvetica", style)

    // Handle text wrapping
    const lines = this.doc.splitTextToSize(text, this.pageWidth - 2 * this.margin)
    this.addNewPageIfNeeded(lines.length * fontSize * 0.4)

    this.doc.text(lines, this.margin, this.currentY)
    this.currentY += lines.length * fontSize * 0.4 + 5
  }

  private addSection(title: string, content: () => void) {
    this.addNewPageIfNeeded(30)
    this.addTitle(title, 14)
    this.currentY += 5
    content()
    this.currentY += 10
  }

  private addProgressBar(label: string, value: number, maxValue = 10) {
    this.addNewPageIfNeeded(20)

    // Validate and sanitize input values
    const safeValue = typeof value === 'number' && !isNaN(value) ? Math.max(0, Math.min(value, maxValue)) : 0
    const safeMaxValue = typeof maxValue === 'number' && !isNaN(maxValue) && maxValue > 0 ? maxValue : 10

    console.log(`PDF Progress Bar - ${label}: value=${value}, safeValue=${safeValue}, maxValue=${safeMaxValue}`)

    // Label and score
    this.doc.setFontSize(10)
    this.doc.setFont("helvetica", "normal")
    this.doc.text(`${label}: ${safeValue}/${safeMaxValue}`, this.margin, this.currentY)

    // Progress bar background
    const barWidth = 100
    const barHeight = 6
    const barX = this.pageWidth - this.margin - barWidth
    const barY = this.currentY - 4

    // Validate coordinates and dimensions
    if (isNaN(barX) || isNaN(barY) || isNaN(barWidth) || isNaN(barHeight)) {
      console.warn(`Invalid progress bar dimensions: barX=${barX}, barY=${barY}, barWidth=${barWidth}, barHeight=${barHeight}`)
      this.currentY += 15
      return
    }

    this.doc.setFillColor(240, 240, 240)
    this.doc.rect(barX, barY, barWidth, barHeight, "F")

    // Progress bar fill
    const fillWidth = (safeValue / safeMaxValue) * barWidth
    
    // Validate fill width
    if (isNaN(fillWidth) || fillWidth < 0) {
      console.warn(`Invalid fill width: ${fillWidth}`)
      this.currentY += 15
      return
    }

    const color = safeValue >= 7 ? [34, 197, 94] : safeValue >= 5 ? [251, 191, 36] : [239, 68, 68]
    this.doc.setFillColor(color[0], color[1], color[2])
    this.doc.rect(barX, barY, fillWidth, barHeight, "F")

    this.currentY += 15
  }

  private addEmotionChart(emotionDistribution: Record<string, number>) {
    this.addNewPageIfNeeded(80)

    // Validate emotion distribution data
    if (!emotionDistribution || typeof emotionDistribution !== 'object') {
      console.warn("Invalid emotion distribution data:", emotionDistribution)
      this.addText("Emotion analysis data not available")
      return
    }

    const chartX = this.margin
    const chartY = this.currentY
    const chartWidth = this.pageWidth - 2 * this.margin
    const maxBarHeight = 40

    const emotions = Object.entries(emotionDistribution)
      .filter(([, value]) => typeof value === 'number' && !isNaN(value))
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)

    if (emotions.length === 0) {
      console.warn("No valid emotion data found - this is normal if facial analysis was not performed")
      this.addText("No emotion analysis data available")
      return
    }

    const barWidth = chartWidth / emotions.length - 10

    emotions.forEach(([emotion, percentage], index) => {
      const safePercentage = Math.max(0, Math.min(percentage, 100))
      const barX = chartX + index * (barWidth + 10)
      const barHeight = (safePercentage / 100) * maxBarHeight
      const barY = chartY + maxBarHeight - barHeight

      // Validate coordinates
      if (isNaN(barX) || isNaN(barY) || isNaN(barWidth) || isNaN(barHeight)) {
        console.warn(`Invalid emotion chart coordinates: barX=${barX}, barY=${barY}, barWidth=${barWidth}, barHeight=${barHeight}`)
        return
      }

      // Bar
      this.doc.setFillColor(59, 130, 246)
      this.doc.rect(barX, barY, barWidth, barHeight, "F")

      // Emotion label
      this.doc.setFontSize(8)
      this.doc.setFont("helvetica", "normal")
      const text = emotion.charAt(0).toUpperCase() + emotion.slice(1)
      const textWidth = this.doc.getTextWidth(text)
      this.doc.text(text, barX + (barWidth - textWidth) / 2, chartY + maxBarHeight + 10)

      // Percentage
      const percentText = `${Math.round(percentage)}%`
      const percentWidth = this.doc.getTextWidth(percentText)
      this.doc.text(percentText, barX + (barWidth - percentWidth) / 2, barY - 2)
    })

    this.currentY += maxBarHeight + 20
  }

  public generateReport(data: InterviewReportData): jsPDF {
    console.log("=== PDF GENERATION DEBUG ===")
    console.log("Input data:", data)
    console.log("Feedback data:", data.feedback)
    console.log("Rating data:", data.feedback?.rating)
    
    // Validate input data
    if (!data || !data.feedback || !data.feedback.rating) {
      console.warn("Invalid data structure for PDF generation:", data)
      throw new Error("Invalid data structure: missing feedback or rating data")
    }
    
    // Ensure summery is an array or provide fallback
    if (!data.feedback.summery) {
      console.warn("No summery data found, providing fallback")
      data.feedback.summery = ["Performance summary not available"]
    } else if (!Array.isArray(data.feedback.summery)) {
      console.warn("Summery is not an array, converting to array")
      data.feedback.summery = [String(data.feedback.summery)]
    }
    
    // Header
    this.doc.setFillColor(59, 130, 246)
    this.doc.rect(0, 0, this.pageWidth, 40, "F")

    this.doc.setTextColor(255, 255, 255)
    this.doc.setFontSize(20)
    this.doc.setFont("helvetica", "bold")
    this.doc.text("AI Interview Report", this.margin, 25)

    this.doc.setTextColor(0, 0, 0)
    this.currentY = 50

    // Candidate Information
    this.addSection("Candidate Information", () => {
      this.addText(`Name: ${data.candidate.name}`, 12, "bold")
      this.addText(`Email: ${data.candidate.email}`)
      this.addText(`Interview ID: ${data.candidate.interview_id}`)
      this.addText(`Date: ${new Date(data.candidate.date).toLocaleDateString()}`)
      if (data.interviewDuration) {
        this.addText(`Duration: ${Math.round(data.interviewDuration / 60)} minutes`)
      }
    })

    // Overall Rating
    this.addSection("Overall Performance", () => {
      this.doc.setFontSize(24)
      this.doc.setFont("helvetica", "bold")
      
      // Validate and provide fallback for total rating
      const rating = typeof data.feedback.rating.totalRating === 'number' && !isNaN(data.feedback.rating.totalRating) 
        ? Math.max(0, Math.min(data.feedback.rating.totalRating, 10)) 
        : 0
      
      console.log("PDF Overall Rating - Raw value:", data.feedback.rating.totalRating, "Safe value:", rating)
      
      const color = rating >= 7 ? [34, 197, 94] : rating >= 5 ? [251, 191, 36] : [239, 68, 68]
      this.doc.setTextColor(color[0], color[1], color[2])
      this.doc.text(`${rating}/10`, this.margin, this.currentY)
      this.doc.setTextColor(0, 0, 0)
      this.currentY += 20
    })

    // Skills Assessment
    this.addSection("Skills Assessment", () => {
      // Validate and provide fallback values for ratings
      const technicalSkills = typeof data.feedback.rating.technicalSkills === 'number' ? data.feedback.rating.technicalSkills : 0
      const communication = typeof data.feedback.rating.communication === 'number' ? data.feedback.rating.communication : 0
      const problemSolving = typeof data.feedback.rating.problemSolving === 'number' ? data.feedback.rating.problemSolving : 0
      const experience = typeof data.feedback.rating.experience === 'number' ? data.feedback.rating.experience : 0
      
      console.log("PDF Skills Assessment - Raw values:", {
        technicalSkills: data.feedback.rating.technicalSkills,
        communication: data.feedback.rating.communication,
        problemSolving: data.feedback.rating.problemSolving,
        experience: data.feedback.rating.experience
      })
      
      this.addProgressBar("Technical Skills", technicalSkills)
      this.addProgressBar("Communication", communication)
      this.addProgressBar("Problem Solving", problemSolving)
      this.addProgressBar("Experience", experience)
    })

    // Performance Summary
    this.addSection("Performance Summary", () => {
      console.log("PDF Performance Summary - Raw summery data:", data.feedback.summery)
      console.log("Summery type:", typeof data.feedback.summery)
      console.log("Is array:", Array.isArray(data.feedback.summery))
      
      // Validate and handle summery data
      if (data.feedback.summery && Array.isArray(data.feedback.summery)) {
        data.feedback.summery.forEach((summary) => {
          if (typeof summary === 'string' && summary.trim()) {
            this.addText(`• ${summary}`)
          }
        })
      } else if (typeof data.feedback.summery === 'string') {
        // Handle case where summery is a single string
        this.addText(`• ${data.feedback.summery}`)
      } else {
        // Fallback for missing or invalid summery data
        console.warn("No valid summery data found, using fallback")
        this.addText("• Performance summary not available")
      }
    })

    // Facial Analysis (if available)
    if (data.facialAnalysis) {
      this.addSection("Facial Expression Analysis", () => {
        const dominantEmotion = data.facialAnalysis?.dominant_emotion
        const formattedEmotion = dominantEmotion 
          ? dominantEmotion.charAt(0).toUpperCase() + dominantEmotion.slice(1)
          : 'N/A'
        this.addText(
          `Dominant Emotion: ${formattedEmotion}`,
          12,
          "bold",
        )
        this.addText(`Analysis Confidence: ${Math.round((data.facialAnalysis?.confidence_score || 0) * 100)}%`)
        this.addText(`Analysis Duration: ${data.facialAnalysis?.analysis_duration || 0} seconds`)

        this.currentY += 10
        this.addTitle("Emotion Distribution", 12)
        
        // Only add emotion chart if we have valid emotion distribution data
        if (data.facialAnalysis?.emotion_distribution && 
            typeof data.facialAnalysis.emotion_distribution === 'object' &&
            Object.keys(data.facialAnalysis.emotion_distribution).length > 0) {
          this.addEmotionChart(data.facialAnalysis.emotion_distribution)
        } else {
          this.addText("No emotion distribution data available")
        }

        if (data.facialAnalysis?.insights && Array.isArray(data.facialAnalysis.insights) && data.facialAnalysis.insights.length > 0) {
          this.addTitle("Insights", 12)
          data.facialAnalysis.insights.forEach((insight) => {
            if (typeof insight === 'string' && insight.trim()) {
              this.addText(`• ${insight}`)
            }
          })
        }

        if (data.facialAnalysis?.recommendations && Array.isArray(data.facialAnalysis.recommendations) && data.facialAnalysis.recommendations.length > 0) {
          this.addTitle("Recommendations", 12)
          data.facialAnalysis.recommendations.forEach((recommendation) => {
            if (typeof recommendation === 'string' && recommendation.trim()) {
              this.addText(`• ${recommendation}`)
            }
          })
        }
      })
    }

    // Recommendation
    this.addSection("Final Recommendation", () => {
      const bgColor = data.feedback.recommendation ? [220, 252, 231] : [254, 226, 226]
      const textColor = data.feedback.recommendation ? [21, 128, 61] : [153, 27, 27]

      this.doc.setFillColor(bgColor[0], bgColor[1], bgColor[2])
      this.doc.rect(this.margin - 5, this.currentY - 5, this.pageWidth - 2 * this.margin + 10, 30, "F")

      this.doc.setTextColor(textColor[0], textColor[1], textColor[2])
      this.doc.setFont("helvetica", "bold")
      this.addText(data.feedback.recommendation ? "RECOMMENDED" : "NOT RECOMMENDED", 14)
      this.doc.setTextColor(0, 0, 0)
      this.doc.setFont("helvetica", "normal")
      this.addText(data.feedback.recommendationMsg)
    })

    // Video Information
    if (data.videoUrl) {
      this.addSection("Interview Recording", () => {
        this.addText("Video recording is available for download.", 12, "bold")
        this.addText(`Video URL: ${data.videoUrl}`)
        this.addText("Note: Video access may require authentication.")
      })
    }

    // Footer
    const footerY = this.pageHeight - 20
    this.doc.setFontSize(8)
    this.doc.setTextColor(128, 128, 128)
    this.doc.text("Generated by AI Interview System", this.margin, footerY)
    this.doc.text(`Generated on: ${new Date().toLocaleString()}`, this.pageWidth - this.margin - 80, footerY)

    return this.doc
  }
}

export async function generateInterviewPDF(data: InterviewReportData): Promise<Blob> {
  const generator = new InterviewPDFGenerator()
  const doc = generator.generateReport(data)
  return doc.output("blob")
}