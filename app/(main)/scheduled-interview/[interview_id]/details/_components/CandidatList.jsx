import { Button } from '@/components/ui/button'
import moment from 'moment'
import React from 'react'
import CandidateFeedbackDialog from './CandidateFeedbackDialog'

function CandidatList({ candidateList }) {
    // Add early return if no candidate list
    if (!candidateList || !Array.isArray(candidateList) || candidateList.length === 0) {
        return (
            <div className=''>
                <h2 className='font-bold my-5'>Candidates (0)</h2>
                <div className='p-5 bg-white rounded-lg text-center text-gray-500'>
                    No candidates have completed this interview yet.
                </div>
            </div>
        )
    }

    return (
        <div className=''>
            <h2 className='font-bold my-5'>Candidates ({candidateList.length})</h2>
            {candidateList.map((candidate, index) => {
                // Add null checks for candidate properties
                const userName = candidate?.username || candidate?.userName || 'Unknown User'
                const userInitial = userName && userName.length > 0 ? userName[0].toUpperCase() : '?'
                const createdAt = candidate?.created_at || new Date().toISOString()
                
                return (
                    <div key={index} className='p-5 flex gap-3 items-center justify-between bg-white rounded-lg'>
                        <div className='flex items-center gap-5'>
                            <h2 className='bg-primary p-3 px-4.5 font-bold text-white rounded-full'>{userInitial}</h2>
                            <div>
                                <h2 className='font-bold'>{userName}</h2>
                                <h2 className='text-sm text-gray-500'>Completed On: {moment(createdAt).format('MMM DD, yyyy')}</h2>
                            </div>
                        </div>
                        <div className='flex gap-3 items-center'>
                            <h2 className='text-green-600'>6/10</h2>
                            <CandidateFeedbackDialog candidate={candidate} />
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

export default CandidatList