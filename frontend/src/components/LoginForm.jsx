import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom';
import validateManyFields from '../validations';
import Input from './utils/Input';
import { useDispatch, useSelector } from "react-redux";
import { postLoginData } from '../redux/actions/authActions';
import Loader from './utils/Loader';
import { useEffect } from 'react';

const LoginForm = ({ redirectUrl }) => {

  const [formErrors, setFormErrors] = useState({});
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const navigate = useNavigate();

  const authState = useSelector(state => state.authReducer);
  const { loading, isLoggedIn } = authState;
  const dispatch = useDispatch();


  useEffect(() => {
    if (isLoggedIn) {
      navigate(redirectUrl || "/");
    }
  }, [authState, redirectUrl, isLoggedIn, navigate]);



  const handleChange = e => {
    setFormData({
      ...formData, [e.target.name]: e.target.value
    });
  }

  const handleSubmit = e => {
    e.preventDefault();
    const errors = validateManyFields("login", formData);
    setFormErrors({});
    if (errors.length > 0) {
      setFormErrors(errors.reduce((total, ob) => ({ ...total, [ob.field]: ob.err }), {}));
      return;
    }
    dispatch(postLoginData(formData.email, formData.password));
  }



  const fieldError = (field) => (
    <p className={`mt-1 text-pink-600 text-sm ${formErrors[field] ? "block" : "hidden"}`}>
      <i className='mr-2 fa-solid fa-circle-exclamation'></i>
      {formErrors[field]}
    </p>
  )

  return (
    <form onSubmit={handleSubmit} className='mx-auto my-10 grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[0.85fr_1.15fr]'>
      <div className='relative hidden overflow-hidden bg-primary p-10 text-white lg:flex lg:flex-col lg:justify-between'>
        <div className='absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-white/20 blur-3xl' />
        <div className='relative'>
          <span className='text-sm font-semibold uppercase tracking-[0.2em]'><i className='fa-solid fa-layer-group mr-2' />Task Manager</span>
          <h2 className='mt-12 text-4xl font-semibold leading-tight'>Welcome back to your focus zone.</h2>
          <p className='mt-5 leading-7 text-white/80'>Pick up where you left off and keep your most important work moving.</p>
        </div>
        <div className='relative grid grid-cols-3 gap-3 text-center text-sm'>
          <div className='rounded-xl bg-white/15 p-3'><i className='fa-solid fa-list-check mb-2 block text-lg' />Plan</div>
          <div className='rounded-xl bg-white/15 p-3'><i className='fa-solid fa-bolt mb-2 block text-lg' />Focus</div>
          <div className='rounded-xl bg-white/15 p-3'><i className='fa-solid fa-chart-line mb-2 block text-lg' />Grow</div>
        </div>
      </div>

      <div className='p-8 sm:p-12'>
        {loading ? <Loader /> : (
          <>
            <p className='text-sm font-semibold uppercase tracking-[0.18em] text-primary'>Welcome back</p>
            <h1 className='mt-3 text-3xl font-semibold text-slate-900'>Login to your workspace</h1>
            <p className='mt-3 text-slate-500'>Your tasks are waiting for you.</p>

            <div className='mt-8 space-y-5'>
              <div>
                <label htmlFor='email' className="text-sm font-semibold text-slate-700 after:ml-0.5 after:text-red-500 after:content-['*']">Email</label>
                <Input type='email' name='email' id='email' value={formData.email} placeholder='you@example.com' autoComplete='email' onChange={handleChange} />
                {fieldError('email')}
              </div>
              <div>
                <label htmlFor='password' className="text-sm font-semibold text-slate-700 after:ml-0.5 after:text-red-500 after:content-['*']">Password</label>
                <Input type='password' name='password' id='password' value={formData.password} placeholder='Your password' autoComplete='current-password' onChange={handleChange} />
                {fieldError('password')}
                <Link to='/forgot-password' className='mt-2 inline-block text-sm font-semibold text-primary hover:text-primary-dark'>Forgot password?</Link>
              </div>
            </div>

            <button type='submit' className='mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-dark'>Login <i className='fa-solid fa-arrow-right' /></button>
            <p className='mt-6 text-center text-sm text-slate-500'>Don't have an account? <Link to='/signup' className='font-semibold text-primary hover:text-primary-dark'>Create one</Link></p>
          </>
        )}
      </div>
    </form>
  )
}

export default LoginForm
