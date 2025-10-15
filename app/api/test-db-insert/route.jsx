import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function POST() {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Test data
    const testData = {
      username: 'test-user-' + Date.now(),
      useremail: 'test@example.com',
      interview_id: 'test-interview-' + Date.now(),
      feedback: {
        feedback: {
          rating: {
            totalRating: 5,
            technicalSkills: 5,
            communication: 5,
            problemSolving: 5,
            experience: 5
          },
          summery: ['Test feedback generated'],
          recommendation: true,
          recommendationMsg: 'Test recommendation'
        }
      },
      recommended: true,
      video_url: 'https://example.com/test-video.mp4',
      facial_analysis: { test: 'facial analysis data' },
      interview_duration: 300,
      conversation_transcript: 'Test conversation transcript'
    }
    
    console.log('Attempting to insert test data:', testData)
    
    // Try to upsert (insert or update)
    const { data, error } = await supabase
      .from('interview-feedback')
      .upsert([testData], {
        onConflict: 'username,interview_id'
      })
      .select()
    
    console.log('Insert result:', { data, error })
    
    if (error) {
      return Response.json({
        success: false,
        error: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      }, { status: 400 })
    }
    
    return Response.json({
      success: true,
      data: data,
      message: 'Test data inserted successfully'
    })
    
  } catch (error) {
    console.error('Test API error:', error)
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}
