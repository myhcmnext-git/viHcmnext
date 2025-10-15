import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("Getting latest interview-feedback records...")
    
    // Get the 5 most recent records
    const { data, error } = await supabase
      .from('interview-feedback')
      .select('id, created_at, username, interview_id, video_url, facial_analysis, interview_duration, conversation_transcript')
      .order('created_at', { ascending: false })
      .limit(5)
    
    if (error) {
      console.error("Error getting latest records:", error)
      return NextResponse.json({ 
        success: false,
        error: error.message,
        message: "Failed to get latest records"
      }, { status: 500 })
    }
    
    if (!data || data.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No records found",
        data: []
      })
    }
    
    // Format the data for easier reading
    const formattedData = data.map(record => ({
      id: record.id,
      created_at: record.created_at,
      username: record.username,
      interview_id: record.interview_id,
      video_url: record.video_url,
      facial_analysis: record.facial_analysis,
      interview_duration: record.interview_duration,
      has_video_url: !!record.video_url,
      has_facial_analysis: !!record.facial_analysis,
      has_interview_duration: !!record.interview_duration,
      conversation_length: record.conversation_transcript ? record.conversation_transcript.length : 0
    }))
    
    return NextResponse.json({
      success: true,
      message: "Latest records retrieved successfully",
      count: data.length,
      data: formattedData,
      summary: {
        total_records: data.length,
        records_with_video_url: data.filter(r => r.video_url).length,
        records_with_facial_analysis: data.filter(r => r.facial_analysis).length,
        records_with_interview_duration: data.filter(r => r.interview_duration).length,
        records_with_conversation: data.filter(r => r.conversation_transcript).length
      }
    })
    
  } catch (error) {
    console.error("Get latest records error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to get latest records"
    }, { status: 500 })
  }
}

