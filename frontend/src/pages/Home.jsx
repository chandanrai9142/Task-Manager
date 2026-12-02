import React, { useEffect } from 'react'
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Tasks from '../components/Tasks';
import MainLayout from '../layouts/MainLayout';

const Home = () => {

  const authState = useSelector(state => state.authReducer);
  const { isLoggedIn } = authState;

  useEffect(() => {
    document.title = authState.isLoggedIn ? `${authState.user.name}'s tasks` : "Task Manager";
  }, [authState]);



  return (
    <MainLayout>
      {!isLoggedIn ? (
        <main className='relative isolate overflow-hidden bg-slate-950 text-white'>
          <div className='absolute -left-32 top-16 h-72 w-72 rounded-full bg-primary/30 blur-3xl' />
          <div className='absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl' />

          <section className='relative mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl items-center gap-14 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:px-12'>
            <div className='max-w-2xl'>
              <span className='inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary'>
                <i className='fa-solid fa-sparkles mr-2' /> Simple task planning
              </span>
              <h1 className='mt-6 text-5xl font-semibold leading-tight tracking-tight sm:text-6xl'>
                Plan less. <span className='text-primary'>accomplish more.</span>
              </h1>
              <p className='mt-6 max-w-xl text-lg leading-8 text-slate-300'>
                Keep your work clear, organized, and moving forward. Task Manager gives you one calm place to capture priorities and finish what matters.
              </p>
              <Link to='/signup' className='mt-9 inline-flex items-center gap-3 rounded-lg bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-dark'>
                Get started free <i className='fa-solid fa-arrow-right' />
              </Link>
              <div className='mt-10 flex flex-wrap gap-6 text-sm text-slate-300'>
                <span><i className='fa-solid fa-check mr-2 text-primary' />Quick to set up</span>
                <span><i className='fa-solid fa-check mr-2 text-primary' />Focused workspace</span>
                <span><i className='fa-solid fa-check mr-2 text-primary' />Built for progress</span>
              </div>
            </div>

            <div className='relative mx-auto w-full max-w-md'>
              <div className='absolute -inset-5 rounded-[2rem] bg-primary/20 blur-2xl' />
              <div className='relative rounded-[2rem] border border-white/10 bg-white/10 p-5 shadow-2xl backdrop-blur-xl'>
                <div className='rounded-2xl bg-white p-5 text-slate-900'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-xs font-semibold uppercase tracking-widest text-slate-400'>Today's focus</p>
                      <h2 className='mt-1 text-xl font-semibold'>Make progress</h2>
                    </div>
                    <span className='flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary'><i className='fa-solid fa-bolt' /></span>
                  </div>
                  <div className='mt-5 h-2 overflow-hidden rounded-full bg-slate-100'>
                    <div className='h-full w-3/5 rounded-full bg-primary' />
                  </div>
                  <div className='mt-2 flex justify-between text-xs text-slate-400'><span>3 of 5 tasks done</span><span>60%</span></div>
                  <div className='mt-6 space-y-3'>
                    <div className='flex items-center gap-3 rounded-xl bg-slate-50 p-3'><span className='flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white'><i className='fa-solid fa-check' /></span><span className='text-sm font-medium'>Plan today's priorities</span></div>
                    <div className='flex items-center gap-3 rounded-xl bg-slate-50 p-3'><span className='flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white'><i className='fa-solid fa-check' /></span><span className='text-sm font-medium'>Review project updates</span></div>
                    <div className='flex items-center gap-3 rounded-xl border border-dashed border-slate-200 p-3'><span className='h-6 w-6 rounded-full border-2 border-slate-200' /><span className='text-sm font-medium text-slate-500'>Finish the next important task</span></div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main className='workspace-shell min-h-[calc(100vh-73px)] bg-[radial-gradient(circle_at_top_right,_rgba(99,91,255,0.12),_transparent_34%),linear-gradient(135deg,_#f8fafc_0%,_#eef2ff_48%,_#f0fdfa_100%)] px-6 py-10 lg:px-12'>
          <div className='mx-auto max-w-7xl'>
          <div className='workspace-header-3d mb-8 flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-end'>
            <div>
              <p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>Your workspace</p>
              <h1 className='mt-2 text-3xl font-semibold text-slate-900'>Welcome back, {authState.user.name}</h1>
              <p className='mt-2 text-slate-500'>Here is what you have planned today.</p>
            </div>
            <Link to='/tasks/add' className='inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-indigo-500 px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:shadow-primary/30'>
              <i className='fa-solid fa-plus' /> Add task
            </Link>
          </div>
          <Tasks />
          </div>
        </main>
      )}
    </MainLayout>
  )
}

export default Home
