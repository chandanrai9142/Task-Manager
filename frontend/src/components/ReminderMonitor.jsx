import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../api';

const CHECK_INTERVAL = 30 * 1000;

const ReminderMonitor = () => {
  const authState = useSelector(state => state.authReducer);

  useEffect(() => {
    if (!authState.isLoggedIn || !authState.token) return undefined;

    let active = true;
    const checkReminders = async () => {
      try {
        const { data } = await api.get('/tasks', { headers: { Authorization: authState.token } });
        if (!active) return;

        const now = Date.now();
        (data.tasks || [])
          .filter(task => task.reminderAt && task.status !== 'done' && new Date(task.reminderAt).getTime() <= now)
          .forEach(task => {
            const reminderKey = `task-reminder:${task._id}:${task.reminderAt}`;
            if (localStorage.getItem(reminderKey)) return;

            const taskName = task.title || task.description?.split('\n')[0] || 'your task';
            toast.info(`Reminder: ${taskName}`, { autoClose: 10000 });
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Task Manager reminder', { body: taskName, tag: reminderKey });
            }
            localStorage.setItem(reminderKey, 'sent');
          });
      } catch (_error) {
        // The dashboard still works if a background reminder check fails.
      }
    };

    checkReminders();
    const interval = window.setInterval(checkReminders, CHECK_INTERVAL);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [authState.isLoggedIn, authState.token]);

  return null;
};

export default ReminderMonitor;
