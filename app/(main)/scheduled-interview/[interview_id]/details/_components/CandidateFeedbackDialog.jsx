import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import EnhancedReportGenerator from "@/components/reports/EnhancedReportGenerator"
import { useParams } from "next/navigation"

function CandidateFeedbackDialog({ candidate }) {
  const { interview_id } = useParams()
  const feedback = candidate?.feedback?.feedback
  console.log("=== CANDIDATE FEEDBACK DEBUG ===")
  console.log("Candidate:", candidate)
  console.log("Feedback:", feedback)
  console.log("Feedback summery:", feedback?.summery)
  console.log("Summery type:", typeof feedback?.summery)
  console.log("Is summery array:", Array.isArray(feedback?.summery))
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="text-primary bg-transparent">
          View Report
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enhanced Interview Report</DialogTitle>
          <DialogDescription asChild>
            <div className="mt-5">
              <EnhancedReportGenerator
                candidate={candidate}
                interviewId={interview_id || "unknown"}
                videoUrl={candidate?.video_url}
                facialAnalysis={candidate?.facial_analysis}
                interviewDuration={candidate?.interview_duration}
                interviewDate={candidate?.created_at}
                conversationTranscript={candidate?.conversation_transcript}
              />
              <div className="mt-5">
                <h2 className="font-bold">Skills Assesment</h2>
                <div className="mt-3 grid grid-cols-2 gap-5">
                  <div>
                    <h2 className="flex justify-between">
                      Technical Skills <span>{feedback?.rating?.technicalSkills}/10</span>
                    </h2>
                    <Progress value={feedback?.rating?.technicalSkills * 10} className="mt-1" />
                  </div>
                  <div>
                    <h2 className="flex justify-between">
                      Communication<span>{feedback?.rating?.communication}/10</span>
                    </h2>
                    <Progress value={feedback?.rating?.communication * 10} className="mt-1" />
                  </div>
                  <div>
                    <h2 className="flex justify-between">
                      Problem Solving <span>{feedback?.rating?.problemSolving}/10</span>
                    </h2>
                    <Progress value={feedback?.rating?.problemSolving * 10} className="mt-1" />
                  </div>
                  <div>
                    <h2 className="flex justify-between">
                      Experince <span>{feedback?.rating?.experience}/10</span>
                    </h2>
                    <Progress value={feedback?.rating?.experience * 10} className="mt-1" />
                  </div>
                </div>
              </div>
              <div className="mt-5">
                <h2 className="font-bold">Performance Summery</h2>
                <div className="p-5 bg-secondary my-3 rounded-md">
                  {feedback?.summery && Array.isArray(feedback.summery) ? (
                    feedback.summery.map((summery, index) => (
                      <p key={index}>{summery}</p>
                    ))
                  ) : (
                    <p>No performance summary available</p>
                  )}
                </div>
              </div>

              <div
                className={`p-5 mt-10 flex items-center justify-between rounded-md ${feedback?.recommendation == false ? "bg-red-100" : "bg-green-100"} `}
              >
                <div>
                  <h2 className={`font-bold ${feedback?.recommendation == false ? "text-red-700" : "text-green-700"}`}>
                    Recommendation Msg:
                  </h2>
                  <p className={`${feedback?.recommendation == false ? "text-red-500" : "text-green-500"}`}>
                    {feedback?.recommendationMsg}
                  </p>
                </div>
                <Button className={`${feedback?.recommendation == false ? "bg-red-700" : "bg-green-700"} `}>
                  Send Msg
                </Button>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  )
}

export default CandidateFeedbackDialog