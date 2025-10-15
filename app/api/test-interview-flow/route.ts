import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function POST(request: NextRequest) {
  try {
    const { interview_id, candidate_id } = await request.json()

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("Testing interview flow for:", interview_id)
    
    // Simulate the interview data that should be saved
    const testInterviewData = {
      username: candidate_id || "test-candidate",
      useremail: candidate_id ? `${candidate_id}@example.com` : "test@example.com",
      interview_id: interview_id,
      feedback: {
        feedback: {
          rating: {
            technicalSkills: 8,
            communication: 7,
            problemSolving: 6,
            experince: 8,
            totalRating: 7.25
          },
          summery: "Test candidate performed well in the interview with good technical skills and communication.",
          recommendation: true,
          recommendationMsg: "Recommended for hire based on strong performance."
        }
      },
      recommended: true,
      video_url: "https://example.com/test-interview-video.mp4",
      facial_analysis: {
        dominant_emotion: "confident",
        emotion_distribution: {
          confident: 40,
          neutral: 35,
          happy: 25
        },
        confidence_score: 0.85,
        analysis_duration: 300,
        insights: [
          "Candidate maintained excellent eye contact throughout the interview",
          "Showed confidence and enthusiasm when discussing technical topics",
          "Demonstrated good listening skills and engagement"
        ],
        recommendations: [
          "Strong candidate for technical roles",
          "Good cultural fit based on facial expressions",
          "Consider for next round of interviews"
        ]
      },
      interview_duration: 300,
      conversation_transcript: "AI: Welcome to your interview. Can you tell me about your experience?\nCandidate: I have 5 years of experience in software development.\nAI: That's great! What technologies do you work with?\nCandidate: I primarily work with React, Node.js, and Python.\nAI: Excellent! Thank you for your time."
    }
    
    console.log("Saving test interview data:", testInterviewData)
    
    // Save the test data
    const { data, error } = await supabase
      .from('interview-feedback')
      .insert([testInterviewData])
      .select()
    
    if (error) {
      console.error("Error saving test interview data:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to save test interview data"
      }, { status: 500 })
    }
    
    console.log("Test interview data saved successfully:", data)
    
    return NextResponse.json({
      success: true,
      message: "Test interview data saved successfully",
      data: data,
      testData: {
        video_url: testInterviewData.video_url,
        facial_analysis: testInterviewData.facial_analysis,
        interview_duration: testInterviewData.interview_duration
      }
    })
    
  } catch (error) {
    console.error("Test interview flow error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to test interview flow"
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const interview_id = searchParams.get('interview_id')

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("Getting test interview data for:", interview_id)
    
    const { data, error } = await supabase
      .from('interview-feedback')
      .select('*')
      .eq('interview_id', interview_id)
      .order('created_at', { ascending: false })
      .limit(1)
    
    if (error) {
      console.error("Error getting test interview data:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to get test interview data"
      }, { status: 500 })
    }
    
    if (!data || data.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No test interview data found",
        data: null
      })
    }
    
    const interviewData = data[0]
    
    return NextResponse.json({
      success: true,
      message: "Test interview data retrieved successfully",
      data: {
        interview_id: interviewData.interview_id,
        username: interviewData.username,
        useremail: interviewData.useremail,
        video_url: interviewData.video_url,
        facial_analysis: interviewData.facial_analysis,
        interview_duration: interviewData.interview_duration,
        conversation_transcript: interviewData.conversation_transcript,
        feedback: interviewData.feedback,
        recommended: interviewData.recommended,
        created_at: interviewData.created_at
      },
      hasVideoUrl: !!interviewData.video_url,
      hasFacialAnalysis: !!interviewData.facial_analysis,
      hasInterviewDuration: !!interviewData.interview_duration
    })
    
  } catch (error) {
    console.error("Get test interview data error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to get test interview data"
    }, { status: 500 })
  }
}

