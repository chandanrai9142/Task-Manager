import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../api';
import Loader from '../components/utils/Loader';
import MainLayout from '../layouts/MainLayout';

const Admin = () => {
  const authState = useSelector(state => state.authReducer);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/overview', { headers: { Authorization: authState.token } })
      .then(response => setData(response.data))
      .catch(error => toast.error(error.response?.data?.msg || 'Unable to load admin dashboard'))
      .finally(() => setLoading(false));
  }, [authState.token]);

  return (
    <MainLayout>
      <main className='min-h-[calc(100vh-73px)] bg-[radial-gradient(circle_at_top_right,_rgba(99,91,255,0.12),_transparent_34%),linear-gradient(135deg,_#f8fafc_0%,_#eef2ff_48%,_#f0fdfa_100%)] px-6 py-10 lg:px-12'>
        <div className='mx-auto max-w-6xl'>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>Admin control room</p><h1 className='mt-2 text-3xl font-semibold text-slate-900'>Workspace overview</h1><p className='mt-2 text-slate-500'>A private view for managing the health of your task workspace.</p>
          {loading ? <Loader /> : data ? <><div className='mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'><div className='rounded-2xl bg-gradient-to-br from-slate-950 to-primary p-5 text-white shadow-lg'><p className='text-sm text-indigo-100'>Users</p><p className='mt-2 text-3xl font-semibold'>{data.overview.users}</p></div><div className='rounded-2xl bg-white p-5 shadow-sm'><p className='text-sm text-slate-500'>Tasks</p><p className='mt-2 text-3xl font-semibold text-slate-900'>{data.overview.tasks}</p></div><div className='rounded-2xl bg-emerald-50 p-5'><p className='text-sm text-emerald-700'>Completed tasks</p><p className='mt-2 text-3xl font-semibold text-emerald-800'>{data.overview.completedTasks}</p></div><div className='rounded-2xl bg-violet-50 p-5'><p className='text-sm text-violet-700'>Admins</p><p className='mt-2 text-3xl font-semibold text-violet-800'>{data.overview.admins}</p></div></div><div className='mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm'><div className='border-b border-slate-100 p-6'><h2 className='font-semibold text-slate-900'>Recent accounts</h2><p className='mt-1 text-sm text-slate-500'>Only admins can see this list.</p></div><div className='divide-y divide-slate-100'>{data.recentUsers.map(user => <div key={user._id} className='flex items-center justify-between gap-4 px-6 py-4'><div><p className='font-semibold text-slate-800'>{user.name}</p><p className='text-sm text-slate-500'>{user.email}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.role === 'admin' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-600'}`}>{user.role}</span></div>)}</div></div></> : null}
        </div>
      </main>
    </MainLayout>
  );
};

export default Admin;
