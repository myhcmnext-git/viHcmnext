import { createBrowserClient } from "@supabase/ssr"

const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export interface VideoSession {
  id: string
  interview_id: string
  candidate_id: string
  video_url: string
  duration: number
  file_size: number
  recorded_at: string
  uploaded_at: string
}

export async function saveVideoSession(sessionData: {
  interview_id: string
  candidate_id: string
  video_url: string
  duration: number
  file_size: number
}): Promise<VideoSession | null> {
  try {
    const { data, error } = await supabase
      .from("video_sessions")
      .insert([
        {
          ...sessionData,
          recorded_at: new Date().toISOString(),
          uploaded_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error saving video session:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error saving video session:", error)
    return null
  }
}

export async function getVideoSession(interview_id: string): Promise<VideoSession | null> {
  try {
    const { data, error } = await supabase.from("video_sessions").select("*").eq("interview_id", interview_id).single()

    if (error) {
      console.error("Error fetching video session:", error)
      return null
    }

    return data
  } catch (error) {
    console.error("Error fetching video session:", error)
    return null
  }
}

export async function deleteVideoSession(id: string): Promise<boolean> {
  try {
    // First get the video URL to delete from blob storage
    const { data: session } = await supabase.from("video_sessions").select("video_url").eq("id", id).single()

    if (session?.video_url) {
      // Delete from blob storage
      await fetch("/api/video/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: session.video_url }),
      })
    }

    // Delete from database
    const { error } = await supabase.from("video_sessions").delete().eq("id", id)

    if (error) {
      console.error("Error deleting video session:", error)
      return false
    }

    return true
  } catch (error) {
    console.error("Error deleting video session:", error)
    return false
  }
}