import React from 'react'
import DashboardProvider from './provider'
import AdminHeader from './_components/AdminHeader'

function DashboardLayout({ children }) {
    return (
        <div className='bg-secondary'>
             {/* <AdminHeader /> */}
            <DashboardProvider>
                <div >
                    {children}
                </div>
            </DashboardProvider>
        </div>
    )
}

export default DashboardLayout