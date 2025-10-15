import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { video_url } = await request.json()

    if (!video_url) {
      return NextResponse.json({ error: "Video URL is required" }, { status: 400 })
    }

    console.log("Testing facial analysis generation for video:", video_url)
    
    // Simulate the same facial analysis generation logic
    const generateFacialAnalysisFromVideo = async (videoUrl: string) => {
      console.log("=== GENERATING FACIAL ANALYSIS FROM VIDEO ===")
      console.log("Input videoUrl:", videoUrl)
      console.log("videoUrl type:", typeof videoUrl)
      console.log("videoUrl truthy:", !!videoUrl)
      
      if (!videoUrl) {
        console.log("No video URL available for facial analysis")
        return null
      }

      try {
        console.log("Starting facial analysis generation...")
        
        // For now, return a mock analysis since we don't have real facial analysis API
        // In production, you would call a facial analysis service here
        const mockAnalysis = {
          dominant_emotion: "neutral",
          emotion_distribution: {
            neutral: 60,
            happy: 25,
            focused: 15
          },
          confidence_score: 0.75,
          analysis_duration: 30,
          total_frames: 900,
          note: "Facial analysis generated from video during feedback creation",
          video_url: videoUrl,
          generated_at: new Date().toISOString()
        }
        
        console.log("Generated facial analysis successfully:", mockAnalysis)
        console.log("Returning facial analysis...")
        return mockAnalysis
      } catch (error) {
        console.error("Error generating facial analysis:", error)
        console.error("Error stack:", error.stack)
        return null
      }
    }
    
    const analysis = await generateFacialAnalysisFromVideo(video_url)
    
    return NextResponse.json({
      success: true,
      message: "Facial analysis generation test completed",
      input: {
        video_url: video_url
      },
      result: {
        analysis: analysis,
        has_analysis: !!analysis
      }
    })
    
  } catch (error) {
    console.error("Test facial analysis error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to test facial analysis generation"
    }, { status: 500 })
  }
}

