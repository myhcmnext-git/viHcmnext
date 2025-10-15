// app/api/parse-resume/route.js
import { NextResponse } from 'next/server';
import { supabase } from '/services/supabaseClient';
import { parseResume } from '/services/resumeParser';

export async function POST(request) {
  try {
    const { fileUrl } = await request.json();
    const { file } = request.body;

    // console.log("Girish");
    // console.log(fileUrl);
    // Validate input
    if (!fileUrl) {
      return NextResponse.json(
        { error: "Missing file URL" },
        { status: 400 }
      );
    }

    // Download file from Supabase
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('resumes')
      .download(fileUrl);

    if (downloadError) {
      throw downloadError;
    }

    //Process the file
    const parsedResume = await parseResume(
      Buffer.from(await fileData.arrayBuffer()),
      'application/pdf'
    );

  
    // Return success response
    return NextResponse.json({
      success: true,
      data: parsedResume
      // data: {
      //   name: "John Doe",
      //   email: "john@example.com",
      //   phone: "+1234567890",
      //   raw_text: "Sample resume text..."
      // }
    });

  } catch (error) {
    console.error('Parse error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// Optional: Add OPTIONS handler for CORS
export async function OPTIONS() {
  return NextResponse.json({}, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
  });
}