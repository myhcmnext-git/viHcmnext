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
    console.log("=== VIDEO UPLOAD API CALLED ===")
    console.log("Environment check:")
    console.log("NEXT_PUBLIC_SUPABASE_URL:", !!process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log("SUPABASE_SERVICE_ROLE_KEY:", !!process.env.SUPABASE_SERVICE_ROLE_KEY)
    console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY:", !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    console.log("Using key type:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "SERVICE_ROLE" : "ANON")
    
    const formData = await request.formData()
    const file = formData.get("file") as File
    const interviewId = formData.get("interview_id") as string
    const candidateId = formData.get("candidate_id") as string

    if (!file) {
      console.log("No file provided in request")
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!interviewId) {
      console.log("No interview_id provided in request")
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    console.log("File received:", {
      name: file.name,
      size: file.size,
      type: file.type,
      interviewId,
      candidateId
    })

    // Validate file type
    if (!file.type.startsWith("video/")) {
      console.log("Invalid file type:", file.type)
      return NextResponse.json({ error: "File must be a video" }, { status: 400 })
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024 // 100MB
    if (file.size > maxSize) {
      console.log("File too large:", file.size, "bytes")
      return NextResponse.json({ error: "File too large (max 100MB)" }, { status: 400 })
    }

    console.log("Processing video file for Supabase Storage:", file.name, "Size:", file.size, "bytes", "Type:", file.type)

    // Generate predictable filename based on interview_id and candidate_id
    // This ensures only one video per interview/candidate combination
    const fileExtension = file.name.split('.').pop() || 'webm'
    const filename = candidateId 
      ? `interview-videos/${interviewId}/${candidateId}.${fileExtension}`
      : `interview-videos/${interviewId}/interview.${fileExtension}`

    console.log("Generated filename:", filename)

    // Check if file already exists and delete it first
    const { data: existingFiles } = await supabase.storage
      .from('interview-files')
      .list(`interview-videos/${interviewId}`, {
        search: candidateId ? candidateId : 'interview'
      })

    if (existingFiles && existingFiles.length > 0) {
      console.log("Found existing video files, removing them:", existingFiles)
      for (const existingFile of existingFiles) {
        const existingPath = `interview-videos/${interviewId}/${existingFile.name}`
        await supabase.storage
          .from('interview-files')
          .remove([existingPath])
        console.log("Removed existing file:", existingPath)
      }
    }

    // Upload to Supabase Storage with upsert enabled
    const { data, error } = await supabase.storage
      .from('interview-files')
      .upload(filename, file, {
        cacheControl: '3600',
        upsert: true // This will replace the file if it exists
      })

    if (error) {
      console.error("Supabase upload error:", error)
      
      // Check if it's an RLS policy error
      if (error.message?.includes('row-level security policy') || error.statusCode === '403') {
        console.log("RLS policy error detected - using anon key instead of service role key")
        console.log("To fix this, add SUPABASE_SERVICE_ROLE_KEY to your .env.local file")
      }
      
      // Fallback: Convert to base64 and return data URL
      console.log("Falling back to base64 storage...")
      const arrayBuffer = await file.arrayBuffer()
      const base64 = Buffer.from(arrayBuffer).toString('base64')
      const dataUrl = `data:${file.type};base64,${base64}`
      
      const fallbackResult = {
        url: dataUrl,
        filename: filename,
        size: file.size,
        type: file.type,
        uploadedAt: new Date().toISOString(),
        storagePath: 'base64-fallback',
        note: 'Stored as base64 due to Supabase Storage RLS policy (use service role key to fix)',
        error: error.message
      }
      
      console.log("Fallback storage successful")
      return NextResponse.json(fallbackResult)
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('interview-files')
      .getPublicUrl(filename)

    const result = {
      url: urlData.publicUrl,
      filename: filename,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
      storagePath: data.path
    }

    console.log("Video uploaded successfully to Supabase Storage:", result)

    return NextResponse.json(result)
  } catch (error) {
    console.error("Video upload error:", error)
    return NextResponse.json({ error: "Upload failed: " + error.message }, { status: 500 })
  }
}
