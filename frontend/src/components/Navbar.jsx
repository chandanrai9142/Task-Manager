import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { logout } from '../redux/actions/authActions';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const authState = useSelector(state => state.authReducer);
  const dispatch = useDispatch();
  const [isNavbarOpen, setIsNavbarOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleNavbar = () => setIsNavbarOpen(current => !current);
  const handleLogoutClick = () => dispatch(logout());
  const themeLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  const ThemeButton = () => (
    <button type='button' onClick={() => setIsDark(current => !current)} aria-label={themeLabel} title={themeLabel} className='rounded-xl px-3 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800'>
      <i className={`fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}`} />
    </button>
  );

  const NavigationLinks = ({ mobile = false }) => (
    <>
      {authState.isLoggedIn && authState.user.role === 'admin' && <li><Link to='/admin' onClick={() => mobile && setIsNavbarOpen(false)} className='block rounded-xl px-3 py-2 text-violet-600 transition hover:bg-violet-50'><i className='fa-solid fa-crown mr-2' />Admin</Link></li>}
      {authState.isLoggedIn && <li><Link to='/settings' onClick={() => mobile && setIsNavbarOpen(false)} className='block rounded-xl px-3 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800'><i className='fa-solid fa-gear mr-2' />Settings</Link></li>}
      <NotificationBell />
      <li><ThemeButton /></li>
      {authState.isLoggedIn ? <li><button type='button' className='rounded-xl px-3 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800' onClick={handleLogoutClick}>Logout</button></li> : <li><Link to='/login' onClick={() => mobile && setIsNavbarOpen(false)} className='block rounded-xl bg-gradient-to-r from-primary to-indigo-500 px-4 py-2 text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5'>Login</Link></li>}
    </>
  );

  return (
    <header className='navbar-3d sticky top-0 z-40 flex items-center justify-between p-4 backdrop-blur-xl'>
      <h2 className='cursor-pointer font-semibold uppercase tracking-tight text-slate-900 dark:text-white'>
        <Link to='/' className='inline-flex items-center gap-2'><span className='flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-400 text-sm text-white shadow-lg shadow-primary/25'><i className='fa-solid fa-check-double' /></span>Task Manager</Link>
      </h2>
      <ul className='hidden items-center gap-2 uppercase font-medium md:flex'><NavigationLinks /></ul>
      <button type='button' className='rounded-xl px-3 py-2 text-slate-600 transition hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800' onClick={toggleNavbar} aria-label='Open navigation'><i className='fa-solid fa-bars' /></button>

      <div className={`fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-white p-6 shadow-2xl transition dark:bg-slate-950 ${isNavbarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className='flex justify-end'><button type='button' className='rounded-xl px-3 py-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800' onClick={toggleNavbar} aria-label='Close navigation'><i className='fa-solid fa-xmark' /></button></div>
        <ul className='mt-8 flex flex-col gap-3 text-center uppercase font-medium'><NavigationLinks mobile /></ul>
      </div>
    </header>
  )
}

export default Navbar
