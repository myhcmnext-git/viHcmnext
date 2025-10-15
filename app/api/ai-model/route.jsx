import { QUESTIONS_PROMPT } from "/services/Constants";
import { NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req) {

    const { jobPosition, jobDescription, duration, type } = await req.json();

    const FINAL_PROMPT = QUESTIONS_PROMPT
        .replace('{{jobTitle}}', jobPosition)
        .replace('{{jobDescription}}', jobDescription)
        .replace('{{duration}}', duration)
        .replace('{{type}}', type)

    console.log(FINAL_PROMPT);

    // try {
    //     const openai = new OpenAI({
    //         baseURL: "https://openrouter.ai/api/v1",
    //         apiKey: process.env.OPENROUTER_API_KEY,
    //     })
    //     const completion = await openai.chat.completions.create({
    //         model: "openai/gpt-4.1-mini",
    //         messages: [
    //             { role: "user", content: FINAL_PROMPT }
    //         ],

    //     })

    //     return NextResponse.json(completion.choices[0].message)
    // }
    // catch (e) {
    //     console.log(e)
    //     return NextResponse.json(e)
    // }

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
    
        return NextResponse.json(completion.choices[0].message);
      } catch (e) {
        console.error("OpenAI API error:", e);
        return NextResponse.json({ error: e.message }, { status: 500 });
      }
}