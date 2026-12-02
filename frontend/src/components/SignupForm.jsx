import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import validateManyFields from '../validations';
import Input from './utils/Input';
import Loader from './utils/Loader';

const SignupForm = () => {

  const [formErrors, setFormErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [fetchData, { loading }] = useFetch();
  const navigate = useNavigate();

  const handleChange = e => {
    setFormData({
      ...formData, [e.target.name]: e.target.value
    });
  }

  const handleSubmit = e => {
    e.preventDefault();
    const errors = validateManyFields("signup", formData);
    setFormErrors({});
    if (errors.length > 0) {
      setFormErrors(errors.reduce((total, ob) => ({ ...total, [ob.field]: ob.err }), {}));
      return;
    }

    const config = { url: "/auth/signup", method: "post", data: formData };
    fetchData(config).then(() => {
      navigate("/login");
    });

  }

  const fieldError = (field) => (
    <p className={`mt-1 text-pink-600 text-sm ${formErrors[field] ? "block" : "hidden"}`}>
      <i className='mr-2 fa-solid fa-circle-exclamation'></i>
      {formErrors[field]}
    </p>
  )

  return (
    <form onSubmit={handleSubmit} className='mx-auto my-10 grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[0.85fr_1.15fr]'>
      <div className='relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between'>
        <div className='absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/30 blur-3xl' />
        <div className='relative'>
          <span className='text-sm font-semibold uppercase tracking-[0.2em] text-primary'><i className='fa-solid fa-layer-group mr-2' />Task Manager</span>
          <h2 className='mt-12 text-4xl font-semibold leading-tight'>Make room for the work that matters.</h2>
          <p className='mt-5 leading-7 text-slate-300'>Create a focused workspace for your tasks and turn busy days into visible progress.</p>
        </div>
        <div className='relative rounded-2xl border border-white/10 bg-white/10 p-5 text-sm text-slate-200'>
          <i className='fa-solid fa-quote-left mb-3 text-primary' />
          <p>One clear list is a great place to start.</p>
        </div>
      </div>

      <div className='p-8 sm:p-12'>
        {loading ? <Loader /> : (
          <>
            <p className='text-sm font-semibold uppercase tracking-[0.18em] text-primary'>Create your account</p>
            <h1 className='mt-3 text-3xl font-semibold text-slate-900'>Start organizing today</h1>
            <p className='mt-3 text-slate-500'>Your personal task workspace is just a few details away.</p>

            <div className='mt-8 space-y-5'>
              <div>
                <label htmlFor='name' className="text-sm font-semibold text-slate-700 after:ml-0.5 after:text-red-500 after:content-['*']">Name</label>
                <Input type='text' name='name' id='name' value={formData.name} placeholder='Your name' autoComplete='name' onChange={handleChange} />
                {fieldError('name')}
              </div>
              <div>
                <label htmlFor='email' className="text-sm font-semibold text-slate-700 after:ml-0.5 after:text-red-500 after:content-['*']">Email</label>
                <Input type='email' name='email' id='email' value={formData.email} placeholder='you@example.com' autoComplete='email' onChange={handleChange} />
                {fieldError('email')}
              </div>
              <div>
                <label htmlFor='password' className="text-sm font-semibold text-slate-700 after:ml-0.5 after:text-red-500 after:content-['*']">Password</label>
                <Input type='password' name='password' id='password' value={formData.password} placeholder='At least 4 characters' autoComplete='new-password' onChange={handleChange} />
                {fieldError('password')}
              </div>
            </div>

            <button type='submit' className='mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-dark'>Create account <i className='fa-solid fa-arrow-right' /></button>
            <p className='mt-6 text-center text-sm text-slate-500'>Already have an account? <Link to='/login' className='font-semibold text-primary hover:text-primary-dark'>Login here</Link></p>
          </>
        )}
      </div>
    </form>
  )
}

export default SignupForm
