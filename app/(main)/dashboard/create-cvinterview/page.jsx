"use client"
import { Progress } from '@/app/components/ui/progress';
import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import ResumeUpload from './_components/ResumeUpload';
import CandidateInfoForm from './_components/CandidateInfoForm';
import QuestionList from './_components/QuestionList';
import { toast } from 'sonner';
import InterviewLink from './_components/InterviewLink';
import { useUser } from '@/app/provider';
import { supabase } from '@/app/services/supabaseClient';

function CreateCVInterview() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState();
    const [interviewId, setInterviewId] = useState(); 
    const { user } = useUser();

    // Step 1: Handle Resume Upload
    const handleResumeUpload = async (resumeFile) => {
        try {
            // Upload to Supabase Storage
            const fileName = `resume_${Date.now()}_${resumeFile.name}`;
            const { error: uploadError } = await supabase.storage
                .from('resumes')
                .upload(fileName, resumeFile);

            if (uploadError) throw uploadError;

            // Parse resume through API
            const response = await fetch('/api/parse-resume', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileUrl: fileName })
            });
            
            const data = await response.json();
            
            
            if (!response.ok) throw new Error(data.error);

            setFormData({
                ...formData,
                jobDescription: data.data.raw_text 
            });
            
            setStep(2); // Move to question generation step
        } catch (error) {
            toast.error('Resume processing failed: ' + error.message);
        }
    };

    // Step 2: Confirm Candidate Info 

    // Step 3: Generate Questions
    

    const onHandleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value,
            'jobDescription': formData.jobDescription
        }))

        // console.log("FormData", formData)
    }
    const onGoToNext = () => {
        if (user?.credits <= 0) {
            toast('Please add credits')
            return;
        } 
        if (!formData?.jobPosition || !formData?.jobDescription || !formData?.duration || !formData.type) {
            toast('Please enter all details!')
            return;
        }
        setStep(step + 1);
    }
    const onCreateLink = (interview_id) => {
        setInterviewId(interview_id);
        // console.log(interview_id)
        setStep(step + 1);
    }


    return (
        <div className='mt-5 px-10 md:px-24 lg:px-44 xl:px-56'>
            <div className='flex gap-5 items-center'>
                <ArrowLeft onClick={() => router.back()} className='cursor-pointer' />
                <h2 className='font-bold text-2xl'>Create Resume-based Interview</h2>
            </div>
            
            <Progress value={step * 25} className='my-5' />

            {step === 1 && (
                <ResumeUpload 
                    onUploadSuccess={handleResumeUpload}
                />
            )}

            {step === 2 && (
                <CandidateInfoForm
                    initialData={formData.jobDescription} 
                    onHandleInputChange={onHandleInputChange}
                    GoToNext={() => onGoToNext()}
                />
            )}

            {step === 3 && (
               <QuestionList formData={formData} onCreateLink={(interview_id) => onCreateLink(interview_id)} />
            )}

            {step === 4 && interviewId && (
               
               <InterviewLink interview_id={interviewId}
               formData={formData}
                /> 
            )}
        </div>
    )
}

export default CreateCVInterview