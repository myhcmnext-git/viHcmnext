import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Validate file type
    if (!file.type.startsWith("video/")) {
      return NextResponse.json({ error: "File must be a video" }, { status: 400 })
    }

    // Validate file size (max 50MB for base64 storage)
    const maxSize = 50 * 1024 * 1024 // 50MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: "File too large (max 50MB for demo)" }, { status: 400 })
    }

    console.log("Processing video file:", file.name, "Size:", file.size, "bytes", "Type:", file.type)

    // Convert file to base64 for storage
    console.log("Converting file to array buffer...")
    const arrayBuffer = await file.arrayBuffer()
    console.log("Array buffer size:", arrayBuffer.byteLength, "bytes")
    
    console.log("Converting to base64...")
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    const dataUrl = `data:${file.type};base64,${base64}`

    console.log("Video converted to base64, data URL length:", dataUrl.length)
    console.log("Base64 length:", base64.length)

    // For demo purposes, return a mock URL
    // In production, you would store this in a proper file storage service
    const mockUrl = `data:${file.type};base64,${base64.substring(0, 100)}...` // Truncated for response

    const result = {
      url: dataUrl, // Full base64 data URL
      filename: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
      note: "Video stored as base64 data URL (demo mode)",
      base64Length: base64.length,
      dataUrlLength: dataUrl.length
    }

    console.log("Upload successful, returning result:", {
      ...result,
      url: result.url.substring(0, 100) + "..." // Truncated for logging
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("Video upload error:", error)
    return NextResponse.json({ error: "Upload failed: " + error.message }, { status: 500 })
  }
}