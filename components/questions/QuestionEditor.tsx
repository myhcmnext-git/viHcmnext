"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { InterviewType } from "@/services/Constants"
import { Loader2 } from "lucide-react"

interface Question {
  id?: string
  question_text: string
  question_type: string
  order_index: number
}

interface QuestionEditorProps {
  question?: Question
  isOpen: boolean
  onClose: () => void
  onSave: (question: Omit<Question, "id">) => Promise<void>
  mode: "create" | "edit"
}

export function QuestionEditor({ question, isOpen, onClose, onSave, mode }: QuestionEditorProps) {
  const [formData, setFormData] = useState({
    question_text: question?.question_text || "",
    question_type: question?.question_type || "",
    order_index: question?.order_index || 1,
  })
  const [loading, setLoading] = useState(false)

  const handleSave = async () => {
    if (!formData.question_text.trim() || !formData.question_type) {
      return
    }

    setLoading(true)
    try {
      await onSave(formData)
      onClose()
      setFormData({ question_text: "", question_type: "", order_index: 1 })
    } catch (error) {
      console.error("Error saving question:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add New Question" : "Edit Question"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Create a new interview question for this position."
              : "Modify the existing interview question."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="question_text">Question Text</Label>
            <Textarea
              id="question_text"
              placeholder="Enter your interview question..."
              value={formData.question_text}
              onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="question_type">Question Type</Label>
            <Select
              value={formData.question_type}
              onValueChange={(value) => setFormData({ ...formData, question_type: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select question type" />
              </SelectTrigger>
              <SelectContent>
                {InterviewType.map((type) => (
                  <SelectItem key={type.title} value={type.title}>
                    <div className="flex items-center gap-2">
                      <type.icon className="h-4 w-4" />
                      {type.title}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="order_index">Order</Label>
            <Input
              id="order_index"
              type="number"
              min="1"
              value={formData.order_index}
              onChange={(e) => setFormData({ ...formData, order_index: Number.parseInt(e.target.value) || 1 })}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading || !formData.question_text.trim() || !formData.question_type}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Add Question" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}