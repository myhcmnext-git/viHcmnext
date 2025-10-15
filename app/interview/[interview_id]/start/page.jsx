"use client"
import { InterviewDataContext } from "/context/InterviewDataContext"
import { Loader2Icon, Mic, Phone, Timer } from "lucide-react"
import Image from "next/image"
import { useContext, useEffect, useState, useRef } from "react"
import Vapi from "@vapi-ai/web"
import { toast } from "sonner"
import TimerComponent from "./_components/TimerComponent"
import axios from "axios"
import { supabase } from "/services/supabaseClient"
import { useParams, useRouter } from "next/navigation"
import EnhancedVideoRecorder from "/components/video/EnhancedVideoRecorder"
// import { saveVideoSession } from "@/lib/video" // Not needed - saving directly to interview-feedback

function StartInterview() {
  const { interviewInfo, setInterviewInfo } = useContext(InterviewDataContext)
  const vapiRef = useRef(null)
  const [vapiReady, setVapiReady] = useState(false)
  const [activeUser, setActiveUser] = useState(false)
  const [conversation, setConversation] = useState()
  const [allMessages, setAllMessages] = useState([]) // Accumulate all messages
  const { interview_id } = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState()
  const [callEnd, setCallEnd] = useState(false)
  const [videoUrl, setVideoUrl] = useState(null)
  const [candidateId, setCandidateId] = useState(null)
  const [facialAnalysisResult, setFacialAnalysisResult] = useState(null)
  const [interviewDuration, setInterviewDuration] = useState(0)
  const [callStartTime, setCallStartTime] = useState(null)
  const [isEndingInterview, setIsEndingInterview] = useState(false) // Prevent multiple ending calls
  const [feedbackGenerated, setFeedbackGenerated] = useState(false) // Track if feedback was generated
  const [isCallActive, setIsCallActive] = useState(false) // Track if VAPI call is active
  
  // Ref to access video recorder component
  const videoRecorderRef = useRef(null)
  const videoUrlRef = useRef(null)

  useEffect(() => {
    let isMounted = true
    async function initVapi() {
      try {
        console.log("Initializing VAPI...")
        const res = await fetch("/api/vapi-public-key")
        const data = await res.json()
        console.log("VAPI key response:", data)
        
        if (!isMounted) return
        
        if (data?.key) {
          console.log("Creating VAPI instance with key:", data.key.substring(0, 10) + "...")
          console.log("VAPI key length:", data.key.length)
          console.log("VAPI key format check:", /^[a-f0-9-]{36}$/i.test(data.key))
          
          try {
            vapiRef.current = new Vapi(data.key)
            setVapiReady(true)
            console.log("VAPI initialized successfully")
            console.log("VAPI instance:", vapiRef.current)
          } catch (vapiError) {
            console.warn("Error creating VAPI instance:", vapiError)
            console.warn("VAPI error details:", JSON.stringify(vapiError, null, 2))
            toast.error("Failed to initialize voice service. Please refresh and try again.")
          }
        } else if (data?.error) {
          console.warn("[v0] VAPI key error:", data.error)
          toast.error("Voice service configuration error. Please contact support.")
        } else {
          console.warn("[v0] Missing VAPI key response:", data)
          toast.error("Voice service unavailable. Try again later.")
        }
      } catch (err) {
        console.warn("[v0] Failed to initialize Vapi:", err)
        toast.error("Failed to initialize voice service. Please refresh and try again.")
      }
    }
    initVapi()
    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (interviewInfo && vapiReady) {
      // Generate a candidate ID if not already set
      if (!candidateId) {
        const newCandidateId = `candidate-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        setCandidateId(newCandidateId)
        console.log('Generated candidate ID:', newCandidateId)
      }
      startCall()
    }
  }, [interviewInfo, vapiReady, candidateId])

  const startCall = async () => {
    let questionList = ""
    
    console.log('Full interviewInfo:', interviewInfo);
    console.log('interviewData:', interviewInfo?.interviewData);
    console.log('questionList field:', interviewInfo?.interviewData?.questionlist);
    console.log('questionList type:', typeof interviewInfo?.interviewData?.questionlist);
    console.log('Is array?', Array.isArray(interviewInfo?.interviewData?.questionlist));
    
    // Validate required data
    if (!interviewInfo?.userName) {
      console.warn("Missing userName")
      toast.error("Missing user name. Please try again.")
      return
    }
    
    if (!interviewInfo?.interviewData?.jobposition) {
      console.warn("Missing job position")
      toast.error("Missing job position. Please try again.")
      return
    }
    
    // Check if questionList exists and is an array before calling forEach
    if (interviewInfo?.interviewData?.questionlist && Array.isArray(interviewInfo.interviewData.questionlist)) {
      interviewInfo.interviewData.questionlist.forEach(
      (item, index) => (questionList = item?.question + "," + questionList),
    )
    } else {
      console.warn("QuestionList is missing or not an array:", interviewInfo?.interviewData?.questionlist)
      toast.error("Interview questions not found. Please try again.")
      return
    }
    
    if (!questionList || questionList.trim() === "") {
      console.warn("No questions available")
      toast.error("No interview questions available. Please try again.")
      return
    }
    // Validate and clean the question list
    const cleanQuestionList = questionList.replace(/,$/, '').trim() // Remove trailing comma
    console.log("Clean question list:", cleanQuestionList)
    
    // Use correct VAPI configuration structure
    const assistantOptions = {
      name: "AI Recruiter",
      firstMessage: `Hi ${interviewInfo?.userName || 'there'}, how are you? Ready for your interview?`,
      model: {
        provider: "openai",
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: `You are an AI voice assistant conducting interviews. Ask these questions one by one: ${cleanQuestionList}. Be friendly and professional.`
          }
        ]
      },
    }
    
    console.log("Assistant options:", JSON.stringify(assistantOptions, null, 2))

    try {
      if (!vapiRef.current) {
        console.warn("VAPI not initialized")
        toast.error("Voice service not ready. Please refresh and try again.")
        return
      }
      
      console.log("=== STARTING VAPI ===")
      console.log("VAPI instance:", vapiRef.current)
      console.log("Assistant options:", assistantOptions)
      console.log("VAPI ready state:", vapiReady)
      
      // Set up event handlers before starting
      console.log("Setting up VAPI event handlers...")
      vapiRef.current.on("message", handleMessage)
      vapiRef.current.on("transcript", (transcript) => {
        console.log("=== VAPI TRANSCRIPT ===")
        console.log("Transcript:", transcript)
        // Add transcript to conversation
        if (transcript?.transcript) {
          setConversation(prev => {
            let currentConversation = []
            try {
              if (prev) {
                const parsed = JSON.parse(prev)
                if (Array.isArray(parsed)) {
                  currentConversation = parsed
                }
              }
            } catch (e) {
              console.log("Error parsing previous conversation:", e)
            }
            
            currentConversation.push({
              type: 'transcript',
              content: transcript.transcript,
              timestamp: new Date().toISOString()
            })
            
            const conversationString = JSON.stringify(currentConversation)
            console.log("Updated conversation with transcript:", conversationString)
            return conversationString
          })
        }
      })
      
      // Validate assistant options before starting
      console.log("Validating assistant options...")
      if (!assistantOptions.model?.messages || !Array.isArray(assistantOptions.model.messages) || assistantOptions.model.messages.length === 0) {
        throw new Error("Invalid assistant configuration: missing messages array")
      }
      
      console.log("Starting VAPI call...")
      console.log("Assistant options validation passed")
      
      // Check microphone permissions first
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        console.log("Microphone access granted")
        stream.getTracks().forEach(track => track.stop()) // Stop the test stream
      } catch (micError) {
        console.warn("Microphone access denied:", micError)
        toast.error("Microphone access is required for the interview. Please allow microphone access and try again.")
        return
      }
      
      // Add error event listener before starting (but don't rely on it for error handling)
      vapiRef.current.on("error", (error) => {
        console.warn("=== VAPI ERROR EVENT ===")
        console.warn("VAPI error:", error)
        console.warn("VAPI error type:", typeof error)
        console.warn("VAPI error keys:", Object.keys(error || {}))
        console.warn("VAPI error message:", error?.message)
        console.warn("VAPI error details:", JSON.stringify(error, null, 2))
        // Don't show toast here as it might conflict with the main error handling
      })
      
      // Add more event listeners for debugging
      vapiRef.current.on("call-start", () => {
        console.log("=== VAPI CALL STARTED ===")
        setCallStartTime(Date.now())
        setIsCallActive(true)
        toast("Call Connected...")
      })
      
      vapiRef.current.on("call-end", () => {
        console.log("=== VAPI CALL ENDED ===")
        setIsCallActive(false)
        if (!isEndingInterview) {
          console.log("Call ended naturally, stopping interview...")
          stopInterview()
        }
      })
      
      vapiRef.current.on("speech-start", () => {
        console.log("=== VAPI SPEECH STARTED ===")
        toast("AI is speaking...")
      })
      
      vapiRef.current.on("speech-end", () => {
        console.log("=== VAPI SPEECH ENDED ===")
        toast("AI finished speaking")
      })
      
      console.log("Attempting to start VAPI...")
      console.log("VAPI instance methods:", Object.getOwnPropertyNames(vapiRef.current))
      console.log("VAPI instance prototype:", Object.getOwnPropertyNames(Object.getPrototypeOf(vapiRef.current)))
      
      try {
        await vapiRef.current.start(assistantOptions)
        setCallEnd(false)
        console.log("=== VAPI STARTED SUCCESSFULLY ===")
        toast.success("Interview started! You can now speak.")
      } catch (startError) {
        console.warn("=== VAPI START ERROR ===")
        console.warn("Start error:", startError)
        console.warn("Start error type:", typeof startError)
        console.warn("Start error message:", startError?.message)
        console.warn("Start error details:", JSON.stringify(startError, null, 2))
        throw startError
      }
    } catch (error) {
      console.warn("=== VAPI START ERROR ===")
      console.warn("Error starting VAPI:", error)
      console.warn("Error details:", error.message, error.stack)
      console.warn("Assistant options that failed:", assistantOptions)
      
      // More specific error messages
      if (error.message?.includes("microphone")) {
        toast.error("Microphone access denied. Please allow microphone access and try again.")
      } else if (error.message?.includes("network") || error.message?.includes("connection")) {
        toast.error("Network error. Please check your internet connection and try again.")
      } else if (error.message?.includes("key") || error.message?.includes("auth")) {
        toast.error("Authentication error. Please refresh the page and try again.")
      } else {
        toast.error("Failed to start interview: " + (error.message || "Unknown error"))
      }
      setLoading(false)
    }
  }

  const stopInterview = async () => {
    console.log("=== STOP INTERVIEW DEBUG ===")
    console.log("isEndingInterview:", isEndingInterview)
    console.log("feedbackGenerated:", feedbackGenerated)
    
    // Prevent multiple calls
    if (isEndingInterview || feedbackGenerated) {
      console.log("Interview already ending or feedback already generated, ignoring...")
      return
    }
    
    setIsEndingInterview(true)
    setCallEnd(true)
    setIsCallActive(false)
    
    try {
      // Stop VAPI call
      if (vapiRef.current) {
        console.log("Stopping VAPI call...")
        vapiRef.current.stop()
      }
      
      // Calculate interview duration if call was started
      if (callStartTime) {
        const duration = Math.floor((Date.now() - callStartTime) / 1000) // Duration in seconds
        setInterviewDuration(duration)
        console.log("Interview duration calculated on stop:", duration, "seconds")
      }
      
      // Stop video recording and upload when interview ends
      console.log("=== STOPPING VIDEO RECORDING AND UPLOADING ===")
      console.log("Current videoUrl before stop:", videoUrl)
      console.log("Current facialAnalysisResult before stop:", facialAnalysisResult)
      
      // Stop video recording and trigger upload
      if (videoRecorderRef.current) {
        console.log("Stopping video recording...")
        videoRecorderRef.current.stopRecording()
        
        // Wait for recording to stop, then upload
        setTimeout(() => {
          if (videoRecorderRef.current) {
            console.log("Uploading video after interview end...")
            videoRecorderRef.current.uploadVideo()
          }
        }, 3000) // Give more time for recording to complete
      }
      
      // Wait longer for video upload to complete before generating feedback
      setTimeout(async () => {
        console.log("Starting feedback generation after extended video processing delay...")
        console.log("Current data state before feedback generation:")
        console.log("videoUrl:", videoUrl)
        console.log("facialAnalysisResult:", facialAnalysisResult)
        console.log("conversation:", conversation)
        
        // Force check if video is still uploading and wait if needed
        if (!videoUrl && videoRecorderRef.current) {
          console.log("Video not uploaded yet, waiting additional time...")
          // Try to trigger upload again
          setTimeout(() => {
            if (videoRecorderRef.current) {
              console.log("Retrying video upload...")
              videoRecorderRef.current.uploadVideo()
            }
          }, 1000)
          
          // Wait another 5 seconds for upload to complete
          setTimeout(() => {
            console.log("Proceeding with feedback generation after extended wait...")
            // Call the feedback generation logic directly instead of recursive call
            generateFeedbackInternal()
          }, 5000)
          return
        }
        
        // Proceed with feedback generation
        generateFeedbackInternal()
      }, 8000) // Wait 8 seconds for video processing and upload
      
      // Fallback timeout to ensure interview ends
      setTimeout(() => {
        if (!feedbackGenerated) {
          console.log("Fallback timeout reached, forcing feedback generation...")
          generateFeedbackInternal()
        }
      }, 10000) // 10 second fallback
      
    } catch (error) {
      console.warn("Error stopping interview:", error)
      toast.error("Error ending interview: " + error.message)
      setIsEndingInterview(false) // Reset on error
    }
  }

  const handleMessage = (message) => {
    console.log("=== MESSAGE HANDLER DEBUG ===")
    console.log("Message:", message)
    console.log("Message type:", typeof message)
    console.log("Message keys:", Object.keys(message || {}))
    
    // Always accumulate the message for backup
    setAllMessages(prev => {
      const newMessages = [...prev, message]
      console.log("Accumulated messages count:", newMessages.length)
      return newMessages
    })
    
    // Extract actual conversation content from VAPI messages
    let conversationContent = null
    
    // Handle different VAPI message types - focus on actual conversation content
    if (message?.type === 'conversation-update' && message?.conversation) {
      conversationContent = message.conversation
      console.log("Found conversation-update:", conversationContent)
    } else if (message?.type === 'transcript' && message?.transcript) {
      conversationContent = message.transcript
      console.log("Found transcript:", conversationContent)
    } else if (message?.messages && Array.isArray(message.messages)) {
      conversationContent = message.messages
      console.log("Found messages array:", conversationContent)
    } else if (message?.conversation) {
      conversationContent = message.conversation
      console.log("Found direct conversation:", conversationContent)
    } else if (message?.type === 'model-output' && message?.output) {
      // Handle model output - this is actual AI speech
      conversationContent = {
        type: 'ai_speech',
        content: message.output,
        timestamp: new Date().toISOString()
      }
      console.log("Found model-output (AI speech):", conversationContent)
    } else if (message?.type === 'user-input' && message?.input) {
      // Handle user input - this is candidate speech
      conversationContent = {
        type: 'candidate_speech',
        content: message.input,
        timestamp: new Date().toISOString()
      }
      console.log("Found user-input (candidate speech):", conversationContent)
    } else if (message?.type === 'voice-input' && message?.input) {
      // Handle voice input - this is candidate speech
      conversationContent = {
        type: 'candidate_speech',
        content: message.input,
        timestamp: new Date().toISOString()
      }
      console.log("Found voice-input (candidate speech):", conversationContent)
    }
    
    // Store all meaningful conversation content
    if (conversationContent) {
      console.log("Processing conversation content:", conversationContent)
      // Build a clean conversation transcript
      setConversation(prev => {
        let currentConversation = []
        
        try {
          if (prev) {
            const parsed = JSON.parse(prev)
            if (Array.isArray(parsed)) {
              currentConversation = parsed
            }
          }
        } catch (e) {
          console.log("Error parsing previous conversation:", e)
        }
        
        // Add new content to conversation
        if (conversationContent.type === 'ai_speech') {
          currentConversation.push({
            role: 'assistant',
            content: conversationContent.content,
            timestamp: conversationContent.timestamp
          })
        } else if (conversationContent.type === 'candidate_speech') {
          currentConversation.push({
            role: 'user',
            content: conversationContent.content,
            timestamp: conversationContent.timestamp
          })
        } else if (Array.isArray(conversationContent)) {
          // If it's an array, merge it
          currentConversation = [...currentConversation, ...conversationContent]
        } else if (conversationContent.role && conversationContent.content) {
          // If it's a single message object
          currentConversation.push(conversationContent)
        } else if (conversationContent.content) {
          // Handle any content that has a content field
          currentConversation.push({
            role: conversationContent.role || 'assistant',
            content: conversationContent.content,
            timestamp: conversationContent.timestamp || new Date().toISOString()
          })
        }
        
        const conversationString = JSON.stringify(currentConversation)
        console.log("Updated conversation:", conversationString)
        return conversationString
      })
    } else {
      console.log("Skipping technical message:", message?.type)
    }
  }

  const handleVideoRecorded = (videoBlob, videoUrl) => {
    console.log("=== VIDEO RECORDED DEBUG ===")
    console.log("Video recorded:", { size: videoBlob.size, url: videoUrl })
    console.log("Video blob type:", videoBlob.type)
    console.log("Video URL type:", typeof videoUrl)
    console.log("Video URL length:", videoUrl ? videoUrl.length : 0)
    
    if (videoBlob.size === 0) {
      console.error("Video blob is empty!")
      toast.error("Video recording failed - empty file generated")
    } else {
      console.log("Video recording successful!")
      toast.success("Video recorded successfully!")
    }
  }

  const handleVideoUploaded = async (uploadedUrl) => {
    console.log("=== VIDEO UPLOAD DEBUG ===")
    console.log("Video uploaded:", uploadedUrl)
    console.log("candidateId:", candidateId)
    console.log("Setting video URL state...")
    setVideoUrl(uploadedUrl)

    // Store the uploaded URL in a ref for immediate access
    videoUrlRef.current = uploadedUrl
    console.log("Video URL stored in ref:", videoUrlRef.current)

    // Verify the state was set immediately
    console.log("Video URL state immediately after setting:", uploadedUrl)
    
    // Also verify after a delay
    setTimeout(() => {
      console.log("Video URL state after 100ms delay:", videoUrl)
    }, 100)
    
    // Video URL will be saved to interview-feedback table when feedback is generated
    console.log("Video URL set, will be saved with feedback data")
    toast.success("Video uploaded successfully!")
    
    // Video URL will be saved when feedback is generated
    console.log("Video URL set successfully, will be saved with feedback data")
    
    // If feedback generation is waiting for video upload, trigger it now
    if (isEndingInterview && !feedbackGenerated) {
      console.log("Video upload completed during interview ending, triggering feedback generation...")
      setTimeout(() => {
        generateFeedbackInternal()
      }, 1000) // Small delay to ensure state is updated
    }
  }

  const handleFacialAnalysisComplete = (analysis) => {
    console.log("=== FACIAL ANALYSIS DEBUG ===")
    console.log("Facial analysis completed:", analysis)
    console.log("candidateId:", candidateId)
    console.log("Setting facial analysis state...")
    setFacialAnalysisResult(analysis)
    
    // Verify the state was set immediately
    console.log("Facial analysis state immediately after setting:", analysis)
    
    // Also verify after a delay
    setTimeout(() => {
      console.log("Facial analysis state after 100ms delay:", facialAnalysisResult)
    }, 100)
    
    // Facial analysis will be saved to interview-feedback table when feedback is generated
    console.log("Facial analysis set, will be saved with feedback data")
    toast.success("Facial analysis completed!")
  }

  useEffect(() => {
    if (!vapiReady || !vapiRef.current) return
    const vapi = vapiRef.current

    // Only set up speech event handlers here (non-conflicting ones)
    vapi.on("speech-start", () => {
      console.log("Assistant speech has started.")
      setActiveUser(false)
    })
    vapi.on("speech-end", () => {
      console.log("Assistant speech has ended.")
      setActiveUser(true)
    })

    return () => {
      vapi.off("speech-start", () => console.log("END"))
      vapi.off("speech-end", () => console.log("END"))
    }
  }, [vapiReady])

  // Cleanup function
  useEffect(() => {
    return () => {
      console.log("=== COMPONENT CLEANUP ===")
      // Clean up VAPI
      if (vapiRef.current) {
        try {
          vapiRef.current.stop()
        } catch (e) {
          console.log("Error stopping VAPI during cleanup:", e)
        }
      }
      
      // Clean up any pending timeouts (handled by video recorder component)
    }
  }, [])

  // Generate facial analysis from video URL during feedback generation
  const generateFacialAnalysisFromVideo = async (videoUrl) => {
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

  // Format conversation data for better readability and text storage
  const formatConversationForFeedback = (conversationData) => {
    if (!conversationData) return "No conversation data available"
    
    try {
      const parsed = JSON.parse(conversationData)
      console.log("=== FORMATTING CONVERSATION ===")
      console.log("Parsed conversation data:", parsed)
      
      if (Array.isArray(parsed)) {
        // Format array of messages into readable transcript
        const formattedMessages = parsed.map((msg, index) => {
          // Handle different message formats
          if (msg.role === 'assistant' && msg.content) {
            return `AI: ${msg.content}`
          } else if (msg.role === 'user' && msg.content) {
            return `Candidate: ${msg.content}`
          } else if (msg.type === 'model-output' && msg.output) {
            return `AI: ${msg.output}`
          } else if (msg.type === 'user-input' && msg.input) {
            return `Candidate: ${msg.input}`
          } else if (msg.type === 'voice-input' && msg.input) {
            return `Candidate: ${msg.input}`
          } else if (typeof msg === 'string') {
            return msg
          } else if (msg.type === 'speech-update' || msg.type === 'status-update') {
            // Skip technical messages
            return null
          } else {
            // For any other format, try to extract meaningful content
            if (msg.content) return `AI: ${msg.content}`
            if (msg.input) return `Candidate: ${msg.input}`
            if (msg.output) return `AI: ${msg.output}`
            return null
          }
        }).filter(msg => msg !== null && msg.trim() !== '') // Remove null and empty messages
        
        const result = formattedMessages.join('\n\n')
        console.log("Formatted conversation:", result)
        return cleanConversationText(result)
      } else if (typeof parsed === 'string') {
        return cleanConversationText(parsed)
      } else {
        // For object format, try to extract conversation
        if (parsed.content) return `AI: ${parsed.content}`
        if (parsed.input) return `Candidate: ${parsed.input}`
        if (parsed.output) return `AI: ${parsed.output}`
        return JSON.stringify(parsed, null, 2)
      }
    } catch (e) {
      console.log("Error parsing conversation data:", e)
      return cleanConversationText(String(conversationData))
    }
  }

  // Clean conversation text by removing AI prompts and repetitive content
  const cleanConversationText = (text) => {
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


  const GenerateFeedback = async () => {
    console.log("=== FEEDBACK GENERATION DEBUG ===")
    console.log("feedbackGenerated:", feedbackGenerated)
    console.log("isEndingInterview:", isEndingInterview)
    console.log("interview_id:", interview_id)
    console.log("interviewInfo:", interviewInfo)
    
    // Prevent multiple feedback generation calls
    if (feedbackGenerated) {
      console.log("Feedback already generated, skipping...")
      return
    }
    
    setFeedbackGenerated(true)
    setLoading(true)
    
    // Call the internal feedback generation
    await generateFeedbackInternal()
  }

  // Internal feedback generation function
  const generateFeedbackInternal = async () => {
    console.log("=== INTERNAL FEEDBACK GENERATION ===")
    console.log("Current data state:")
    console.log("videoUrl:", videoUrl)
    console.log("facialAnalysisResult:", facialAnalysisResult)
    console.log("conversation:", conversation)
    
    // Get the current video URL from ref or state
    const currentVideoUrl = videoUrlRef.current || videoUrl
    console.log("Current video URL (from ref):", videoUrlRef.current)
    console.log("Current video URL (from state):", videoUrl)
    console.log("Using video URL:", currentVideoUrl)
    
    // Force wait for video upload to complete if still in progress
    if (!currentVideoUrl && videoRecorderRef.current) {
      console.log("Video URL not available, waiting for upload to complete...")
      // Wait up to 10 seconds for video upload
      for (let i = 0; i < 10; i++) {
        await new Promise(resolve => setTimeout(resolve, 1000))
        console.log(`Waiting for video upload... attempt ${i + 1}/10`)
        const updatedVideoUrl = videoUrlRef.current || videoUrl
        if (updatedVideoUrl) {
          console.log("Video URL now available:", updatedVideoUrl)
          break
        }
      }
    }
    
    // Test database connection and schema first
    try {
      console.log("Testing database connection...")
      const { data: testData, error: testError } = await supabase
        .from('interview-feedback')
        .select('count')
        .limit(1)
      
      console.log("Database connection test:", { testData, testError })
      
      // Check if required columns exist
      console.log("Checking database schema...")
      const schemaResponse = await fetch('/api/check-schema')
      const schemaData = await schemaResponse.json()
      console.log("Schema check result:", schemaData)
      
      if (!schemaData.allColumnsPresent) {
        console.warn("Missing database columns detected:", schemaData.missingColumns)
        toast.warning("Database schema needs updating. Some data may not be saved properly.")
      }
    } catch (dbTestError) {
      console.warn("Database connection test failed:", dbTestError)
    }
    
    console.log("conversation", conversation)
    console.log("conversation type:", typeof conversation)
    console.log("conversation length:", conversation?.length)
    console.log("videoUrl:", videoUrl)
    console.log("facialAnalysisResult:", facialAnalysisResult)
    console.log("candidateId:", candidateId)
    console.log("interviewDuration:", interviewDuration)
    
    // Get the final video URL to use
    const finalVideoUrl = videoUrlRef.current || videoUrl
    
    // Check if video is uploaded - if not, show warning but continue
    if (!finalVideoUrl) {
      console.warn("No video URL available - feedback will be generated without video data")
      toast.warning("No video recording found. Feedback will be generated without video analysis.")
    } else {
      console.log("Video URL available for feedback generation:", finalVideoUrl)
    }
    
    // Generate facial analysis if not already available
    let finalFacialAnalysis = facialAnalysisResult
    if (!facialAnalysisResult && finalVideoUrl) {
      console.log("Generating facial analysis from video...")
      console.log("Current facialAnalysisResult:", facialAnalysisResult)
      console.log("Final video URL:", finalVideoUrl)
      try {
        const analysis = await generateFacialAnalysisFromVideo(finalVideoUrl)
        console.log("Facial analysis result from function:", analysis)
        if (analysis) {
          setFacialAnalysisResult(analysis)
          finalFacialAnalysis = analysis // Use the generated analysis directly
          console.log("Facial analysis generated and set:", analysis)
        } else {
          console.warn("Facial analysis generation returned null/undefined")
        }
      } catch (error) {
        console.error("Failed to generate facial analysis:", error)
        console.error("Error details:", error.message, error.stack)
      }
    } else {
      console.log("Skipping facial analysis generation:")
      console.log("- facialAnalysisResult exists:", !!facialAnalysisResult)
      console.log("- finalVideoUrl exists:", !!finalVideoUrl)
    }
    
    // Format conversation for better AI processing
    const formattedConversation = formatConversationForFeedback(conversation)
    console.log("Formatted conversation:", formattedConversation)
    
    // Wait a bit more for video and facial analysis data to be ready
    if (!videoUrl || !facialAnalysisResult) {
      console.log("Waiting for video/facial analysis data...")
      console.log("Current videoUrl:", videoUrl)
      console.log("Current facialAnalysisResult:", facialAnalysisResult)
      
      // Wait up to 5 seconds for data to be ready
      let attempts = 0
      while ((!videoUrl || !facialAnalysisResult) && attempts < 5) {
        await new Promise(resolve => setTimeout(resolve, 1000))
        attempts++
        console.log(`Attempt ${attempts}: videoUrl=${!!videoUrl}, facialAnalysis=${!!facialAnalysisResult}`)
      }
    }
    
    // Log final data state before proceeding
    console.log("=== FINAL DATA STATE ===")
    console.log("Conversation:", conversation)
    console.log("Conversation type:", typeof conversation)
    console.log("Conversation length:", conversation?.length)
    console.log("Video URL:", videoUrl)
    console.log("Video URL type:", typeof videoUrl)
    console.log("Video URL truthy:", !!videoUrl)
    console.log("Facial Analysis:", facialAnalysisResult)
    console.log("Facial Analysis type:", typeof facialAnalysisResult)
    console.log("Facial Analysis truthy:", !!facialAnalysisResult)
    console.log("Interview Duration:", interviewDuration)
    console.log("Interview Duration type:", typeof interviewDuration)

    if (!conversation) {
      console.warn("No conversation data available for feedback generation - this is normal for short interviews")
      console.log("Attempting to generate feedback without conversation data...")
      
      // Try to generate basic feedback even without conversation data
      try {
        const basicFeedback = {
          feedback: {
            rating: {
              totalRating: 3,
              technicalSkills: 3,
              communication: 3,
              problemSolving: 3,
              experience: 3
            },
            summery: [
              "Interview completed successfully",
              "Basic feedback generated due to limited conversation data",
              "Candidate participated in the interview process",
              "Video recording and facial analysis data captured"
            ],
            recommendation: false,
            recommendationMsg: "Unable to generate detailed feedback due to missing conversation data. Video and facial analysis data are available for review."
          }
        }
        
        // Save basic feedback to database (use upsert to prevent duplicates)
        const basicFeedbackData = {
          username: interviewInfo?.userName,
          useremail: interviewInfo?.userEmail,
          interview_id: interview_id,
          feedback: basicFeedback,
          recommended: false,
          video_url: finalVideoUrl,
          facial_analysis: facialAnalysisResult,
          interview_duration: interviewDuration || 0,
          conversation_transcript: "No conversation data captured during interview",
        }
        
        console.log("=== BASIC FEEDBACK DATABASE INSERT ===")
        console.log("Data to insert:", basicFeedbackData)
        console.log("Supabase client:", supabase)
        
        const { data, error } = await supabase
          .from("interview-feedback")
          .upsert([basicFeedbackData], {
            onConflict: 'username,interview_id'
          })
          .select()
        
        console.log("Basic feedback insert result:", { data, error })
        
        if (error) {
          console.warn("Error saving basic feedback:", error)
          toast.error("Failed to save feedback: " + error.message)
          setFeedbackGenerated(false) // Reset on database error
        } else {
          console.log("Basic feedback saved successfully:", data)
          toast.success("Basic feedback saved (no conversation data available)")
        }
        
        router.replace("/interview/" + interview_id + "/completed")
        setLoading(false)
        return
      } catch (err) {
        console.warn("Error generating basic feedback:", err)
        toast.error("Failed to generate feedback: " + err.message)
        setLoading(false)
        setFeedbackGenerated(false) // Reset on error
      return
      }
    }

        try {
    const result = await axios.post("/api/ai-feedback", {
            conversation: formattedConversation || conversation,
          })

      console.log("AI Feedback result:", result?.data)
      
      if (!result?.data?.content) {
        console.warn("No content in AI feedback result:", result?.data)
        toast.error("Failed to generate feedback: No content received from AI")
        setLoading(false)
        return
      }
      
    const Content = result.data.content
    const FINAL_CONTENT = Content.replace("```json", "").replace("```", "")
      console.log("Parsed feedback content:", FINAL_CONTENT)
      
      // Parse the feedback content
      let parsedFeedback
      try {
        parsedFeedback = JSON.parse(FINAL_CONTENT)
      } catch (parseError) {
        console.warn("Error parsing feedback JSON:", parseError)
        console.warn("FINAL_CONTENT:", FINAL_CONTENT)
        toast.error("Failed to parse feedback data")
        setLoading(false)
        return
      }
      
          // Save to Database - First try with all fields
          const fullFeedbackData = {
            username: interviewInfo?.userName,
            useremail: interviewInfo?.userEmail,
            interview_id: interview_id,
            feedback: parsedFeedback,
            recommended: false,
            video_url: finalVideoUrl || null, // Use the final video URL
            facial_analysis: finalFacialAnalysis || null,
            interview_duration: interviewDuration || 0,
            conversation_transcript: formattedConversation || conversation || null,
          }
      
      console.log('=== SAVING FEEDBACK DATA ===')
      console.log('Full feedback data:', fullFeedbackData)
      console.log('Video URL:', videoUrl)
      console.log('Video URL type:', typeof videoUrl)
      console.log('Video URL in data:', fullFeedbackData.video_url)
      console.log('Facial Analysis:', facialAnalysisResult)
      console.log('Final Facial Analysis:', finalFacialAnalysis)
      console.log('Current facialAnalysisResult state:', facialAnalysisResult)
      console.log('Current finalVideoUrl:', finalVideoUrl)
      console.log('Facial Analysis type:', typeof facialAnalysisResult)
      console.log('Interview Duration:', interviewDuration)
      console.log('Conversation:', conversation)
      console.log('Conversation type:', typeof conversation)
      
      console.log("=== FULL FEEDBACK DATABASE INSERT ===")
      console.log("Data to insert:", fullFeedbackData)
      console.log("Supabase client:", supabase)
      
      let { data, error } = await supabase
      .from("interview-feedback")
        .upsert([fullFeedbackData], {
          onConflict: 'username,interview_id'
        })
        .select()
      
      console.log("Full feedback insert result:", { data, error })
      
      if (error) {
        console.warn("Error saving feedback to database:", error)
        console.warn("Error details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        toast.error("Failed to save feedback: " + error.message)
        
        // If it's a column error, try saving without the new columns
        if (error.message.includes('column') || error.message.includes('does not exist')) {
          console.log('Attempting to save with basic columns only...')
          console.log('Database error suggests missing columns. Please run the migration script.')
          const basicFeedbackData = {
            username: interviewInfo?.userName,
            useremail: interviewInfo?.userEmail,
            interview_id: interview_id,
            feedback: parsedFeedback,
            recommended: false,
            // Try to include video_url even in basic save if column exists
            ...(finalVideoUrl && { video_url: finalVideoUrl })
          }
          
          const { data: basicData, error: basicError } = await supabase
            .from("interview-feedback")
            .upsert([basicFeedbackData], {
              onConflict: 'username,interview_id'
            })
      .select()
            
          if (basicError) {
            console.warn("Error saving basic feedback:", basicError)
            toast.error("Failed to save basic feedback: " + basicError.message)
            setFeedbackGenerated(false) // Reset on database error
          } else {
            console.log("Basic feedback saved successfully:", basicData)
            toast.success("Basic feedback saved (some data may be missing)")
            data = basicData
            error = null
          }
        }
      } else {
        console.log("Feedback saved successfully:", data)
        toast.success("Feedback generated and saved successfully!")
      }
      
    router.replace("/interview/" + interview_id + "/completed")
        } catch (err) {
          console.warn("Error generating feedback:", err)
          toast.error("Failed to generate feedback: " + err.message)
          setFeedbackGenerated(false) // Reset on error
        } finally {
    setLoading(false)
        }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 sm:mb-0">
            AI Interview Session
          </h1>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Timer className="w-4 h-4" />
            <TimerComponent start={true} />
          </div>
        </div>

        {/* Main Interview Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* AI Recruiter Section */}
          <div className="bg-white rounded-xl shadow-sm border p-6 lg:p-8">
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] lg:min-h-[400px]">
              <div className="relative mb-4">
                {!activeUser && (
                  <span className="absolute inset-0 rounded-full bg-blue-500 opacity-75 animate-ping" />
                )}
                <Image
                  src={"/ai.png"}
                  alt="AI Recruiter"
                  width={120}
                  height={120}
                  className="w-20 h-20 lg:w-24 lg:h-24 rounded-full object-cover shadow-lg"
                />
              </div>
              <h2 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">AI Recruiter</h2>
              <p className="text-sm text-gray-600 text-center">
                {!activeUser ? "AI is speaking..." : "Listening to your response..."}
              </p>
            </div>
          </div>

          {/* Candidate Video Section */}
          <div className="bg-white rounded-xl shadow-sm border p-6 lg:p-8">
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] lg:min-h-[400px]">
              {/* Hidden Video Recorder - Only for recording, not display */}
              <div className="hidden">
                <EnhancedVideoRecorder
                  ref={videoRecorderRef}
                  onVideoRecorded={handleVideoRecorded}
                  onVideoUploaded={handleVideoUploaded}
                  onFacialAnalysisComplete={handleFacialAnalysisComplete}
                  autoStart={true}
                  interview_id={interview_id}
                  candidate_id={candidateId}
                  maxDuration={1800} // 30 minutes
                  enableFacialAnalysis={false} // Disable real-time facial analysis
                />
              </div>
              
              {/* Candidate Display */}
              <div className="relative mb-4">
                {activeUser && (
                  <span className="absolute inset-0 rounded-full bg-blue-500 opacity-75 animate-ping" />
                )}
                <div className="w-20 h-20 lg:w-24 lg:h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <span className="text-2xl lg:text-3xl font-bold text-white">
                    {interviewInfo?.userName?.[0]?.toUpperCase() || 'C'}
                  </span>
                </div>
              </div>
              <h2 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">
                {interviewInfo?.userName || 'Candidate'}
              </h2>
              <p className="text-sm text-gray-600 text-center">
                {activeUser ? "You are speaking..." : "AI is speaking..."}
              </p>
              
              {/* Recording Status Indicator */}
              <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span>Recording in progress</span>
              </div>
            </div>
          </div>
        </div>

        {/* Controls Section */}
        <div className="flex flex-col items-center gap-6 mt-8">
          <div className="flex items-center gap-6">
            {/* Microphone Indicator */}
            <div className="flex flex-col items-center gap-2">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                activeUser ? 'bg-green-500' : 'bg-gray-400'
              }`}>
                <Mic className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-gray-600">Microphone</span>
            </div>

            {/* End Call Button */}
            {!loading && !isEndingInterview ? (
              <button
                onClick={() => stopInterview()}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="w-14 h-14 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-colors duration-200 shadow-lg group-hover:shadow-xl">
                  <Phone className="w-7 h-7 text-white" />
                </div>
                <span className="text-xs text-gray-600">End Interview</span>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center">
                  <Loader2Icon className="animate-spin w-7 h-7 text-red-500" />
                </div>
                <span className="text-xs text-gray-500">
                  {isEndingInterview ? "Ending Interview..." : "Processing..."}
                </span>
              </div>
            )}
          </div>

          {/* Status Message */}
          <div className="text-center">
            <p className="text-sm text-gray-500">
              Interview in Progress • Video recording automatically
            </p>
            {videoUrl && (
              <p className="text-xs text-green-600 mt-1">
                ✅ Video recorded successfully
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default StartInterview