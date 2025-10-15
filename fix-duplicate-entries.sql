-- Fix duplicate entries in interview-feedback table
-- This script adds a unique constraint to prevent multiple entries for the same candidate and interview

-- First, let's see if there are any duplicate entries
SELECT username, interview_id, COUNT(*) as count
FROM "interview-feedback"
GROUP BY username, interview_id
HAVING COUNT(*) > 1;

-- Remove duplicate entries (keep the most recent one)
WITH ranked_feedback AS (
  SELECT *,
    ROW_NUMBER() OVER (
      PARTITION BY username, interview_id 
      ORDER BY created_at DESC
    ) as rn
  FROM "interview-feedback"
)
DELETE FROM "interview-feedback"
WHERE id IN (
  SELECT id FROM ranked_feedback WHERE rn > 1
);

-- Add unique constraint to prevent future duplicates
-- Note: This will fail if there are still duplicates, so run the delete above first
ALTER TABLE "interview-feedback" 
ADD CONSTRAINT unique_candidate_interview 
UNIQUE (username, interview_id);

-- Verify the constraint was added
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'interview-feedback' 
AND constraint_type = 'UNIQUE';
