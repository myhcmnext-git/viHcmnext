import { Button } from '@/components/ui/button';
import axios from 'axios';
import { Loader2, Loader2Icon } from 'lucide-react';
import React, { useEffect, useState } from 'react'
import { toast } from 'sonner';
import QuestionListContainer from './QuestionListContainer';
import { supabase } from '/services/supabaseClient';
import { useUser } from '@/app/provider';
import { v4 as uuidv4 } from 'uuid';
function QuestionList({ formData, onCreateLink }) {

    const [loading, setLoading] = useState(true);
    const [questionList, setQuestionList] = useState([]);
    const { user } = useUser();
    const [saveLoading, setSaveLoading] = useState(false);
    useEffect(() => {
        if (formData) {
            GenerateQuestionList();
        }
    }, [formData])


    const GenerateQuestionList = async () => {
        setLoading(true);
        try {
            const result = await axios.post('/api/ai-model', {
                ...formData
            })
            console.log(result.data.content);
            const Content = result.data.content;
            const FINAL_CONTENT = Content.replace('```json', '').replace('```', '')
            const aiQuestions = JSON.parse(FINAL_CONTENT)?.interviewQuestions;
            console.log(aiQuestions);
            
            // Convert AI-generated questions to the format expected by TSX components
            const convertedQuestions = aiQuestions?.map((q, index) => ({
                id: `ai-${Date.now()}-${index}`,
                question_text: q.question,
                question_type: q.type,
                order_index: index + 1
            })) || [];
            
            setQuestionList(convertedQuestions);
            setLoading(false);
        }
        catch (e) {
            console.log(e);
            toast('Server Error, Try Again!')
            setLoading(false);
        }
    }

    const onFinish = async () => {
        setSaveLoading(true);
        const interview_id = uuidv4();
        
        // Validate that we have questions
        if (!questionList || questionList.length === 0) {
            toast.error('No questions available to save');
            setSaveLoading(false);
            return;
        }
        
        // Convert questions to the format expected by the database
        const formattedQuestions = questionList.map((q) => ({
            question: q.question_text,
            type: q.question_type,
            order_index: q.order_index
        }));
        
        console.log('Form data:', formData);
        console.log('Formatted questions:', formattedQuestions);
        console.log('User email:', user?.email);
        console.log('Interview ID:', interview_id);
        
        try {
            // Map form data to match the actual database schema (lowercase column names)
            const interviewData = {
                jobposition: formData.jobPosition,
                jobdescription: formData.jobDescription,
                duration: formData.duration,
                type: formData.type,
                questionlist: formattedQuestions,
                useremail: user?.email,
                interview_id: interview_id
            };
            
            console.log('Mapped interview data:', interviewData);
            
            const { data, error } = await supabase
                .from('Interviews')
                .insert([interviewData])
                .select()
            
            if (error) {
                console.error('Error inserting interview:', error);
                toast.error('Failed to save interview: ' + error.message);
                setSaveLoading(false);
                return;
            }
            
            console.log('Interview saved successfully:', data);
            
            // Update User Credits
            const { data: userUpdate, error: userError } = await supabase
                .from('Users')
                .update({ credits: Number(user?.credits) - 1 })
                .eq('email', user?.email)
                .select();

            if (userError) {
                console.error('Error updating user credits:', userError);
                toast.error('Failed to update credits: ' + userError.message);
            } else {
                console.log('User credits updated:', userUpdate);
            }

            setSaveLoading(false);
            toast.success('Interview created successfully!');
            onCreateLink(interview_id);
            
        } catch (err) {
            console.error('Unexpected error:', err);
            toast.error('An unexpected error occurred');
            setSaveLoading(false);
        }
    }

    return (
        <div>
            {loading &&
                <div className='p-5 bg-blue-50 rounded-xl border border-primary flex gap-5 items-center'>
                    <Loader2Icon className='animate-spin' />
                    <div>
                        <h2 className='font-medium'>Generating Interview Questions</h2>
                        <p className='text-primary'>Our AI is crafting personalized questions bases on your job position</p>
                    </div>
                </div>
            }
            <QuestionListContainer 
                questionList={questionList} 
                onQuestionsChange={setQuestionList}
            />

            <div className='flex justify-end mt-10'>
                <Button 
                    onClick={() => onFinish()} 
                    disabled={saveLoading || !questionList || questionList.length === 0}
                >
                    {saveLoading && <Loader2 className='animate-spin' />}
                    Create Interview Link & Finish
                </Button>
            </div>

        </div>
    )
}

export default QuestionList