import { FEEDBACK_PROMPT } from "/services/Constants";
import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req) {

    const { conversation } = await req.json();
    const FINAL_PROMPT = FEEDBACK_PROMPT.replace('{{conversation}}', conversation)
    console.log(FINAL_PROMPT);
    try {

        console.log("API Key exists?", !!process.env.OPENROUTER_API_KEY);

        const openai = new OpenAI({
            apiKey: process.env.OPENROUTER_API_KEY, // your OpenAI key
          });

          const completion = await openai.chat.completions.create({
            model: "gpt-4.1-mini", // or another OpenAI model
            messages: [
              { role: "user", content: FINAL_PROMPT }
            ],
            temperature: 0.7, // optional
          });

        return NextResponse.json(completion.choices[0].message)
    }
    catch (e) {
        console.log(e)
        return NextResponse.json(e)
    }
    

}