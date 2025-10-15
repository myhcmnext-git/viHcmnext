import { createClient } from "@/lib/supabase/client"
import supabase from "@/lib/supabase/server"

export interface Question {
  id: string
  interview_id: string
  question_text: string
  question_type: string
  order_index: number
  created_at: string
  updated_at: string
}

export interface CreateQuestionData {
  interview_id: string
  question_text: string
  question_type: string
  order_index: number
}

export interface UpdateQuestionData {
  question_text: string
  question_type: string
  order_index: number
}

// Client-side functions
export const questionsClient = {
  async getQuestions(interviewId: string): Promise<Question[]> {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .eq("interview_id", interviewId)
      .order("order_index", { ascending: true })

    if (error) {
      throw new Error(`Failed to fetch questions: ${error.message}`)
    }

    return data || []
  },

  async createQuestion(questionData: CreateQuestionData): Promise<Question> {
    const supabase = createClient()

    const { data, error } = await supabase.from("questions").insert([questionData]).select().single()

    if (error) {
      throw new Error(`Failed to create question: ${error.message}`)
    }

    return data
  },

  async updateQuestion(id: string, questionData: UpdateQuestionData): Promise<Question> {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("questions")
      .update({ ...questionData, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update question: ${error.message}`)
    }

    return data
  },

  async deleteQuestion(id: string): Promise<void> {
    const supabase = createClient()

    const { error } = await supabase.from("questions").delete().eq("id", id)

    if (error) {
      throw new Error(`Failed to delete question: ${error.message}`)
    }
  },

  async reorderQuestions(questions: { id: string; order_index: number }[]): Promise<void> {
    const supabase = createClient()

    // Update all questions in a batch
    const updates = questions.map((q) =>
      supabase
        .from("questions")
        .update({ order_index: q.order_index, updated_at: new Date().toISOString() })
        .eq("id", q.id),
    )

    const results = await Promise.all(updates)

    const errors = results.filter((result) => result.error)
    if (errors.length > 0) {
      throw new Error(`Failed to reorder questions: ${errors[0].error?.message}`)
    }
  },

  async bulkCreateQuestions(questions: CreateQuestionData[]): Promise<Question[]> {
    const supabase = createClient()

    const { data, error } = await supabase.from("questions").insert(questions).select()

    if (error) {
      throw new Error(`Failed to create questions: ${error.message}`)
    }

    return data || []
  },
}

// Server-side functions
export const questionsServer = {
  async getQuestions(interviewId: string): Promise<Question[]> {
    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .eq("interview_id", interviewId)
      .order("order_index", { ascending: true })

    if (error) {
      throw new Error(`Failed to fetch questions: ${error.message}`)
    }

    return data || []
  },

  async createQuestion(questionData: CreateQuestionData): Promise<Question> {
    const { data, error } = await supabase.from("questions").insert([questionData]).select().single()

    if (error) {
      throw new Error(`Failed to create question: ${error.message}`)
    }

    return data
  },

  async updateQuestion(id: string, questionData: UpdateQuestionData): Promise<Question> {
    const { data, error } = await supabase
      .from("questions")
      .update({ ...questionData, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update question: ${error.message}`)
    }

    return data
  },

  async deleteQuestion(id: string): Promise<void> {
    const { error } = await supabase.from("questions").delete().eq("id", id)

    if (error) {
      throw new Error(`Failed to delete question: ${error.message}`)
    }
  },
}