import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api';
import Input from '../components/utils/Input';
import MainLayout from '../layouts/MainLayout';
import { LOGOUT, PROFILE_UPDATED } from '../redux/actions/actionTypes';

const Settings = () => {
  const authState = useSelector(state => state.authReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [profile, setProfile] = useState({ name: '', email: '', currentPassword: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    setProfile({ name: authState.user.name || '', email: authState.user.email || '', currentPassword: '' });
  }, [authState.user.name, authState.user.email]);

  const headers = { Authorization: authState.token };

  const updateProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/profile', profile, { headers });
      dispatch({ type: PROFILE_UPDATED, payload: { user: data.user, msg: data.msg } });
      setProfile(current => ({ ...current, currentPassword: '' }));
      toast.success(data.msg);
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) return toast.error('New passwords do not match');
    setSavingPassword(true);
    try {
      const { data } = await api.put('/profile/password', passwords, { headers });
      toast.success(data.msg);
      localStorage.removeItem('token');
      dispatch({ type: LOGOUT });
      navigate('/login');
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  const exportTasks = async (format) => {
    setExporting(true);
    try {
      const { data } = await api.get('/tasks', { headers });
      const tasks = data.tasks || [];
      let content;
      let mimeType;
      let extension;
      if (format === 'json') {
        content = JSON.stringify({ exportedAt: new Date().toISOString(), user: authState.user.email, tasks }, null, 2);
        mimeType = 'application/json';
        extension = 'json';
      } else {
        const columns = ['title', 'description', 'notes', 'status', 'priority', 'progress', 'dueDate', 'reminderAt', 'recurrence', 'tags'];
        const escapeCsv = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const rows = tasks.map(task => columns.map(column => escapeCsv(Array.isArray(task[column]) ? task[column].join(', ') : task[column])).join(','));
        content = [columns.join(','), ...rows].join('\n');
        mimeType = 'text/csv;charset=utf-8;';
        extension = 'csv';
      }
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `task-manager-backup-${new Date().toISOString().slice(0, 10)}.${extension}`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} backup downloaded`);
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to export tasks');
    } finally {
      setExporting(false);
    }
  };

  return (
    <MainLayout>
      <main className='min-h-[calc(100vh-73px)] bg-[radial-gradient(circle_at_top_right,_rgba(99,91,255,0.12),_transparent_34%),linear-gradient(135deg,_#f8fafc_0%,_#eef2ff_48%,_#f0fdfa_100%)] px-6 py-10 lg:px-12'>
        <div className='mx-auto max-w-6xl'>
          <div className='mb-8'><p className='text-xs font-semibold uppercase tracking-[0.2em] text-primary'>Account center</p><h1 className='mt-2 text-3xl font-semibold text-slate-900'>Settings & security</h1><p className='mt-2 text-slate-500'>Manage your identity, password, and account protection.</p></div>
          <div className='mb-6 flex items-center gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-teal-50 p-5'><span className='flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-400 text-xl text-white shadow-lg shadow-primary/20'><i className='fa-solid fa-shield-halved' /></span><div className='flex-1'><h2 className='font-semibold text-slate-900'>Account protection is active</h2><p className='mt-1 text-sm text-slate-500'>Passwords are hashed, admin access is role-protected, and login attempts are rate-limited.</p></div><span className='rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700'>{authState.user.role === 'admin' ? 'Admin account' : 'Standard account'}</span></div>

          <div className='grid gap-6 lg:grid-cols-2'>
            <form onSubmit={updateProfile} className='rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(79,70,229,0.08)]'>
              <div className='flex items-center gap-3'><span className='flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-primary'><i className='fa-solid fa-user-pen' /></span><div><h2 className='text-lg font-semibold text-slate-900'>Profile details</h2><p className='text-sm text-slate-500'>Update how your account appears.</p></div></div>
              <div className='mt-7 space-y-5'>
                <div><label className='text-sm font-semibold text-slate-700' htmlFor='settings-name'>Full name</label><Input id='settings-name' name='name' type='text' value={profile.name} autoComplete='name' onChange={e => setProfile({ ...profile, name: e.target.value })} /></div>
                <div><label className='text-sm font-semibold text-slate-700' htmlFor='settings-email'>Email address</label><Input id='settings-email' name='email' type='email' value={profile.email} autoComplete='email' onChange={e => setProfile({ ...profile, email: e.target.value })} /></div>
                <div><label className='text-sm font-semibold text-slate-700' htmlFor='profile-current-password'>Current password <span className='font-normal text-slate-400'>(required to save)</span></label><Input id='profile-current-password' name='currentPassword' type='password' value={profile.currentPassword} autoComplete='current-password' placeholder='Confirm your identity' onChange={e => setProfile({ ...profile, currentPassword: e.target.value })} /></div>
              </div>
              <button disabled={savingProfile} className='mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-indigo-500 px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60'>{savingProfile ? 'Saving...' : 'Save profile'} <i className='fa-solid fa-arrow-right' /></button>
            </form>

            <form onSubmit={changePassword} className='rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(79,70,229,0.08)]'>
              <div className='flex items-center gap-3'><span className='flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600'><i className='fa-solid fa-key' /></span><div><h2 className='text-lg font-semibold text-slate-900'>Change password</h2><p className='text-sm text-slate-500'>Use a strong password you do not reuse.</p></div></div>
              <div className='mt-7 space-y-5'>
                <div><label className='text-sm font-semibold text-slate-700' htmlFor='change-current-password'>Current password</label><Input id='change-current-password' name='currentPassword' type='password' value={passwords.currentPassword} autoComplete='current-password' onChange={e => setPasswords({ ...passwords, currentPassword: e.target.value })} /></div>
                <div><label className='text-sm font-semibold text-slate-700' htmlFor='new-password'>New password</label><Input id='new-password' name='newPassword' type='password' value={passwords.newPassword} autoComplete='new-password' placeholder='8+ chars, upper, lower, number' onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })} /></div>
                <div><label className='text-sm font-semibold text-slate-700' htmlFor='confirm-password'>Confirm new password</label><Input id='confirm-password' name='confirmPassword' type='password' value={passwords.confirmPassword} autoComplete='new-password' onChange={e => setPasswords({ ...passwords, confirmPassword: e.target.value })} /></div>
              </div>
              <button disabled={savingPassword} className='mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60'>{savingPassword ? 'Updating...' : 'Change password'} <i className='fa-solid fa-lock' /></button>
              <p className='mt-4 text-xs leading-5 text-slate-400'><i className='fa-solid fa-circle-info mr-1' />After changing your password, you will be asked to login again.</p>
            </form>
          </div>
          <section className='mt-6 rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_18px_45px_rgba(79,70,229,0.08)]'><div className='flex flex-wrap items-center justify-between gap-4'><div className='flex items-center gap-3'><span className='flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600'><i className='fa-solid fa-download' /></span><div><h2 className='text-lg font-semibold text-slate-900'>Backup your workspace</h2><p className='text-sm text-slate-500'>Download your tasks, notes, tags, reminders, and progress.</p></div></div><div className='flex gap-2'><button type='button' disabled={exporting} onClick={() => exportTasks('json')} className='rounded-xl border border-primary/20 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/5 disabled:opacity-50'>Export JSON</button><button type='button' disabled={exporting} onClick={() => exportTasks('csv')} className='rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50'>Export CSV</button></div></div></section>
        </div>
      </main>
    </MainLayout>
  );
};

export default Settings;
