import { createBrowserClient } from "@supabase/ssr"

const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export interface EmotionData {
  emotion: string
  confidence: number
  timestamp: number
}

export interface FacialAnalysisResult {
  dominant_emotion: string
  emotion_distribution: Record<string, number>
  confidence_score: number
  analysis_duration: number
  total_frames: number
}

export interface FacialAnalysisSession {
  id: string
  interview_id: string
  candidate_id: string
  analysis_result: FacialAnalysisResult
  emotion_timeline: EmotionData[]
  created_at: string
}

export async function saveFacialAnalysis(data: {
  interview_id: string
  candidate_id: string
  analysis_result: FacialAnalysisResult
  emotion_timeline: EmotionData[]
}): Promise<FacialAnalysisSession | null> {
  try {
    const { data: result, error } = await supabase
      .from("facial_analysis")
      .insert([
        {
          ...data,
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error saving facial analysis:", error)
      return null
    }

    return result
  } catch (error) {
    console.error("Error saving facial analysis:", error)
    return null
  }
}

export async function getFacialAnalysis(interview_id: string): Promise<FacialAnalysisSession | null> {
  try {
    const { data, error } = await supabase.from("facial_analysis").select("*").eq("interview_id", interview_id).single()

    if (error) {
      console.error("Error fetching facial analysis:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error fetching facial analysis:", error)
    return null
  }
}

export function generateEmotionInsights(analysis: FacialAnalysisResult): {
  insights: string[]
  recommendations: string[]
} {
  const { dominant_emotion, emotion_distribution, confidence_score } = analysis
  const insights: string[] = []
  const recommendations: string[] = []

  // Analyze dominant emotion
  if (dominant_emotion === "happy") {
    insights.push("Candidate showed positive engagement throughout the interview")
    recommendations.push("Maintain this positive energy in future interactions")
  } else if (dominant_emotion === "neutral") {
    insights.push("Candidate maintained professional composure")
    recommendations.push("Consider ways to show more enthusiasm for the role")
  } else if (dominant_emotion === "nervous" || dominant_emotion === "fearful") {
    insights.push("Candidate showed signs of nervousness, which is normal")
    recommendations.push("Practice interview techniques to build confidence")
  }

  // Analyze emotion variety
  const emotionCount = Object.keys(emotion_distribution).length
  if (emotionCount > 4) {
    insights.push("Candidate displayed a good range of emotional responses")
  } else if (emotionCount <= 2) {
    insights.push("Limited emotional expression detected")
    recommendations.push("Consider being more expressive during interviews")
  }

  // Analyze confidence score
  if (confidence_score > 0.8) {
    insights.push("High confidence in emotion detection accuracy")
  } else if (confidence_score < 0.6) {
    insights.push("Lower confidence in emotion detection - may need better lighting or camera position")
    recommendations.push("Ensure good lighting and clear camera view for future interviews")
  }

  return { insights, recommendations }
}