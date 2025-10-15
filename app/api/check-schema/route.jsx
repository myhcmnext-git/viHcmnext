import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function GET() {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Check if the required columns exist in interview-feedback table
    // Use a direct SQL query instead of information_schema table
    const { data, error } = await supabase
      .rpc('exec_sql', { 
        sql: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = 'interview-feedback' 
          AND table_schema = 'public'
        ` 
      })
    
    if (error) {
      console.error('Error checking schema:', error)
      return Response.json({
        success: false,
        error: error.message,
        message: 'Failed to check database schema'
      }, { status: 500 })
    }
    
    const columns = data || []
    const requiredColumns = ['video_url', 'facial_analysis', 'interview_duration', 'conversation_transcript']
    const missingColumns = requiredColumns.filter(col => 
      !columns.some(dbCol => dbCol.column_name === col)
    )
    
    const schemaStatus = {
      success: true,
      tableExists: columns.length > 0,
      totalColumns: columns.length,
      requiredColumns: requiredColumns,
      missingColumns: missingColumns,
      allColumnsPresent: missingColumns.length === 0,
      columns: columns.map(col => ({
        name: col.column_name,
        type: col.data_type,
        nullable: col.is_nullable
      }))
    }
    
    console.log('Schema check result:', schemaStatus)
    
    return Response.json(schemaStatus)
    
  } catch (error) {
    console.error('Schema check error:', error)
    return Response.json({
      success: false,
      error: error.message,
      message: 'Failed to check database schema'
    }, { status: 500 })
  }
}

export async function POST() {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Run the migration to add missing columns
    const migrationSQL = `
      -- Add missing columns to interview-feedback table
      ALTER TABLE public."interview-feedback" 
      ADD COLUMN IF NOT EXISTS video_url TEXT,
      ADD COLUMN IF NOT EXISTS facial_analysis JSONB,
      ADD COLUMN IF NOT EXISTS interview_duration INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS conversation_transcript TEXT;
    `
    
    console.log('Running migration SQL:', migrationSQL)
    
    const { data, error } = await supabase.rpc('exec_sql', { sql: migrationSQL })
    
    if (error) {
      console.error('Migration error:', error)
      return Response.json({
        success: false,
        error: error.message,
        message: 'Failed to run migration'
      }, { status: 500 })
    }
    
    console.log('Migration completed successfully:', data)
    
    return Response.json({
      success: true,
      message: 'Migration completed successfully',
      data: data
    })
    
  } catch (error) {
    console.error('Migration error:', error)
    return Response.json({
      success: false,
      error: error.message,
      message: 'Failed to run migration'
    }, { status: 500 })
  }
}