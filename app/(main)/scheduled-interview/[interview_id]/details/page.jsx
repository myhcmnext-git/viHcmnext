"use client"
import { useUser } from '@/app/provider';
import { supabase } from '/services/supabaseClient';
import { useParams } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import InterviewDetailContainer from './_components/InterviewDetailContainer';
import CandidatList from './_components/CandidatList';

function InterviewDetail() {
    const { interview_id } = useParams();
    const { user } = useUser();
    const [interviewDetail, setInterviewDetail] = useState();

    useEffect(() => {
        user && GetInterviewDetail();
    }, [user])

    const GetInterviewDetail = async () => {
        try {
            console.log('Fetching interview detail for:', { userEmail: user?.email, interview_id });
            
            // Validate required parameters
            if (!user?.email) {
                console.error('No user email available');
                return;
            }
            
            if (!interview_id) {
                console.error('No interview_id available');
                return;
            }
            
            // First try to get just the interview data
            const result = await supabase.from('Interviews')
                .select('*')
                .eq('useremail', user?.email)
                .eq('interview_id', interview_id)

            console.log('Interview detail query result:', result);
            console.log('Interview detail data:', result?.data?.[0]);
            console.log('Query error:', result?.error);
            
            if (result?.error) {
                console.error('Error fetching interview detail:', result.error);
                console.error('Error details:', {
                    message: result.error.message,
                    details: result.error.details,
                    hint: result.error.hint,
                    code: result.error.code
                });
            } else {
                console.log('Setting interview detail:', result?.data?.[0]);
                
                // Now get the interview feedback data separately
                const feedbackResult = await supabase
                    .from('interview-feedback')
                    .select('*')
                    .eq('interview_id', interview_id)
                
                console.log('Feedback query result:', feedbackResult);
                
                if (feedbackResult?.data) {
                    const interviewData = result?.data?.[0]
                    if (interviewData) {
                        interviewData['interview-feedback'] = feedbackResult.data
                        setInterviewDetail(interviewData)
                    }
                } else {
                    setInterviewDetail(result?.data?.[0])
                }
            }
        } catch (error) {
            console.error('Error in GetInterviewDetail:', error);
            console.error('Error stack:', error.stack);
        }
    }

    return (
        <div className='mt-5'>
            <h2 className='font-bold text-2xl'>Interview Detail</h2>
            <InterviewDetailContainer interviewDetail={interviewDetail} />
            <CandidatList candidateList={interviewDetail?.['interview-feedback']} />
        </div>
    )
}

export default InterviewDetail