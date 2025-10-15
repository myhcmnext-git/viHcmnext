import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function GET() {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Check if interview-feedback table exists
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .like('table_name', '%interview%')
    
    console.log('Tables with "interview" in name:', tables)
    
    // Try to get table structure
    const { data: columns, error: columnsError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable')
      .eq('table_name', 'interview-feedback')
      .eq('table_schema', 'public')
    
    console.log('interview-feedback table columns:', columns)
    
    // Try to get sample data
    const { data: sampleData, error: sampleError } = await supabase
      .from('interview-feedback')
      .select('*')
      .limit(5)
    
    console.log('Sample data from interview-feedback:', sampleData)
    
    // Try to insert a test record
    const testData = {
      username: 'test-user',
      useremail: 'test@example.com',
      interview_id: 'test-interview-123',
      feedback: { test: 'data' },
      recommended: false
    }
    
    const { data: insertData, error: insertError } = await supabase
      .from('interview-feedback')
      .insert([testData])
      .select()
    
    console.log('Test insert result:', insertData)
    console.log('Test insert error:', insertError)
    
    return Response.json({
      success: true,
      tables,
      columns,
      sampleData,
      testInsert: { data: insertData, error: insertError },
      errors: {
        tablesError,
        columnsError,
        sampleError
      }
    })
    
  } catch (error) {
    console.error('Debug API error:', error)
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}
