import { type NextRequest, NextResponse } from "next/server"
import { createClient } from '@supabase/supabase-js'

// Use service role key if available, otherwise use anon key
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  supabaseKey
)

export async function POST(request: NextRequest) {
  try {
    console.log("=== VIDEO CLEANUP API CALLED ===")
    
    const { interview_id } = await request.json()

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    console.log("Cleaning up duplicate videos for interview:", interview_id)

    // List all files in the interview-videos directory
    const { data: allFiles, error: listError } = await supabase.storage
      .from('interview-files')
      .list('interview-videos', {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (listError) {
      console.error("Error listing files:", listError)
      return NextResponse.json({ error: "Failed to list files" }, { status: 500 })
    }

    // Find files that match the old timestamp-based naming pattern
    const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-/
    const duplicateFiles = allFiles?.filter(file => 
      file.name.includes(interview_id) && timestampPattern.test(file.name)
    ) || []

    console.log("Found duplicate files:", duplicateFiles.length)

    if (duplicateFiles.length === 0) {
      return NextResponse.json({ 
        message: "No duplicate files found",
        cleaned: 0
      })
    }

    // Delete duplicate files
    const filesToDelete = duplicateFiles.map(file => `interview-videos/${file.name}`)
    const { data: deleteData, error: deleteError } = await supabase.storage
      .from('interview-files')
      .remove(filesToDelete)

    if (deleteError) {
      console.error("Error deleting files:", deleteError)
      return NextResponse.json({ error: "Failed to delete files" }, { status: 500 })
    }

    console.log("Successfully deleted duplicate files:", deleteData)

    return NextResponse.json({
      message: "Duplicate files cleaned up successfully",
      cleaned: duplicateFiles.length,
      deletedFiles: filesToDelete
    })

  } catch (error) {
    console.error("Video cleanup error:", error)
    return NextResponse.json({ error: "Cleanup failed: " + (error as Error).message }, { status: 500 })
  }
}

// GET endpoint to check for duplicates without deleting
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const interview_id = searchParams.get('interview_id')

    if (!interview_id) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    console.log("Checking for duplicate videos for interview:", interview_id)

    // List all files in the interview-videos directory
    const { data: allFiles, error: listError } = await supabase.storage
      .from('interview-files')
      .list('interview-videos', {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (listError) {
      console.error("Error listing files:", listError)
      return NextResponse.json({ error: "Failed to list files" }, { status: 500 })
    }

    // Find files that match the old timestamp-based naming pattern
    const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-/
    const duplicateFiles = allFiles?.filter(file => 
      file.name.includes(interview_id) && timestampPattern.test(file.name)
    ) || []

    return NextResponse.json({
      interview_id,
      totalFiles: allFiles?.length || 0,
      duplicateFiles: duplicateFiles.length,
      duplicates: duplicateFiles.map(file => ({
        name: file.name,
        size: file.metadata?.size,
        created_at: file.created_at
      }))
    })

  } catch (error) {
    console.error("Video check error:", error)
    return NextResponse.json({ error: "Check failed: " + (error as Error).message }, { status: 500 })
  }
}

