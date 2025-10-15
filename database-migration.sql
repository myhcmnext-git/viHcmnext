-- Migration script to add missing columns to interview-feedback table
-- Run this in your Supabase SQL editor

-- Add missing columns to interview-feedback table
ALTER TABLE public."interview-feedback" 
ADD COLUMN IF NOT EXISTS video_url TEXT,
ADD COLUMN IF NOT EXISTS facial_analysis JSONB,
ADD COLUMN IF NOT EXISTS interview_duration INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS conversation_transcript TEXT;

-- Add comments for documentation
COMMENT ON COLUMN public."interview-feedback".video_url IS 'URL to the recorded interview video';
COMMENT ON COLUMN public."interview-feedback".facial_analysis IS 'JSON data containing facial expression analysis results';
COMMENT ON COLUMN public."interview-feedback".interview_duration IS 'Duration of the interview in seconds';
COMMENT ON COLUMN public."interview-feedback".conversation_transcript IS 'Full transcript of the interview conversation';

-- Verify the table structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'interview-feedback' 
AND table_schema = 'public'
ORDER BY ordinal_position;






