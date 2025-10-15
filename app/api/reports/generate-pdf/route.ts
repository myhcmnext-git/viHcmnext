import { type NextRequest, NextResponse } from "next/server"
import { generateInterviewPDF, type InterviewReportData } from "@/lib/pdf-generator"

export async function POST(request: NextRequest) {
  try {
    const reportData: InterviewReportData = await request.json()

    // Validate required data
    if (!reportData.candidate || !reportData.feedback) {
      return NextResponse.json({ error: "Missing required report data" }, { status: 400 })
    }

    // Generate PDF
    const pdfBlob = await generateInterviewPDF(reportData)

    // Convert blob to buffer for response
    const buffer = await pdfBlob.arrayBuffer()

    // Return PDF as response
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="interview-report-${reportData.candidate.name}-${reportData.candidate.interview_id}.pdf"`,
      },
    })
  } catch (error) {
    console.error("Error generating PDF report:", error)
    return NextResponse.json({ error: "Failed to generate PDF report" }, { status: 500 })
  }
}