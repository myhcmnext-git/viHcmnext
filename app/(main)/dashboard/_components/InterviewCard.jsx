import { Button } from '@/components/ui/button'
import { ArrowRight, Copy, Send } from 'lucide-react'
import moment from 'moment'
import Link from 'next/link'
import React from 'react'
import { toast } from 'sonner'

function InterviewCard({ interview, viewDetail = false }) {
    const url = process.env.NEXT_PUBLIC_HOST_URL + "/" + interview?.interview_id
    
    // Debug: Log interview data to check if jobposition is available
    console.log('InterviewCard data:', interview)

    const copyLink = () => {
        navigator.clipboard.writeText(url);
        toast('Link Copied')
    }

    const onSend = () => {
        window.location.href = "mailto:accounts@tubeguruji.com?subject=AiCruiter Interview Link & body=Interview Link:" + url
    }

    return (
        <div className='p-5 bg-white rounded-lg border overflow-hidden'>
            <div className='flex items-center justify-between'>
                <div className='h-[10px] w-[10px] bg-primary rounded-full'></div>
                <h2 className='text-sm'>{moment(interview?.created_at).format('DD MMM yyy')}</h2>

            </div>
            <h2 className='mt-3 font-bold text-lg'>{interview?.jobposition || interview?.jobPosition}</h2>
            <h2 className='mt-2 flex justify-between text-gray-500'>{interview?.duration}
                {viewDetail && <span className='text-green-700'>{interview['interview-feedback']?.length} Candidates</span>}
            </h2>
            {!viewDetail ? <div className='flex gap-2 w-full mt-5 max-w-full'>
                <Button variant='outline' className={'flex-1 text-primary text-xs min-w-0'} onClick={copyLink}> <Copy className="w-3 h-3" /> Copy Link</Button>
                <Button className={'flex-1 text-xs min-w-0'} onClick={onSend}> <Send className="w-3 h-3" /> Send</Button>
            </div>
                :
                <Link href={'/scheduled-interview/' + interview?.interview_id + "/details"}>
                    <Button className="mt-5 w-full" variant="outline">View Detail <ArrowRight /> </Button>
                </Link>
            }
        </div>
    )
}

export default InterviewCard