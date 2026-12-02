import React, { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import api from '../api';

const formatReminder = value => new Date(value).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' });

const NotificationBell = () => {
  const authState = useSelector(state => state.authReducer);
  const [reminders, setReminders] = useState([]);
  const [open, setOpen] = useState(false);

  const fetchReminders = useCallback(async () => {
    if (!authState.isLoggedIn || !authState.token) return;
    try {
      const { data } = await api.get('/tasks', { headers: { Authorization: authState.token } });
      const limit = Date.now() + (24 * 60 * 60 * 1000);
      setReminders((data.tasks || []).filter(task => task.reminderAt && task.status !== 'done' && new Date(task.reminderAt).getTime() <= limit).sort((a, b) => new Date(a.reminderAt) - new Date(b.reminderAt)).slice(0, 6));
    } catch (_error) {
      setReminders([]);
    }
  }, [authState.isLoggedIn, authState.token]);

  useEffect(() => {
    fetchReminders();
    const interval = window.setInterval(fetchReminders, 60 * 1000);
    return () => window.clearInterval(interval);
  }, [fetchReminders]);

  if (!authState.isLoggedIn) return null;

  return (
    <li className='relative list-none'>
      <button type='button' onClick={() => setOpen(current => !current)} aria-label='Open notifications' title='Notifications' className='relative rounded-xl px-3 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800'>
        <i className='fa-regular fa-bell' />
        {reminders.length > 0 && <span className='absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white'>{reminders.length}</span>}
      </button>
      {open && <div className='absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-3 text-left normal-case shadow-2xl dark:border-slate-700 dark:bg-slate-900'><div className='flex items-center justify-between px-2 py-1'><h3 className='font-semibold text-slate-800 dark:text-white'>Notifications</h3><button type='button' onClick={() => setOpen(false)} className='text-xs text-slate-400 hover:text-primary'>Close</button></div>{reminders.length > 0 ? <div className='mt-2 space-y-2'>{reminders.map(task => <Link key={task._id} to={`/tasks/${task._id}`} onClick={() => setOpen(false)} className='block rounded-xl border border-violet-100 bg-violet-50/60 p-3 transition hover:border-primary/40 dark:border-slate-700 dark:bg-slate-800'><p className='truncate text-sm font-semibold text-slate-700 dark:text-slate-100'>{task.title || task.description?.split('\n')[0]}</p><p className='mt-1 text-xs text-primary'><i className='fa-regular fa-clock mr-1.5' />{formatReminder(task.reminderAt)}</p></Link>)}</div> : <p className='px-2 py-6 text-center text-sm text-slate-400'>No reminders in the next 24 hours.</p>}</div>}
    </li>
  );
};

export default NotificationBell;
