import { type NextRequest, NextResponse } from "next/server"
import { questionsServer } from "@/lib/questions"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { question_text, question_type, order_index } = body

    if (!question_text || !question_type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const question = await questionsServer.updateQuestion(id, {
      question_text,
      question_type,
      order_index,
    })

    return NextResponse.json({ question })
  } catch (error) {
    console.error("Error updating question:", error)
    return NextResponse.json({ error: "Failed to update question" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await questionsServer.deleteQuestion(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting question:", error)
    return NextResponse.json({ error: "Failed to delete question" }, { status: 500 })
  }
}