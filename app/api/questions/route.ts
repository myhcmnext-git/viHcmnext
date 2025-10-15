import { type NextRequest, NextResponse } from "next/server"
import { questionsServer } from "@/lib/questions"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const interviewId = searchParams.get("interview_id")

    if (!interviewId) {
      return NextResponse.json({ error: "Interview ID is required" }, { status: 400 })
    }

    const questions = await questionsServer.getQuestions(interviewId)
    return NextResponse.json({ questions })
  } catch (error) {
    console.error("Error fetching questions:", error)
    return NextResponse.json({ error: "Failed to fetch questions" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { interview_id, question_text, question_type, order_index } = body

    if (!interview_id || !question_text || !question_type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const question = await questionsServer.createQuestion({
      interview_id,
      question_text,
      question_type,
      order_index: order_index || 1,
    })

    return NextResponse.json({ question })
  } catch (error) {
    console.error("Error creating question:", error)
    return NextResponse.json({ error: "Failed to create question" }, { status: 500 })
  }
}