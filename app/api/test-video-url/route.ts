import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const interview_id = searchParams.get('interview_id')
    const username = searchParams.get('username')

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("Testing video URL retrieval for interview:", interview_id)
    
    // Query the interview-feedback table
    let query = supabase
      .from('interview-feedback')
      .select('*')
      .eq('interview_id', interview_id)
    
    if (username) {
      query = query.eq('username', username)
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error("Error querying interview-feedback:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to query interview feedback"
      }, { status: 500 })
    }
    
    if (!data || data.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No feedback found for this interview",
        data: null,
        videoUrl: null
      })
    }
    
    const feedback = data[0]
    const videoUrl = feedback.video_url
    
    console.log("Retrieved feedback data:", {
      interview_id: feedback.interview_id,
      username: feedback.username,
      hasVideoUrl: !!videoUrl,
      videoUrl: videoUrl,
      hasFacialAnalysis: !!feedback.facial_analysis,
      interviewDuration: feedback.interview_duration,
      hasConversationTranscript: !!feedback.conversation_transcript
    })
    
    return NextResponse.json({
      success: true,
      message: "Feedback data retrieved successfully",
      data: {
        interview_id: feedback.interview_id,
        username: feedback.username,
        useremail: feedback.useremail,
        hasVideoUrl: !!videoUrl,
        videoUrl: videoUrl,
        hasFacialAnalysis: !!feedback.facial_analysis,
        facialAnalysis: feedback.facial_analysis,
        interviewDuration: feedback.interview_duration,
        hasConversationTranscript: !!feedback.conversation_transcript,
        conversationTranscript: feedback.conversation_transcript,
        feedback: feedback.feedback,
        recommended: feedback.recommended,
        createdAt: feedback.created_at
      }
    })
    
  } catch (error) {
    console.error("Test video URL error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to test video URL retrieval"
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { interview_id, username, video_url } = await request.json()

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("Testing video URL update for interview:", interview_id)
    
    // Update the video URL in the database
    const { data, error } = await supabase
      .from('interview-feedback')
      .update({ video_url: video_url })
      .eq('interview_id', interview_id)
      .select()
    
    if (error) {
      console.error("Error updating video URL:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to update video URL"
      }, { status: 500 })
    }
    
    console.log("Video URL updated successfully:", data)
    
    return NextResponse.json({
      success: true,
      message: "Video URL updated successfully",
      data: data
    })
    
  } catch (error) {
    console.error("Test video URL update error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to update video URL"
    }, { status: 500 })
  }
}

