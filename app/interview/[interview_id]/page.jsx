"use client"
import React, { useContext, useEffect, useState } from 'react'
import InterviewHeader from '../_components/InterviewHeader'
import Image from 'next/image'
import { Clock, Info, Loader2Icon, Video } from 'lucide-react'
import { Input } from '/components/ui/input'
import { Button } from '/components/ui/button'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '/services/supabaseClient'
import { toast } from 'sonner'
import { InterviewDataContext } from '/context/InterviewDataContext'

function Interview() {

    const { interview_id } = useParams();
    console.log(interview_id)
    const [interviewData, setInterviewData] = useState();
    const [userName, setUserName] = useState();
    const [userEmail, setUserEmail] = useState();
    const [loading, setLoading] = useState(false);
    const { interviewInfo, setInterviewInfo } = useContext(InterviewDataContext);
    const router = useRouter();

    useEffect(() => {
        interview_id && GetInterviewDetails();
    }, [interview_id])

    const GetInterviewDetails = async () => {
        setLoading(true);
        try {
            console.log('Fetching interview details for ID:', interview_id);
            
            let { data: Interviews, error } = await supabase
                .from('Interviews')
                .select("jobposition,jobdescription,duration,type,questionlist")
                .eq('interview_id', interview_id)
            
            console.log('Interview query result:', Interviews);
            console.log('Query error:', error);
            console.log('First interview data:', Interviews?.[0]);
            console.log('JobPosition from DB:', Interviews?.[0]?.jobposition);
            console.log('QuestionList from DB:', Interviews?.[0]?.questionlist);
            
            if (error) {
                console.error('Database error:', error);
                toast.error('Failed to load interview details: ' + error.message);
                setLoading(false);
                return;
            }
            
            if (!Interviews || Interviews.length === 0) {
                console.warn('No interview found for ID:', interview_id);
                toast.error('Interview not found. Please check the link.')
                setLoading(false);
                return;
            }
            
            setInterviewData(Interviews[0]);
            console.log('Interview data set successfully:', Interviews[0]);
            setLoading(false);

        }
        catch (e) {
            console.error('Unexpected error in GetInterviewDetails:', e);
            setLoading(false);
            toast.error('Failed to load interview details. Please try again.')
        }
    }

    const onJoinInterview = async () => {
        // Validate required fields
        if (!userName || !userEmail) {
            toast.error('Please enter both your name and email address');
            return;
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(userEmail)) {
            toast.error('Please enter a valid email address');
            return;
        }

        setLoading(true);
        
        try {
            console.log('Joining interview with data:', { userName, userEmail, interview_id });
            
            let { data: Interviews, error } = await supabase
                .from('Interviews')
                .select('*')
                .eq('interview_id', interview_id);

            console.log('Full interview data from onJoinInterview:', Interviews);
            console.log('Query error:', error);

            if (error) {
                console.error('Database error in onJoinInterview:', error);
                toast.error('Failed to load interview: ' + error.message);
                setLoading(false);
                return;
            }

            if (!Interviews || Interviews.length === 0) {
                console.warn('No interview found for ID:', interview_id);
                toast.error('Interview not found. Please check the link.');
                setLoading(false);
                return;
            }

            console.log('QuestionList from onJoinInterview:', Interviews[0]?.questionlist);
            console.log('QuestionList type:', typeof Interviews[0]?.questionlist);
            
            setInterviewInfo({
                userName: userName,
                userEmail: userEmail,
                interviewData: Interviews[0]
            });
            
            console.log('Navigating to interview start page...');
            router.push('/interview/' + interview_id + '/start');
            setLoading(false);

        } catch (error) {
            console.error('Unexpected error in onJoinInterview:', error);
            toast.error('Failed to join interview. Please try again.');
            setLoading(false);
        }
    }

    return (
        <div className='px-10 md:px-28 lg:px-48 xl:px-80 mt-7  pb-20'>
            <div className='flex flex-col items-center
             justify-center border rounded-lg bg-white
             p-7 lg:px-33 xl:px-52  mb-20 pb-15'>
                <Image src={'/logo.png'} alt='logo' width={200} height={100}
                    className='w-[140px]'
                />
                <h2 className='mt-3'>AI-Powered Interview Platform</h2>

                <Image src={'/interview.png'} alt='interview'
                    width={500}
                    height={500}
                    className='w-[280px] my-6'
                />

                <h2 className='font-bold text-xl '>{interviewData?.jobposition || 'Interview Position'}</h2>
                <h2 className='flex gap-2 items-center text-gray-500 mt-3'>
                    <Clock className='h-4 w-4' /> {interviewData?.duration}</h2>

                <div className='w-full'>
                    <h2>Enter your full name</h2>
                    <Input 
                        placeholder='e.g. John Smith' 
                        value={userName || ''}
                        onChange={(event) => setUserName(event.target.value)} 
                        className={userName ? 'border-green-500' : ''}
                    />
                </div>
                <div className='w-full mt-4'>
                    <h2>Enter your Email</h2>
                    <Input 
                        placeholder='e.g. john@gmail.com' 
                        type="email"
                        value={userEmail || ''}
                        onChange={(event) => setUserEmail(event.target.value)} 
                        className={userEmail ? 'border-green-500' : ''}
                    />
                </div>

                <div className='p-3 bg-blue-100 flex gap-4 rounded-lg mt-6'>
                    <Info className='text-primary' />
                    <div>
                        <h2 className='font-bold'>Before you begin</h2>
                        <ul className=''>
                            <li className='text-sm text-primary'>- Test your camera and micrphone</li>
                            <li className='text-sm text-primary'>- Ensure you have a stable internet connection</li>
                            <li className='text-sm text-primary'>- Find a Quiet place for interview</li>

                        </ul>
                    </div>
                </div>

                {/* Form Status Indicator */}
                {userName && userEmail && (
                    <div className="mt-4 p-2 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm text-green-700 text-center">
                            ✅ Ready to join interview
                        </p>
                    </div>
                )}

                <Button className={'mt-5 w-full font-bold'}
                    disabled={loading || !userName || !userEmail}
                    onClick={() => onJoinInterview()}
                >
                    <Video /> {loading && <Loader2Icon className='animate-spin' />} Join Interview</Button>
            </div>
        </div>
    )
}

export default Interview