import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api';
import { Textarea } from '../components/utils/Input';
import Loader from '../components/utils/Loader';
import useFetch from '../hooks/useFetch';
import MainLayout from '../layouts/MainLayout';
import validateManyFields from '../validations';

const formatDateForInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const year = date.getUTCFullYear();
  return Number.isNaN(date.getTime()) || year < 1900 || year > 9999 ? '' : date.toISOString().slice(0, 10);
};
const formatDateTimeForInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const formatBytes = (bytes = 0) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_UPLOAD_FILES = 200;

const taskSuggestions = [
  { icon: 'fa-calendar-check', title: 'Plan tomorrow', description: "Plan tomorrow's top 3 priorities", priority: 'high' },
  { icon: 'fa-envelope-open-text', title: 'Inbox zero', description: 'Review and reply to important emails', priority: 'medium' },
  { icon: 'fa-rocket', title: 'Move a project forward', description: 'Finish the next milestone for my current project', priority: 'high' },
  { icon: 'fa-heart-pulse', title: 'Take care of yourself', description: 'Take a 30-minute walk or workout break', priority: 'low' },
  { icon: 'fa-receipt', title: 'Stay on top of life', description: 'Pay monthly bills and review subscriptions', priority: 'high' },
  { icon: 'fa-book-open', title: 'Learn something', description: 'Spend 30 minutes learning a useful new skill', priority: 'medium' },
];

