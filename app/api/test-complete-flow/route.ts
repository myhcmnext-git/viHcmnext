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
    
    console.log("Testing complete interview flow for:", interview_id)
    
    // Simulate the complete interview data that should be saved
    const completeInterviewData = {
      username: candidate_id || "test-candidate-complete",
      useremail: candidate_id ? `${candidate_id}@example.com` : "test-complete@example.com",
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
          summery: "Complete test candidate performed well in the interview with good technical skills and communication.",
          recommendation: true,
          recommendationMsg: "Recommended for hire based on strong performance and complete data flow."
        }
      },
      recommended: true,
      video_url: "https://example.com/complete-test-video.mp4",
      facial_analysis: {
        dominant_emotion: "confident",
        emotion_distribution: {
          confident: 45,
          neutral: 30,
          happy: 25
        },
        confidence_score: 0.88,
        analysis_duration: 300,
        insights: [
          "Candidate maintained excellent eye contact throughout the interview",
          "Showed confidence and enthusiasm when discussing technical topics",
          "Demonstrated good listening skills and engagement",
          "Consistent positive facial expressions during responses"
        ],
        recommendations: [
          "Strong candidate for technical roles",
          "Good cultural fit based on facial expressions",
          "Consider for next round of interviews",
          "Excellent communication skills demonstrated"
        ]
      },
      interview_duration: 300,
      conversation_transcript: "AI: Welcome to your complete test interview. Can you tell me about your experience?\nCandidate: I have 5 years of experience in software development with expertise in React, Node.js, and Python.\nAI: That's excellent! What's your approach to problem-solving?\nCandidate: I like to break down complex problems into smaller, manageable tasks and use systematic debugging approaches.\nAI: Great approach! Thank you for your time."
    }
    
    console.log("Saving complete interview data:", completeInterviewData)
    
    // Save the complete data
    const { data, error } = await supabase
      .from('interview-feedback')
      .insert([completeInterviewData])
      .select()
    
    if (error) {
      console.error("Error saving complete interview data:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to save complete interview data"
      }, { status: 500 })
    }
    
    console.log("Complete interview data saved successfully:", data)
    
    return NextResponse.json({
      success: true,
      message: "Complete interview data saved successfully",
      data: data,
      testData: {
        video_url: completeInterviewData.video_url,
        facial_analysis: completeInterviewData.facial_analysis,
        interview_duration: completeInterviewData.interview_duration,
        conversation_length: completeInterviewData.conversation_transcript.length
      }
    })
    
  } catch (error) {
    console.error("Test complete flow error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to test complete flow"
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
    
    console.log("Getting complete interview data for:", interview_id)
    
    const { data, error } = await supabase
      .from('interview-feedback')
      .select('*')
      .eq('interview_id', interview_id)
      .order('created_at', { ascending: false })
      .limit(1)
    
    if (error) {
      console.error("Error getting complete interview data:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to get complete interview data"
      }, { status: 500 })
    }
    
    if (!data || data.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No complete interview data found",
        data: null
      })
    }
    
    const interviewData = data[0]
    
    return NextResponse.json({
      success: true,
      message: "Complete interview data retrieved successfully",
      data: {
        id: interviewData.id,
        created_at: interviewData.created_at,
        username: interviewData.username,
        useremail: interviewData.useremail,
        interview_id: interviewData.interview_id,
        video_url: interviewData.video_url,
        facial_analysis: interviewData.facial_analysis,
        interview_duration: interviewData.interview_duration,
        conversation_transcript: interviewData.conversation_transcript,
        feedback: interviewData.feedback,
        recommended: interviewData.recommended
      },
      hasCompleteData: {
        video_url: !!interviewData.video_url,
        facial_analysis: !!interviewData.facial_analysis,
        interview_duration: !!interviewData.interview_duration,
        conversation_transcript: !!interviewData.conversation_transcript
      }
    })
    
  } catch (error) {
    console.error("Get complete interview data error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to get complete interview data"
    }, { status: 500 })
  }
}

