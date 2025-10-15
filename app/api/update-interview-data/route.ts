import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function POST(request: NextRequest) {
  try {
    const { interview_id, video_url, facial_analysis, interview_duration } = await request.json()

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("Updating interview data for:", interview_id)
    console.log("Video URL:", video_url)
    console.log("Facial Analysis:", facial_analysis)
    console.log("Interview Duration:", interview_duration)
    
    // Update the interview-feedback record
    const updateData: any = {}
    
    if (video_url) updateData.video_url = video_url
    if (facial_analysis) updateData.facial_analysis = facial_analysis
    if (interview_duration) updateData.interview_duration = interview_duration
    
    const { data, error } = await supabase
      .from('interview-feedback')
      .update(updateData)
      .eq('interview_id', interview_id)
      .select()
    
    if (error) {
      console.error("Error updating interview data:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to update interview data"
      }, { status: 500 })
    }
    
    console.log("Interview data updated successfully:", data)
    
    return NextResponse.json({
      success: true,
      message: "Interview data updated successfully",
      data: data
    })
    
  } catch (error) {
    console.error("Update interview data error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to update interview data"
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
    
    console.log("Getting interview data for:", interview_id)
    
    const { data, error } = await supabase
      .from('interview-feedback')
      .select('*')
      .eq('interview_id', interview_id)
    
    if (error) {
      console.error("Error getting interview data:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to get interview data"
      }, { status: 500 })
    }
    
    if (!data || data.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No interview data found",
        data: null
      })
    }
    
    const interviewData = data[0]
    
    return NextResponse.json({
      success: true,
      message: "Interview data retrieved successfully",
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
      }
    })
    
  } catch (error) {
    console.error("Get interview data error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to get interview data"
    }, { status: 500 })
  }
}

