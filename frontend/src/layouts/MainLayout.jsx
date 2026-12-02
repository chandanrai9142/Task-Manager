import React from 'react'
import Navbar from '../components/Navbar';
import ReminderMonitor from '../components/ReminderMonitor';

const MainLayout = ({ children }) => {
  return (
    <>
      <div className='relative min-h-screen w-screen overflow-x-hidden bg-gray-50'>
        <Navbar />
        <ReminderMonitor />
        {children}
      </div>
    </>
  )
}

export default MainLayout;
