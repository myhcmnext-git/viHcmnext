"use client"
import { useDropzone } from 'react-dropzone';
import { Loader2 } from 'lucide-react';

export default function ResumeUpload({ onUploadSuccess, candidateInfo }) {
    const { getRootProps, getInputProps } = useDropzone({
        accept: {
            'application/pdf': ['.pdf'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
        },
        multiple: false,
        onDrop: async ([file]) => {
            if (file) {
                await onUploadSuccess(file);
            }
        }
    });

    return (
        <div className='space-y-4'>
            <div 
                {...getRootProps()}
                className='border-2 border-dashed p-8 text-center cursor-pointer rounded-lg'
            >
                <input {...getInputProps()} />
                <p>Drag & drop resume here, or click to select</p>
                <small className='text-muted-foreground'>Supports PDF and DOCX files</small>
            </div>

            {candidateInfo && (
                <div className='bg-muted p-4 rounded-lg'>
                    <h3 className='font-semibold mb-2'>Candidate Information</h3>
                    <p>Name: {candidateInfo.name || 'Not detected'}</p>
                    <p>Email: {candidateInfo.email || 'Not detected'}</p>
                    <p>Phone: {candidateInfo.phone || 'Not detected'}</p>
                </div>
            )}
        </div>
    );
}