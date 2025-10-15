// utils/resumeParser.js
"use server"
import pdf from 'pdf-parse/lib/pdf-parse';
import mammoth from 'mammoth';

export const parseResume = async (fileBuffer, fileType) => {
  try {
    // Extract raw text from file
    let rawText = '';
    
    if (fileType === 'application/pdf') {
      const data = await pdf(fileBuffer);
      rawText = data.text;
    } else if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const { value } = await mammoth.extractRawText({ buffer: fileBuffer });
      rawText = value;
    } else if (fileType === 'text/plain') {
      rawText = fileBuffer.toString();
    } else {
      throw new Error('Unsupported file type');
    }

    // Clean and prepare text for AI analysis
    const cleanedText = rawText
      .replace(/\s+/g, ' ')
      .replace(/[^\x00-\x7F]/g, '')
      .trim();

    // console.log(cleanedText);  
    // AI extraction using Gemini Flash 1.5
    // const response = await fetch('https://openrouter.ai/api/v1', {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    //     'Content-Type': 'application/json',
    //     'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL,
    //     'X-Title': 'Resume Parser'
    //   },
    //   body: JSON.stringify({
    //     model: 'google/gemini-flash-1.5',
    //     messages: [{
    //       role: 'user',
    //       content: `Extract ONLY name, email, and phone number from this resume. Return JSON format:
    //         {
    //           "name": "full name",
    //           "email": "email@example.com",
    //           "phone": "+1234567890",
    //           "raw_text": "original text"
    //         }
    //         Rules:
    //         1. Return valid JSON only
    //         2. Use null for missing fields
    //         3. Keep raw_text under 4000 characters
    //         4. Prioritize accuracy over completeness

    //         Resume Content: ${cleanedText.substring(0, 6000)}`
    //     }],
    //     temperature: 0.1,
         
    //   })
    // });

    // console.log(response);
    // if (!response.ok) {
    //   const errorData = await response.json();
    //   throw new Error(`AI API Error: ${errorData.error?.message}`);
    // }

    
    // const result = await response.json(); 
    // const parsedData = JSON.parse(result.choices[0].message.content);
    const parsedData =   {
      "name": "full name",
      "email": "email@example.com",
      "phone": "+1234567890",
      "raw_text": cleanedText
    } 
   
    return {
      ...parsedData,
      raw_text: cleanedText // Ensure length limit
    };
  } catch (error) {
    console.error('Resume parsing error:', error);
    throw new Error(`Failed to parse resume: ${error.message}`);
  }
};