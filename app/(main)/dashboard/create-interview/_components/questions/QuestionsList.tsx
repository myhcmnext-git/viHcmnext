"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Edit, Trash2, Plus, GripVertical } from "lucide-react"
import { QuestionEditor } from "./QuestionEditor"
import { InterviewType } from "@/services/Constants"

interface Question {
  id: string
  question_text: string
  question_type: string
  order_index: number
}

interface QuestionsListProps {
  questions: Question[]
  onCreateQuestion: (question: Omit<Question, "id">) => Promise<void>
  onUpdateQuestion: (id: string, question: Omit<Question, "id">) => Promise<void>
  onDeleteQuestion: (id: string) => Promise<void>
  onReorderQuestions: (questions: Question[]) => Promise<void>
}

export function QuestionsList({
  questions,
  onCreateQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onReorderQuestions,
}: QuestionsListProps) {
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)
  const [deletingQuestionId, setDeletingQuestionId] = useState<string | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [draggedItem, setDraggedItem] = useState<Question | null>(null)

  const getQuestionTypeIcon = (type: string) => {
    const typeConfig = InterviewType.find((t) => t.title === type)
    return typeConfig ? typeConfig.icon : null
  }

  const handleDragStart = (e: React.DragEvent, question: Question) => {
    setDraggedItem(question)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = async (e: React.DragEvent, targetQuestion: Question) => {
    e.preventDefault()

    if (!draggedItem || draggedItem.id === targetQuestion.id) {
      setDraggedItem(null)
      return
    }

    const reorderedQuestions = [...questions]
    const draggedIndex = reorderedQuestions.findIndex((q) => q.id === draggedItem.id)
    const targetIndex = reorderedQuestions.findIndex((q) => q.id === targetQuestion.id)

    // Remove dragged item and insert at target position
    reorderedQuestions.splice(draggedIndex, 1)
    reorderedQuestions.splice(targetIndex, 0, draggedItem)

    // Update order_index for all questions
    const updatedQuestions = reorderedQuestions.map((q, index) => ({
      ...q,
      order_index: index + 1,
    }))

    await onReorderQuestions(updatedQuestions)
    setDraggedItem(null)
  }

  const sortedQuestions = [...questions].sort((a, b) => a.order_index - b.order_index)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Interview Questions</h3>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Question
        </Button>
      </div>

      {sortedQuestions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <p className="text-muted-foreground mb-4">No questions added yet</p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Question
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedQuestions.map((question) => {
            const IconComponent = getQuestionTypeIcon(question.question_type)

            return (
              <Card
                key={question.id}
                className="cursor-move hover:shadow-md transition-shadow"
                draggable
                onDragStart={(e) => handleDragStart(e, question)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, question)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <GripVertical className="h-5 w-5 text-muted-foreground mt-1 cursor-grab" />

                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="flex items-center gap-1">
                          {IconComponent && <IconComponent className="h-3 w-3" />}
                          {question.question_type}
                        </Badge>
                        <span className="text-sm text-muted-foreground">#{question.order_index}</span>
                      </div>

                      <p className="text-sm leading-relaxed">{question.question_text}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingQuestion(question)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeletingQuestionId(question.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Question Dialog */}
      <QuestionEditor
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSave={onCreateQuestion}
        mode="create"
      />

      {/* Edit Question Dialog */}
      {editingQuestion && (
        <QuestionEditor
          question={editingQuestion}
          isOpen={!!editingQuestion}
          onClose={() => setEditingQuestion(null)}
          onSave={(questionData) => onUpdateQuestion(editingQuestion.id, questionData)}
          mode="edit"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingQuestionId} onOpenChange={() => setDeletingQuestionId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingQuestionId) {
                  onDeleteQuestion(deletingQuestionId)
                  setDeletingQuestionId(null)
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}