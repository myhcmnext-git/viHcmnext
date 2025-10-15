import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log("=== FIXING DATABASE SCHEMA ===")
    
    // First, let's try to insert a test record to see what columns exist
    const testData = {
      username: 'test-user-schema-check',
      useremail: 'test@example.com',
      interview_id: 'test-schema-check',
      feedback: { test: 'data' },
      recommended: false,
      video_url: 'https://example.com/test-video.mp4',
      facial_analysis: { test: 'facial analysis' },
      interview_duration: 300,
      conversation_transcript: 'Test transcript'
    }
    
    console.log("Attempting to insert test data with all columns...")
    
    const { data, error } = await supabase
      .from('interview-feedback')
      .insert([testData])
      .select()
    
    if (error) {
      console.log("Error inserting with all columns:", error.message)
      
      // Try with basic columns only
      const basicData = {
        username: 'test-user-schema-check',
        useremail: 'test@example.com',
        interview_id: 'test-schema-check',
        feedback: { test: 'data' },
        recommended: false
      }
      
      console.log("Trying with basic columns only...")
      const { data: basicResult, error: basicError } = await supabase
        .from('interview-feedback')
        .insert([basicData])
        .select()
      
      if (basicError) {
        console.error("Error with basic columns too:", basicError)
        return NextResponse.json({
          success: false,
          error: basicError.message,
          message: "Database insert failed even with basic columns"
        }, { status: 500 })
      }
      
      console.log("Basic insert successful:", basicResult)
      
      // Now try to add the missing columns
      console.log("Attempting to add missing columns...")
      
      try {
        // Try to add columns one by one
        const addColumnsSQL = `
          ALTER TABLE public."interview-feedback" 
          ADD COLUMN IF NOT EXISTS video_url TEXT,
          ADD COLUMN IF NOT EXISTS facial_analysis JSONB,
          ADD COLUMN IF NOT EXISTS interview_duration INTEGER DEFAULT 0,
          ADD COLUMN IF NOT EXISTS conversation_transcript TEXT;
        `
        
        console.log("Running SQL:", addColumnsSQL)
        
        // Since we can't use rpc directly, let's try a different approach
        // Let's test if the columns exist by trying to update them
        
        const updateTest = {
          video_url: 'https://example.com/test-update.mp4',
          facial_analysis: { test: 'update test' },
          interview_duration: 600,
          conversation_transcript: 'Updated transcript'
        }
        
        const { data: updateResult, error: updateError } = await supabase
          .from('interview-feedback')
          .update(updateTest)
          .eq('interview_id', 'test-schema-check')
          .select()
        
        if (updateError) {
          console.log("Update failed - columns don't exist:", updateError.message)
          
          return NextResponse.json({
            success: false,
            error: updateError.message,
            message: "Required columns (video_url, facial_analysis, interview_duration, conversation_transcript) don't exist in the database. Please run the migration script manually.",
            migrationSQL: addColumnsSQL,
            instructions: "Run this SQL in your Supabase SQL editor: " + addColumnsSQL
          }, { status: 400 })
        }
        
        console.log("Update successful - columns exist:", updateResult)
        
        // Clean up test data
        await supabase
          .from('interview-feedback')
          .delete()
          .eq('interview_id', 'test-schema-check')
        
        return NextResponse.json({
          success: true,
          message: "Database schema is correct - all required columns exist",
          testResult: updateResult
        })
        
      } catch (sqlError) {
        console.error("SQL execution error:", sqlError)
        return NextResponse.json({
          success: false,
          error: sqlError.message,
          message: "Failed to execute SQL commands"
        }, { status: 500 })
      }
      
    } else {
      console.log("Full insert successful - all columns exist:", data)
      
      // Clean up test data
      await supabase
        .from('interview-feedback')
        .delete()
        .eq('interview_id', 'test-schema-check')
      
      return NextResponse.json({
        success: true,
        message: "Database schema is correct - all required columns exist",
        testResult: data
      })
    }
    
  } catch (error) {
    console.error("Database fix error:", error)
    return NextResponse.json({
      success: false,
      error: (error as Error).message,
      message: "Failed to fix database schema"
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Test if we can query the interview-feedback table
    const { data, error } = await supabase
      .from('interview-feedback')
      .select('*')
      .limit(1)
    
    if (error) {
      return NextResponse.json({
        success: false,
        error: error.message,
        message: "Cannot access interview-feedback table"
      }, { status: 500 })
    }
    
    // Try to get column information by attempting to select specific columns
    const testColumns = ['video_url', 'facial_analysis', 'interview_duration', 'conversation_transcript']
    const existingColumns = []
    const missingColumns = []
    
    for (const column of testColumns) {
      try {
        const { error: columnError } = await supabase
          .from('interview-feedback')
          .select(column)
          .limit(1)
        
        if (columnError) {
          missingColumns.push(column)
        } else {
          existingColumns.push(column)
        }
      } catch (e) {
        missingColumns.push(column)
      }
    }
    
    return NextResponse.json({
      success: true,
      message: "Database connection successful",
      existingColumns,
      missingColumns,
      allColumnsPresent: missingColumns.length === 0,
      sampleData: data?.[0] || null
    })
    
  } catch (error) {
    console.error("Database check error:", error)
    return NextResponse.json({
      success: false,
      error: (error as Error).message,
      message: "Failed to check database"
    }, { status: 500 })
  }
}