const Task = () => {
  const authState = useSelector(state => state.authReducer);
  const navigate = useNavigate();
  const [fetchData, { loading }] = useFetch();
  const { taskId } = useParams();
  const mode = taskId === undefined ? 'add' : 'update';
  const [task, setTask] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', notes: '', checklist: [], tags: [], status: 'todo', priority: 'medium', dueDate: '', reminderAt: '', recurrence: 'none', progress: 0 });
  const [tagInput, setTagInput] = useState('');
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    document.title = mode === 'add' ? 'Add task' : 'Task details';
  }, [mode]);

  useEffect(() => {
    if (mode !== 'update') return;
    const config = { url: `/tasks/${taskId}`, method: 'get', headers: { Authorization: authState.token } };
    fetchData(config, { showSuccessToast: false }).then((data) => {
      setTask(data.task);
      setAttachments(data.task.attachments || []);
      setFormData({
        title: data.task.title || data.task.description?.split('\n')[0]?.slice(0, 100) || '',
        description: data.task.description || '',
        notes: data.task.notes || '',
        checklist: data.task.checklist || [],
        tags: data.task.tags || [],
        status: data.task.status || 'todo',
        priority: data.task.priority || 'medium',
        dueDate: formatDateForInput(data.task.dueDate),
        reminderAt: formatDateTimeForInput(data.task.reminderAt),
        recurrence: data.task.recurrence || 'none',
        progress: data.task.progress || 0,
      });
    });
  }, [mode, authState.token, taskId, fetchData]);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(current => ({ ...current, [name]: name === 'progress' ? Number(value) : value, ...(name === 'status' && value === 'done' ? { progress: 100 } : {}) }));
  };

  const handleReset = () => {
    if (!task) return;
    setFormData({
      title: task.title || task.description?.split('\n')[0]?.slice(0, 100) || '',
      description: task.description || '',
      notes: task.notes || '',
      checklist: task.checklist || [],
      tags: task.tags || [],
      status: task.status || 'todo',
      priority: task.priority || 'medium',
      dueDate: formatDateForInput(task.dueDate),
      reminderAt: formatDateTimeForInput(task.reminderAt),
      recurrence: task.recurrence || 'none',
      progress: task.progress || 0,
    });
    setAttachments(task.attachments || []);
    setSelectedFiles([]);
    setTagInput('');
    setUploading(false);
    setFormErrors({});
  };

  const handleFileSelection = (fileList) => {
    const files = Array.from(fileList || []);
    const totalSize = files.reduce((total, file) => total + file.size, 0);

    if (files.length > MAX_UPLOAD_FILES) {
      setSelectedFiles([]);
      toast.error(`Choose a folder with ${MAX_UPLOAD_FILES} files or fewer`);
      return;
    }

    if (totalSize > MAX_UPLOAD_BYTES) {
      setSelectedFiles([]);
      toast.error('Selected files/folder must be 10 MB or smaller');
      return;
    }

    setSelectedFiles(files);
  };

  const enableNotifications = async () => {
    if (!('Notification' in window)) {
      toast.info('This browser does not support notifications. In-app reminders will still work.');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') toast.success('Browser reminders enabled');
    else toast.info('Browser permission was not enabled. In-app reminders will still work.');
  };

  const addChecklistItem = () => {
    setFormData(current => ({ ...current, checklist: [...current.checklist, { text: '', completed: false }] }));
  };

  const updateChecklistItem = (index, changes) => {
    setFormData(current => {
      const checklist = current.checklist.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item);
      const completedCount = checklist.filter(item => item.completed && item.text.trim()).length;
      const activeItems = checklist.filter(item => item.text.trim()).length;
      const progress = activeItems ? Math.round((completedCount / activeItems) * 100) : current.progress;
      return { ...current, checklist, ...(activeItems ? { progress, status: progress === 100 ? 'done' : 'in-progress' } : {}) };
    });
  };

  const removeChecklistItem = (index) => {
    setFormData(current => {
      const checklist = current.checklist.filter((_item, itemIndex) => itemIndex !== index);
      const activeItems = checklist.filter(item => item.text.trim());
      const progress = activeItems.length ? Math.round((activeItems.filter(item => item.completed).length / activeItems.length) * 100) : current.progress;
      return { ...current, checklist, ...(activeItems.length ? { progress, status: progress === 100 ? 'done' : 'in-progress' } : {}) };
    });
  };

  const addTag = () => {
    const tag = tagInput.trim().replace(/^#/, '');
    if (!tag || formData.tags.includes(tag) || formData.tags.length >= 10) return;
    setFormData(current => ({ ...current, tags: [...current.tags, tag] }));
    setTagInput('');
  };

  const removeTag = (tag) => setFormData(current => ({ ...current, tags: current.tags.filter(item => item !== tag) }));

  const uploadFiles = async (id, files) => {
    if (!files.length) return;
    const payload = new FormData();
    const relativePaths = files.map(file => file.webkitRelativePath || file.name);
    files.forEach(file => payload.append('files', file));
    payload.append('relativePaths', JSON.stringify(relativePaths));
    setUploading(true);
    try {
      const { data } = await api.post(`/tasks/${id}/attachments`, payload, { headers: { Authorization: authState.token } });
      setTask(data.task);
      setAttachments(data.attachments || []);
      setSelectedFiles([]);
      toast.success(data.msg);
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to upload files');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errors = validateManyFields('task', { description: formData.description });
    setFormErrors({});
    if (errors.length > 0) {
      setFormErrors(errors.reduce((total, ob) => ({ ...total, [ob.field]: ob.err }), {}));
      return;
    }

    if (formData.reminderAt && 'Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }

    const config = {
      url: mode === 'add' ? '/tasks' : `/tasks/${taskId}`,
      method: mode === 'add' ? 'post' : 'put',
      data: { ...formData, checklist: formData.checklist.filter(item => item.text.trim()), tags: formData.tags, reminderAt: formData.reminderAt ? new Date(formData.reminderAt).toISOString() : null },
      headers: { Authorization: authState.token },
    };
    fetchData(config).then(async (data) => {
      const savedTaskId = data.task?._id || taskId;
      if (selectedFiles.length && savedTaskId) await uploadFiles(savedTaskId, selectedFiles);
      navigate('/');
    });
  };

  const handleDeleteAttachment = async (attachmentId) => {
    if (!window.confirm('Remove this attachment?')) return;
    try {
      const { data } = await api.delete(`/tasks/${taskId}/attachments/${attachmentId}`, { headers: { Authorization: authState.token } });
      setTask(data.task);
      setAttachments(data.task?.attachments || []);
      toast.success(data.msg);
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to remove attachment');
    }
  };

  const fieldError = (field) => <p className={`mt-2 text-sm text-rose-600 ${formErrors[field] ? 'block' : 'hidden'}`}><i className='mr-2 fa-solid fa-circle-exclamation' />{formErrors[field]}</p>;

  return (
    <MainLayout>
      <main className='mx-auto max-w-6xl px-6 py-10 lg:px-12'>
        <form onSubmit={handleSubmit} className='overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl'>
          <div className='task-hero bg-gradient-to-br from-slate-950 via-indigo-950 to-primary px-8 py-8 text-white sm:px-10'>
            <p className='text-xs font-semibold uppercase tracking-[0.2em] text-indigo-100'>Your workspace</p>
            <h1 className='mt-3 text-3xl font-semibold'>{mode === 'add' ? 'Create a task' : 'Task details'}</h1>
            <p className='mt-2 text-slate-200'>Track the work, the progress, and every file connected to it.</p>
          </div>

          {loading ? <Loader /> : (
            <div className='grid gap-8 p-8 sm:p-10 lg:grid-cols-[1.15fr_0.85fr]'>
              <div className='space-y-6'>
                <div>
                  <label htmlFor='title' className='text-sm font-semibold text-slate-700'>Task name</label>
                  <input id='title' name='title' type='text' value={formData.title} placeholder='e.g. Prepare the launch plan' onChange={handleChange} className='mt-2 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10' />
                </div>
                <div>
                  <label htmlFor='description' className='text-sm font-semibold text-slate-700'>What needs to get done?</label>
                  <Textarea name='description' id='description' value={formData.description} placeholder='Describe the task and the outcome you want...' onChange={handleChange} className='min-h-[210px]' />
                  <div className='mt-2 flex justify-between text-xs text-slate-400'><span>Keep it clear and actionable</span><span>{formData.description.length}/500</span></div>
                  {fieldError('description')}
                </div>
                <div>
                  <div className='flex items-center justify-between gap-3'><label htmlFor='notes' className='text-sm font-semibold text-slate-700'><i className='fa-regular fa-note-sticky mr-2 text-primary' />Notes</label><span className='text-xs text-slate-400'>{formData.notes.length}/5000</span></div>
                  <textarea id='notes' name='notes' value={formData.notes} maxLength='5000' placeholder='Add links, ideas, meeting notes, or anything useful for this task...' onChange={handleChange} className='mt-2 block min-h-[150px] w-full resize-y rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition hover:border-slate-200 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10' />
                </div>
                <div className='rounded-2xl border border-slate-200 bg-slate-50/80 p-5'>
                  <div className='flex items-center justify-between gap-3'><div><h2 className='font-semibold text-slate-800'><i className='fa-solid fa-list-check mr-2 text-primary' />Checklist / subtasks</h2><p className='mt-1 text-xs text-slate-500'>Break this task into small steps.</p></div><button type='button' onClick={addChecklistItem} disabled={formData.checklist.length >= 50} className='rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50'><i className='fa-solid fa-plus mr-1.5' />Add step</button></div>
                  {formData.checklist.length > 0 ? <div className='mt-4 space-y-2'>{formData.checklist.map((item, index) => <div key={`checklist-${index}`} className='flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2'><input type='checkbox' checked={item.completed} onChange={e => updateChecklistItem(index, { completed: e.target.checked })} className='ml-1 h-4 w-4 accent-primary' aria-label={`Complete checklist item ${index + 1}`} /><input type='text' value={item.text} maxLength='200' placeholder={`Step ${index + 1}`} onChange={e => updateChecklistItem(index, { text: e.target.value })} className={`min-w-0 flex-1 border-0 bg-transparent px-2 py-2 text-sm text-slate-700 outline-none ${item.completed ? 'line-through text-slate-400' : ''}`} /><button type='button' onClick={() => removeChecklistItem(index)} className='rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600' aria-label={`Remove checklist item ${index + 1}`}><i className='fa-solid fa-xmark' /></button></div>)}</div> : <div className='mt-4 rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-400'>No checklist steps yet. Add one when the task has multiple parts.</div>}
                  {formData.checklist.length > 0 && <p className='mt-3 text-xs text-slate-500'>{formData.checklist.filter(item => item.completed).length} of {formData.checklist.length} steps completed</p>}
                </div>
                <div className='rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5'>
                  <div className='flex items-center justify-between gap-3'><div><h2 className='font-semibold text-slate-800'><i className='fa-solid fa-tags mr-2 text-amber-500' />Tags / categories</h2><p className='mt-1 text-xs text-slate-500'>Use labels like coding, study, or personal.</p></div><span className='text-xs text-slate-400'>{formData.tags.length}/10</span></div>
                  <div className='mt-3 flex gap-2'><input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} placeholder='Add a tag' className='min-w-0 flex-1 rounded-xl border border-amber-100 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-400/10' /><button type='button' onClick={addTag} className='rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600'>Add</button></div>
                  {formData.tags.length > 0 && <div className='mt-3 flex flex-wrap gap-2'>{formData.tags.map(tag => <button key={tag} type='button' onClick={() => removeTag(tag)} className='rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-amber-700 shadow-sm ring-1 ring-amber-100 hover:bg-amber-50'>#{tag} <i className='fa-solid fa-xmark ml-1.5 text-[10px]' /></button>)}</div>}
                </div>
                <div className='rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-teal-50 p-5'>
                  <div className='flex items-center gap-3'><span className='flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-400 text-white shadow-lg shadow-primary/20'><i className='fa-solid fa-wand-magic-sparkles' /></span><div><h2 className='font-semibold text-slate-900'>Need an idea?</h2><p className='text-xs text-slate-500'>Click a prompt to draft a useful task</p></div></div>
                  <div className='mt-4 grid gap-2 sm:grid-cols-2'>
                    {taskSuggestions.map((suggestion) => (
                      <button type='button' key={suggestion.title} onClick={() => { setFormData(current => ({ ...current, title: suggestion.title, description: suggestion.description, priority: suggestion.priority })); setFormErrors({}); }} className='group flex items-center gap-3 rounded-xl border border-white/80 bg-white/75 p-3 text-left transition hover:-translate-y-0.5 hover:border-primary/30 hover:bg-white hover:shadow-md'>
                        <i className={`fa-solid ${suggestion.icon} w-5 text-center text-primary`} /><span className='min-w-0 flex-1'><span className='block text-sm font-semibold text-slate-700'>{suggestion.title}</span><span className='block truncate text-xs text-slate-400'>{suggestion.description}</span></span><i className='fa-solid fa-arrow-right text-xs text-slate-300 transition group-hover:translate-x-1 group-hover:text-primary' />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className='space-y-5'>
                <div>
                  <div className='flex items-center justify-between'><label htmlFor='progress' className='text-sm font-semibold text-slate-700'>Progress</label><span className='rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary'>{formData.progress}%</span></div>
                  <input id='progress' name='progress' type='range' min='0' max='100' step='5' value={formData.progress} disabled={formData.checklist.some(item => item.text.trim())} onChange={handleChange} className='mt-4 w-full accent-primary disabled:cursor-not-allowed disabled:opacity-50' />
                  <div className='mt-2 h-2 overflow-hidden rounded-full bg-slate-100'><div className='h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all' style={{ width: `${formData.progress}%` }} /></div>
                  <p className='mt-2 text-xs text-slate-400'>{formData.checklist.some(item => item.text.trim()) ? 'Auto-calculated from completed checklist steps' : `${100 - formData.progress}% remaining`}</p>
                </div>
                <div><label htmlFor='status' className='text-sm font-semibold text-slate-700'>Status</label><select id='status' name='status' value={formData.status} onChange={handleChange} className='mt-2 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10'><option value='todo'>To do</option><option value='in-progress'>In progress</option><option value='done'>Completed</option></select></div>
                <div><label htmlFor='priority' className='text-sm font-semibold text-slate-700'>Priority</label><select id='priority' name='priority' value={formData.priority} onChange={handleChange} className='mt-2 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10'><option value='high'>High priority</option><option value='medium'>Medium priority</option><option value='low'>Low priority</option></select></div>
                <div><label htmlFor='dueDate' className='text-sm font-semibold text-slate-700'>Due date <span className='font-normal text-slate-400'>(optional)</span></label><input id='dueDate' name='dueDate' type='date' min='1900-01-01' max='9999-12-31' value={formData.dueDate} onChange={handleChange} className='mt-2 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10' /></div>
                <div><label htmlFor='recurrence' className='text-sm font-semibold text-slate-700'><i className='fa-solid fa-arrows-rotate mr-2 text-primary' />Repeat task</label><select id='recurrence' name='recurrence' value={formData.recurrence} onChange={handleChange} className='mt-2 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10'><option value='none'>Does not repeat</option><option value='daily'>Every day</option><option value='weekly'>Every week</option><option value='monthly'>Every month</option></select><p className='mt-2 text-xs text-slate-400'>When completed, the next task is created automatically.</p></div>
                <div className='rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50 p-4'><div className='flex items-center justify-between gap-3'><label htmlFor='reminderAt' className='text-sm font-semibold text-slate-700'><i className='fa-regular fa-bell mr-2 text-primary' />Reminder <span className='font-normal text-slate-400'>(optional)</span></label>{formData.reminderAt && <button type='button' onClick={() => setFormData(current => ({ ...current, reminderAt: '' }))} className='text-xs font-semibold text-slate-400 hover:text-rose-600'>Clear</button>}</div><input id='reminderAt' name='reminderAt' type='datetime-local' value={formData.reminderAt} onChange={handleChange} className='mt-2 block w-full rounded-xl border-2 border-violet-100 bg-white px-4 py-3 text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10' /><div className='mt-3 flex flex-wrap items-center justify-between gap-2'><p className='text-xs leading-5 text-slate-500'>Get an alert when it is time to work on this task.</p><button type='button' onClick={enableNotifications} className='rounded-lg border border-primary/20 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/5'><i className='fa-regular fa-bell mr-1.5' />Enable alerts</button></div></div>
                <div className='rounded-2xl bg-primary/5 p-4 text-sm text-slate-600'><i className='fa-solid fa-lightbulb mr-2 text-primary' />Set progress as you work. At 100%, the task can be marked completed.</div>
              </div>

              <div className='space-y-5 border-t border-slate-100 pt-7 lg:col-span-2'>
                <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-end'><div><h2 className='text-lg font-semibold text-slate-900'>Files and photos</h2><p className='mt-1 text-sm text-slate-500'>Choose files or a complete folder. Total limit: 10 MB and 200 files.</p></div><div className='flex flex-wrap gap-2'><label className='inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary/10'><i className='fa-solid fa-paperclip' /> Choose files<input type='file' multiple accept='image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip' className='hidden' onChange={e => { handleFileSelection(e.target.files); e.target.value = ''; }} /></label><label className='inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-md shadow-primary/20 transition hover:bg-primary-dark'><i className='fa-solid fa-folder-open' /> Choose folder<input type='file' webkitdirectory='true' directory='' multiple className='hidden' onChange={e => { handleFileSelection(e.target.files); e.target.value = ''; }} /></label></div></div>
                {selectedFiles.length > 0 && <div className='rounded-xl bg-indigo-50 p-4 text-sm text-indigo-700'><p className='font-semibold'>{selectedFiles.length} file(s) selected · {formatBytes(selectedFiles.reduce((total, file) => total + file.size, 0))}</p><div className='mt-2 flex max-h-28 flex-wrap gap-2 overflow-y-auto'>{selectedFiles.map(file => <span key={`${file.webkitRelativePath || file.name}-${file.size}`} className='rounded-lg bg-white px-3 py-1.5 text-xs'>{file.webkitRelativePath || file.name}</span>)}</div>{mode === 'update' && <button type='button' disabled={uploading} onClick={() => uploadFiles(taskId, selectedFiles)} className='mt-3 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white'>{uploading ? 'Uploading...' : 'Upload selected files'}</button>}</div>}
                {attachments.length > 0 ? <div className='grid gap-3 sm:grid-cols-2'>{attachments.map(file => <div key={file._id || file.filename} className='flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3'><div className='flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-primary'>{file.mimeType?.startsWith('image/') ? <img src={file.url} alt={file.originalName} className='h-full w-full object-cover' /> : <i className='fa-solid fa-file-lines text-xl' />}</div><div className='min-w-0 flex-1'><a href={file.url} target='_blank' rel='noreferrer' className='block truncate text-sm font-semibold text-slate-700 hover:text-primary' title={file.relativePath || file.originalName}>{file.relativePath || file.originalName}</a><span className='text-xs text-slate-400'>{formatBytes(file.size)}</span></div><button type='button' onClick={() => handleDeleteAttachment(file._id || file.filename)} className='rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600' aria-label='Remove attachment'><i className='fa-solid fa-trash' /></button></div>)}</div> : <div className='rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-400'><i className='fa-regular fa-images mr-2' />No files attached yet</div>}
              </div>

              <div className='flex flex-wrap gap-3 border-t border-slate-100 pt-6 lg:col-span-2'>
                <button type='submit' className='inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-indigo-500 px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5'><i className='fa-solid fa-check' />{mode === 'add' ? 'Create task' : 'Save changes'}</button>
                <button type='button' className='rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-50' onClick={() => navigate('/')}>Cancel</button>
                {mode === 'update' && <button type='button' className='rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-50' onClick={handleReset}>Reset</button>}
              </div>
            </div>
          )}
        </form>
      </main>
    </MainLayout>
  );
};

export default Task;
