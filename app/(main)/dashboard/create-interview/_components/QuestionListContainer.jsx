"use client"

import React, { useState } from "react"
import { QuestionsList } from "@/components/questions/QuestionsList"
import { questionsClient } from "@/lib/questions"
import { toast } from "sonner"

function QuestionListContainer({ questionList, interviewId, onQuestionsChange }) {
  const [questions, setQuestions] = useState(questionList || [])
  
  // Update local state when questionList prop changes
  React.useEffect(() => {
    setQuestions(questionList || [])
  }, [questionList])

  const handleCreateQuestion = async (questionData) => {
    try {
      const newQuestion = await questionsClient.createQuestion({
        ...questionData,
        interview_id: interviewId,
      })
      const updatedQuestions = [...questions, newQuestion]
      setQuestions(updatedQuestions)
      onQuestionsChange?.(updatedQuestions)
      toast.success("Question added successfully")
    } catch (error) {
      toast.error("Failed to add question")
      console.error(error)
    }
  }

  const handleUpdateQuestion = async (id, questionData) => {
    try {
      const updatedQuestion = await questionsClient.updateQuestion(id, questionData)
      const updatedQuestions = questions.map((q) => (q.id === id ? updatedQuestion : q))
      setQuestions(updatedQuestions)
      onQuestionsChange?.(updatedQuestions)
      toast.success("Question updated successfully")
    } catch (error) {
      toast.error("Failed to update question")
      console.error(error)
    }
  }

  const handleDeleteQuestion = async (id) => {
    try {
      await questionsClient.deleteQuestion(id)
      const updatedQuestions = questions.filter((q) => q.id !== id)
      setQuestions(updatedQuestions)
      onQuestionsChange?.(updatedQuestions)
      toast.success("Question deleted successfully")
    } catch (error) {
      toast.error("Failed to delete question")
      console.error(error)
    }
  }

  const handleReorderQuestions = async (reorderedQuestions) => {
    try {
      if (interviewId) {
        // Database reordering
        await questionsClient.reorderQuestions(reorderedQuestions.map((q) => ({ id: q.id, order_index: q.order_index })))
      }
      // Local reordering (works for both scenarios)
      setQuestions(reorderedQuestions)
      onQuestionsChange?.(reorderedQuestions)
      toast.success("Questions reordered successfully")
    } catch (error) {
      toast.error("Failed to reorder questions")
      console.error(error)
    }
  }

  // Local question management for pre-interview phase (when no interviewId)
  const handleCreateLocalQuestion = async (questionData) => {
    const newQuestion = {
      id: `temp-${Date.now()}`,
      ...questionData,
      order_index: questions.length + 1
    }
    const updatedQuestions = [...questions, newQuestion]
    setQuestions(updatedQuestions)
    onQuestionsChange?.(updatedQuestions)
    toast.success("Question added successfully")
  }

  const handleUpdateLocalQuestion = async (id, questionData) => {
    const updatedQuestions = questions.map((q) => 
      q.id === id ? { ...q, ...questionData } : q
    )
    setQuestions(updatedQuestions)
    onQuestionsChange?.(updatedQuestions)
    toast.success("Question updated successfully")
  }

  const handleDeleteLocalQuestion = async (id) => {
    const updatedQuestions = questions.filter((q) => q.id !== id)
    setQuestions(updatedQuestions)
    onQuestionsChange?.(updatedQuestions)
    toast.success("Question deleted successfully")
  }

  return (
    <div>
      <h2 className="font-bold text-lg mb-5">Interview Questions:</h2>

      {/* Enhanced CRUD interface for questions */}
      <QuestionsList
        questions={questions}
        onCreateQuestion={interviewId ? handleCreateQuestion : handleCreateLocalQuestion}
        onUpdateQuestion={interviewId ? handleUpdateQuestion : handleUpdateLocalQuestion}
        onDeleteQuestion={interviewId ? handleDeleteQuestion : handleDeleteLocalQuestion}
        onReorderQuestions={handleReorderQuestions}
      />
    </div>
  )
}

export default QuestionListContainer