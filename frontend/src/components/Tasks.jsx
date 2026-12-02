import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api';
import useFetch from '../hooks/useFetch';
import Loader from './utils/Loader';

const statusConfig = {
  todo: { label: 'To do', className: 'bg-slate-100 text-slate-600', accent: 'border-slate-200' },
  'in-progress': { label: 'In progress', className: 'bg-blue-50 text-blue-600', accent: 'border-blue-200' },
  done: { label: 'Completed', className: 'bg-emerald-50 text-emerald-600', accent: 'border-emerald-200' },
};

const priorityConfig = {
  low: { label: 'Low', className: 'text-slate-500', dot: 'bg-slate-400' },
  medium: { label: 'Medium', className: 'text-amber-600', dot: 'bg-amber-400' },
  high: { label: 'High', className: 'text-rose-600', dot: 'bg-rose-500' },
};

const isOverdue = (task) => task.dueDate && task.status !== 'done' && new Date(task.dueDate) < new Date(new Date().setHours(0, 0, 0, 0));
const dateFormat = { day: '2-digit', month: 'short', year: 'numeric' };
const dateTimeFormat = { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' };

const Tasks = () => {
  const authState = useSelector(state => state.authReducer);
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: 'all', priority: 'all', sort: 'updated' });
  const [view, setView] = useState(() => localStorage.getItem('task-view') || 'list');
  const [selectedIds, setSelectedIds] = useState([]);
  const [draggedTask, setDraggedTask] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [fetchData, { loading }] = useFetch();

  const fetchTasks = useCallback(() => {
    const config = { url: '/tasks', method: 'get', headers: { Authorization: authState.token } };
    fetchData(config, { showSuccessToast: false, showErrorToast: false }).then(data => setTasks(data.tasks || []));
  }, [authState.token, fetchData]);

  useEffect(() => {
    if (authState.isLoggedIn) fetchTasks();
  }, [authState.isLoggedIn, fetchTasks]);

  useEffect(() => {
    const handleShortcut = (event) => {
      const tagName = event.target?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tagName) || event.target?.isContentEditable) return;
      if (event.key.toLowerCase() === 'n') navigate('/tasks/add');
      if (event.key === '/') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [navigate]);

  const celebrate = useCallback(() => {
    setCelebrating(true);
    window.setTimeout(() => setCelebrating(false), 1800);
  }, []);

  const visibleTasks = useMemo(() => {
    const normalizedSearch = filters.search.trim().toLowerCase();
    const filtered = tasks.filter(task => {
      const searchable = [task.title, task.description, task.notes, ...(task.tags || [])].filter(Boolean).join(' ').toLowerCase();
      const matchesSearch = !normalizedSearch || searchable.includes(normalizedSearch);
      const matchesStatus = filters.status === 'all' || (task.status || 'todo') === filters.status;
      const matchesPriority = filters.priority === 'all' || (task.priority || 'medium') === filters.priority;
      return matchesSearch && matchesStatus && matchesPriority;
    });

    return [...filtered].sort((a, b) => {
      if (filters.sort === 'priority') {
        const rank = { high: 3, medium: 2, low: 1 };
        return (rank[b.priority || 'medium'] || 2) - (rank[a.priority || 'medium'] || 2);
      }
      if (filters.sort === 'dueDate') return (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) - (b.dueDate ? new Date(b.dueDate).getTime() : Infinity);
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
  }, [filters, tasks]);

  const stats = useMemo(() => ({
    total: tasks.length,
    done: tasks.filter(task => task.status === 'done').length,
    active: tasks.filter(task => task.status !== 'done').length,
    overdue: tasks.filter(isOverdue).length,
    progress: tasks.length ? Math.round(tasks.reduce((total, task) => total + (task.progress ?? (task.status === 'done' ? 100 : 0)), 0) / tasks.length) : 0,
  }), [tasks]);

  const upcomingReminders = useMemo(() => tasks
    .filter(task => task.reminderAt && task.status !== 'done' && new Date(task.reminderAt) >= new Date())
    .sort((a, b) => new Date(a.reminderAt) - new Date(b.reminderAt))
    .slice(0, 3), [tasks]);

  const boardColumns = ['todo', 'in-progress', 'done'].map(status => ({
    status,
    tasks: visibleTasks.filter(task => (task.status || 'todo') === status),
  }));

  const formatDate = (date) => date ? new Date(date).toLocaleDateString('en-GB', dateFormat) : '';
  const formatDateTime = (date) => date ? new Date(date).toLocaleString('en-GB', dateTimeFormat) : '';

  const updateTaskStatus = async (task, nextStatus) => {
    const hasChecklist = task.checklist?.length > 0;
    const checklist = hasChecklist ? task.checklist.map(item => ({ text: item.text, completed: nextStatus === 'done' })) : undefined;
    const data = { status: nextStatus, progress: nextStatus === 'done' ? 100 : 0 };
    if (checklist) data.checklist = checklist;
    try {
      const response = await api.put(`/tasks/${task._id}`, data, { headers: { Authorization: authState.token } });
      if (nextStatus === 'done' && task.status !== 'done') celebrate();
      toast.success(response.data.msg);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to update task');
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm('Delete this task?')) return;
    const config = { url: `/tasks/${id}`, method: 'delete', headers: { Authorization: authState.token } };
    fetchData(config).then(fetchTasks);
  };

  const toggleSelected = (id) => setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);

  const bulkRequest = async (request) => {
    try {
      await Promise.all(selectedIds.map(id => request(tasks.find(task => task._id === id))));
      setSelectedIds([]);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to complete bulk action');
    }
  };

  const handleBulkComplete = () => {
    const selectedTasks = tasks.filter(task => selectedIds.includes(task._id));
    if (selectedTasks.length > 0) celebrate();
    bulkRequest(task => {
      const data = { status: 'done', progress: 100 };
      if (task.checklist?.length) data.checklist = task.checklist.map(item => ({ text: item.text, completed: true }));
      return api.put(`/tasks/${task._id}`, data, { headers: { Authorization: authState.token } });
    });
  };

  const handleBulkDelete = () => {
    if (!window.confirm(`Delete ${selectedIds.length} selected task(s)?`)) return;
    bulkRequest(task => api.delete(`/tasks/${task._id}`, { headers: { Authorization: authState.token } }));
  };

  const handleBulkPriority = (event) => {
    const priority = event.target.value;
    if (!priority) return;
    bulkRequest(task => api.put(`/tasks/${task._id}`, { priority }, { headers: { Authorization: authState.token } }));
    event.target.value = '';
  };

  const renderTaskCard = (task, index, compact = false) => {
    const status = statusConfig[task.status || 'todo'];
    const priority = priorityConfig[task.priority || 'medium'];
    const overdue = isOverdue(task);
    const taskProgress = task.progress ?? (task.status === 'done' ? 100 : 0);
    const completedSteps = task.checklist?.filter(item => item.completed).length || 0;
    const cardTone = task.status === 'done' ? 'task-card-done' : task.priority === 'high' ? 'task-card-high' : task.priority === 'low' ? 'task-card-low' : 'task-card-medium';
    return (
      <article key={task._id} draggable={view === 'board'} onDragStart={() => setDraggedTask(task)} className={`task-card-3d group relative overflow-hidden rounded-[1.4rem] border p-5 backdrop-blur-xl transition hover:-translate-y-0.5 ${status.accent} ${cardTone} ${compact ? 'p-4' : ''}`}>
        <div className='flex items-start gap-3'>
          <input type='checkbox' checked={selectedIds.includes(task._id)} onChange={() => toggleSelected(task._id)} aria-label={`Select ${task.title || 'task'}`} className='mt-2 h-4 w-4 shrink-0 accent-primary' />
          <button type='button' onClick={() => updateTaskStatus(task, task.status === 'done' ? 'todo' : 'done')} aria-label={task.status === 'done' ? 'Mark task as to do' : 'Mark task as complete'} className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${task.status === 'done' ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent hover:border-primary'}`}><i className='fa-solid fa-check text-xs' /></button>
          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='text-xs font-medium text-slate-400'>Task {String(index + 1).padStart(2, '0')}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${priority.className}`}><span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} />{priority.label} priority</span>
              {task.recurrence && task.recurrence !== 'none' && <span className='rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-600'><i className='fa-solid fa-arrows-rotate mr-1' />{task.recurrence}</span>}
            </div>
            <Link to={`/tasks/${task._id}`} className={`mt-3 block text-lg font-semibold transition hover:text-primary ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{task.title || task.description?.split('\n')[0]}</Link>
            {!compact && <p className={`mt-1 whitespace-pre-wrap text-sm leading-6 ${task.status === 'done' ? 'text-slate-400' : 'text-slate-500'}`}>{task.description}</p>}
            {task.tags?.length > 0 && <div className='mt-3 flex flex-wrap gap-1.5'>{task.tags.map(tag => <span key={tag} className='rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700'>#{tag}</span>)}</div>}
            <div className='mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400'><span className='font-semibold text-slate-500'>Progress {taskProgress}%</span><div className='h-1.5 min-w-20 max-w-40 flex-1 overflow-hidden rounded-full bg-slate-100'><div className='h-full rounded-full bg-gradient-to-r from-primary to-accent' style={{ width: `${taskProgress}%` }} /></div><span><i className='fa-regular fa-image mr-1' />{task.attachments?.length || 0} file{task.attachments?.length === 1 ? '' : 's'}</span>{task.checklist?.length > 0 && <span><i className='fa-solid fa-list-check mr-1' />{completedSteps}/{task.checklist.length}</span>}</div>
            <div className='mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400'>
              {task.dueDate ? <span className={overdue ? 'font-semibold text-rose-600' : ''}><i className='fa-regular fa-calendar mr-1.5' />{overdue ? 'Overdue · ' : 'Due '}{formatDate(task.dueDate)}</span> : <span><i className='fa-regular fa-calendar mr-1.5' />No due date</span>}
              {task.reminderAt && <span className={task.status === 'done' ? '' : 'font-medium text-violet-600'}><i className='fa-regular fa-bell mr-1.5' />Reminder {formatDateTime(task.reminderAt)}</span>}
              {!compact && <span><i className='fa-regular fa-clock mr-1.5' />Updated {formatDate(task.updatedAt || task.createdAt)}</span>}
            </div>
          </div>
          <div className='flex shrink-0 items-center gap-1'>
            <Link to={`/tasks/${task._id}`} aria-label='Open task details' title='Open task details' className='rounded-lg p-2 text-slate-500 transition hover:bg-primary/10 hover:text-primary'><i className='fa-solid fa-pen' /></Link>
            <button type='button' onClick={() => handleDelete(task._id)} aria-label='Delete task' title='Delete task' className='rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600'><i className='fa-solid fa-trash' /></button>
          </div>
        </div>
      </article>
    );
  };

  const hasFilters = filters.search || filters.status !== 'all' || filters.priority !== 'all';

  return (
    <section className='relative space-y-6'>
      {celebrating && <div className='pointer-events-none fixed inset-0 z-[100] overflow-hidden' aria-hidden='true'>{Array.from({ length: 36 }, (_, index) => <span key={index} className='confetti-piece' style={{ left: `${(index * 37) % 100}%`, backgroundColor: ['#635BFF', '#14B8A6', '#F59E0B', '#F43F5E', '#38BDF8'][index % 5], animationDelay: `${(index % 8) * 45}ms` }} />)}</div>}
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-5'>
        <div className='stat-card stat-card-all relative overflow-hidden rounded-[1.4rem] p-5 text-white'><div className='absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl' /><p className='stat-label relative text-sm'>All tasks</p><p className='stat-value relative mt-2 text-3xl font-semibold'>{stats.total}</p><p className='stat-muted relative mt-1 text-xs'>Everything in your workspace</p></div>
        <div className='stat-card stat-card-progress relative overflow-hidden rounded-[1.4rem] p-5 text-white'><div className='absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl' /><p className='stat-label relative text-sm'>In progress</p><p className='stat-value relative mt-2 text-3xl font-semibold'>{stats.active}</p><p className='stat-muted relative mt-1 text-xs'>Keep the momentum going</p></div>
        <div className='stat-card stat-card-completed relative overflow-hidden rounded-[1.4rem] p-5 text-white'><div className='absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl' /><p className='stat-label relative text-sm'>Completed</p><p className='stat-value relative mt-2 text-3xl font-semibold'>{stats.done}</p><p className='stat-muted relative mt-1 text-xs'>Nice work so far</p></div>
        <div className='stat-card stat-card-overdue relative overflow-hidden rounded-[1.4rem] p-5 text-white'><div className='absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl' /><p className='stat-label relative text-sm'>Overdue</p><p className='stat-value relative mt-2 text-3xl font-semibold'>{stats.overdue}</p><p className='stat-muted relative mt-1 text-xs'>Needs your attention</p></div>
        <div className='stat-card stat-card-overall relative overflow-hidden rounded-[1.4rem] p-5 text-white'><div className='absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl' /><p className='stat-label relative text-sm'>Overall progress</p><p className='stat-value relative mt-2 text-3xl font-semibold'>{stats.progress}%</p><div className='relative mt-3 h-2 overflow-hidden rounded-full bg-white/30'><div className='h-full rounded-full bg-white transition-all' style={{ width: `${stats.progress}%` }} /></div><p className='stat-muted relative mt-2 text-xs'>Across all tasks</p></div>
      </div>

      <div className='surface-3d rounded-[1.4rem] border border-indigo-100 bg-white/85 p-4 backdrop-blur-xl'>
        <div className='flex flex-col gap-3 xl:flex-row'>
          <label className='relative flex-1'><i className='fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400' /><input ref={searchRef} value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} placeholder='Search tasks, notes, or tags...  /' className='w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10' /></label>
          <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })} className='rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary'><option value='all'>All statuses</option><option value='todo'>To do</option><option value='in-progress'>In progress</option><option value='done'>Completed</option></select>
          <select value={filters.priority} onChange={e => setFilters({ ...filters, priority: e.target.value })} className='rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary'><option value='all'>All priorities</option><option value='high'>High priority</option><option value='medium'>Medium priority</option><option value='low'>Low priority</option></select>
          <select value={filters.sort} onChange={e => setFilters({ ...filters, sort: e.target.value })} className='rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary'><option value='updated'>Recently updated</option><option value='dueDate'>Due date</option><option value='priority'>Priority</option></select>
          <div className='flex rounded-xl border border-slate-200 bg-slate-50 p-1'><button type='button' onClick={() => { setView('list'); localStorage.setItem('task-view', 'list'); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${view === 'list' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}><i className='fa-solid fa-list mr-1.5' />List</button><button type='button' onClick={() => { setView('board'); localStorage.setItem('task-view', 'board'); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${view === 'board' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}><i className='fa-solid fa-table-columns mr-1.5' />Board</button></div>
        </div>
        <p className='mt-3 text-xs text-slate-400'>Shortcuts: press <kbd className='rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600'>N</kbd> for a new task or <kbd className='rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600'>/</kbd> to search.</p>
      </div>

      {upcomingReminders.length > 0 && <div className='rounded-[1.4rem] border border-violet-100 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-5 shadow-[0_14px_35px_rgba(99,91,255,0.10)]'><div className='flex items-center gap-3'><span className='flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary'><i className='fa-regular fa-bell' /></span><div><h2 className='font-semibold text-slate-800'>Upcoming reminders</h2><p className='text-xs text-slate-500'>Your next focused moments</p></div></div><div className='mt-4 grid gap-3 md:grid-cols-3'>{upcomingReminders.map(task => <Link key={task._id} to={`/tasks/${task._id}`} className='rounded-xl border border-white bg-white/80 p-3 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md'><p className='truncate text-sm font-semibold text-slate-700'>{task.title || task.description?.split('\n')[0]}</p><p className='mt-1 text-xs font-medium text-primary'><i className='fa-regular fa-clock mr-1.5' />{formatDateTime(task.reminderAt)}</p></Link>)}</div></div>}

      {loading ? <Loader /> : visibleTasks.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-indigo-200 bg-white px-6 py-16 text-center shadow-sm'><div className='mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-2xl text-primary'><i className={`fa-solid ${hasFilters ? 'fa-filter-circle-xmark' : 'fa-clipboard-list'}`} /></div><h2 className='mt-5 text-xl font-semibold text-slate-900'>{hasFilters ? 'No tasks match these filters' : 'Your task list is ready'}</h2><p className='mx-auto mt-2 max-w-md text-slate-500'>{hasFilters ? 'Clear a filter or change your search to see more tasks.' : 'Add your first task and turn your plan into progress.'}</p>{hasFilters ? <button type='button' onClick={() => setFilters({ search: '', status: 'all', priority: 'all', sort: 'updated' })} className='mt-6 rounded-xl border border-primary/20 px-5 py-3 font-semibold text-primary hover:bg-primary/5'>Clear filters</button> : <Link to='/tasks/add' className='mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-dark'><i className='fa-solid fa-plus' /> Add your first task</Link>}</div>
      ) : view === 'board' ? (
        <div className='grid gap-4 lg:grid-cols-3'>{boardColumns.map(column => { const config = statusConfig[column.status]; return <section key={column.status} onDragOver={event => event.preventDefault()} onDrop={() => { if (draggedTask) updateTaskStatus(draggedTask, column.status); setDraggedTask(null); }} className={`min-h-[18rem] rounded-[1.4rem] border bg-slate-50/70 p-4 ${config.accent}`}><div className='mb-4 flex items-center justify-between'><h2 className='font-semibold text-slate-800'>{config.label}</h2><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${config.className}`}>{column.tasks.length}</span></div><div className='space-y-3'>{column.tasks.length ? column.tasks.map((task, index) => renderTaskCard(task, index, true)) : <div className='rounded-xl border border-dashed border-slate-200 bg-white/70 p-8 text-center text-xs text-slate-400'>Drop a task here</div>}</div></section> })}</div>
      ) : (
        <div className='space-y-3'>{visibleTasks.map((task, index) => renderTaskCard(task, index))}</div>
      )}

      {selectedIds.length > 0 && <div className='fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-slate-950 p-3 text-white shadow-2xl'><span className='px-2 text-sm font-semibold'>{selectedIds.length} selected</span><button type='button' onClick={handleBulkComplete} className='rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold hover:bg-emerald-600'><i className='fa-solid fa-check mr-1.5' />Complete</button><select defaultValue='' onChange={handleBulkPriority} className='rounded-lg border-0 bg-white px-3 py-2 text-xs font-semibold text-slate-700'><option value='' disabled>Change priority</option><option value='high'>High priority</option><option value='medium'>Medium priority</option><option value='low'>Low priority</option></select><button type='button' onClick={handleBulkDelete} className='rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold hover:bg-rose-600'><i className='fa-solid fa-trash mr-1.5' />Delete</button><button type='button' onClick={() => setSelectedIds([])} className='rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10'>Cancel</button></div>}
    </section>
  );
};

export default Tasks;
