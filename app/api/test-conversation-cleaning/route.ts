import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { conversation_text } = await request.json()

    if (!conversation_text) {
      return NextResponse.json({ error: "Conversation text is required" }, { status: 400 })
    }

    console.log("Testing conversation cleaning for text:", conversation_text.substring(0, 200) + "...")
    
    // Clean conversation text by removing AI prompts and repetitive content
    const cleanConversationText = (text: string) => {
      if (!text) return "No conversation data available"
      
      console.log("=== CLEANING CONVERSATION TEXT ===")
      console.log("Original text length:", text.length)
      
      // Split by lines and clean each line
      const lines = text.split('\n')
      const cleanedLines = []
      const seenLines = new Set() // Track seen lines to remove duplicates
      
      for (const line of lines) {
        const trimmedLine = line.trim()
        
        // Skip empty lines
        if (!trimmedLine) continue
        
        // Skip AI prompts and system instructions
        if (trimmedLine.includes('You are an AI voice assistant') ||
            trimmedLine.includes('Your job is to ask candidates') ||
            trimmedLine.includes('Begin the conversation with') ||
            trimmedLine.includes('Ask one question at a time') ||
            trimmedLine.includes('Keep the questions clear') ||
            trimmedLine.includes('Provide brief, encouraging feedback') ||
            trimmedLine.includes('Keep the conversation natural') ||
            trimmedLine.includes('After 5-7 questions') ||
            trimmedLine.includes('Questions:') ||
            trimmedLine.includes('Example:') ||
            trimmedLine.includes('Need a hint?') ||
            trimmedLine.includes('Nice! That\'s a solid answer') ||
            trimmedLine.includes('Hmm, not quite!') ||
            trimmedLine.includes('Alright, next up') ||
            trimmedLine.includes('Let\'s tackle a tricky one')) {
          continue
        }
        
        // Skip very short or repetitive lines
        if (trimmedLine.length < 3) continue
        
        // Remove duplicate lines
        if (seenLines.has(trimmedLine)) continue
        seenLines.add(trimmedLine)
        
        // Clean up the line
        let cleanedLine = trimmedLine
        
        // Remove common AI assistant prefixes
        cleanedLine = cleanedLine.replace(/^AI:\s*/, '')
        cleanedLine = cleanedLine.replace(/^Candidate:\s*/, '')
        
        // Skip if line is too short after cleaning
        if (cleanedLine.length < 3) continue
        
        // Add back the speaker prefix if it's meaningful content
        if (trimmedLine.startsWith('AI:') || trimmedLine.startsWith('Candidate:')) {
          cleanedLines.push(trimmedLine)
        } else {
          // Try to determine if it's AI or candidate based on content
          if (cleanedLine.includes('?') || cleanedLine.includes('Welcome') || cleanedLine.includes('Thank you')) {
            cleanedLines.push(`AI: ${cleanedLine}`)
          } else {
            cleanedLines.push(`Candidate: ${cleanedLine}`)
          }
        }
      }
      
      const result = cleanedLines.join('\n\n')
      console.log("Cleaned text length:", result.length)
      console.log("Cleaned conversation:", result)
      return result
    }
    
    const cleanedText = cleanConversationText(conversation_text)
    
    return NextResponse.json({
      success: true,
      message: "Conversation cleaning test completed",
      input: {
        original_length: conversation_text.length,
        original_preview: conversation_text.substring(0, 200) + "..."
      },
      result: {
        cleaned_length: cleanedText.length,
        cleaned_text: cleanedText,
        reduction_percentage: Math.round(((conversation_text.length - cleanedText.length) / conversation_text.length) * 100)
      }
    })
    
  } catch (error) {
    console.error("Test conversation cleaning error:", error)
    return NextResponse.json({ 
      success: false,
      error: (error as Error).message,
      message: "Failed to test conversation cleaning"
    }, { status: 500 })
  }
}

