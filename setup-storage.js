const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!process.env.NEXT_PUBLIC_SUPABASE_URL)
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!process.env.SUPABASE_SERVICE_ROLE_KEY)
  console.error('NEXT_PUBLIC_SUPABASE_ANON_KEY:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupStorage() {
  try {
    console.log('Testing Supabase Storage access...')
    
    // Test if we can access the bucket
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    
    if (listError) {
      console.error('Error accessing storage:', listError)
      console.log('Will use base64 fallback for video storage')
      return
    }
    
    console.log('Available buckets:', buckets.map(b => b.name))
    
    // Check if interview-files bucket exists
    const interviewFilesBucket = buckets.find(b => b.name === 'interview-files')
    
    if (interviewFilesBucket) {
      console.log('✅ interview-files bucket exists and is accessible')
      console.log('Bucket details:', interviewFilesBucket)
    } else {
      console.log('❌ interview-files bucket does not exist')
      console.log('You need to create it manually in Supabase dashboard or use service role key')
      console.log('Will use base64 fallback for video storage')
    }
    
    console.log('Storage test completed!')
    
  } catch (error) {
    console.error('Error testing storage:', error)
    console.log('Will use base64 fallback for video storage')
  }
}

setupStorage()
