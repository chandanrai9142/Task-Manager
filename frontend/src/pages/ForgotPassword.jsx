import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import MainLayout from '../layouts/MainLayout';
import Input from '../components/utils/Input';
import api from '../api';
import validateManyFields from '../validations';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [devResetCode, setDevResetCode] = useState('');
  const [formData, setFormData] = useState({ email: '', code: '', password: '', confirmPassword: '' });

  const handleChange = (event) => {
    setFormData(current => ({ ...current, [event.target.name]: event.target.value }));
    setFormErrors(current => ({ ...current, [event.target.name]: '' }));
  };

  const requestCode = async (event) => {
    event.preventDefault();
    const errors = validateManyFields('login', { email: formData.email });
    if (errors.length) {
      setFormErrors(errors.reduce((total, item) => ({ ...total, [item.field]: item.err }), {}));
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: formData.email });
      setDevResetCode(data.devResetCode || '');
      setStep(2);
      toast.success(data.msg);
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to send reset code');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!/^\d{6}$/.test(formData.code)) errors.code = 'Enter the 6-digit reset code';
    if (formData.password.length < 8 || !/[A-Z]/.test(formData.password) || !/[a-z]/.test(formData.password) || !/\d/.test(formData.password)) {
      errors.password = 'Use 8+ characters with uppercase, lowercase, and a number';
    }
    if (formData.password !== formData.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: formData.email,
        code: formData.code,
        password: formData.password,
      });
      toast.success(data.msg);
      navigate('/login');
    } catch (error) {
      toast.error(error.response?.data?.msg || 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (field) => (
    <p className={`mt-1 text-sm text-pink-600 ${formErrors[field] ? 'block' : 'hidden'}`}>
      <i className='fa-solid fa-circle-exclamation mr-2' />{formErrors[field]}
    </p>
  );

  return (
    <MainLayout>
      <div className='mx-auto my-10 max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-xl sm:p-12'>
        <div className='text-center'>
          <div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl text-white shadow-lg shadow-primary/25'>
            <i className='fa-solid fa-key' />
          </div>
          <p className='mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-primary'>Account recovery</p>
          <h1 className='mt-3 text-3xl font-semibold text-slate-900'>{step === 1 ? 'Forgot your password?' : 'Create a new password'}</h1>
          <p className='mt-3 text-slate-500'>{step === 1 ? 'Enter your email and we will send a 6-digit reset code.' : 'Enter the code sent to your email and choose a strong password.'}</p>
        </div>

        {step === 1 ? (
          <form onSubmit={requestCode} className='mt-8 space-y-5'>
            <div>
              <label htmlFor='reset-email' className="text-sm font-semibold text-slate-700 after:ml-0.5 after:text-red-500 after:content-['*']">Email</label>
              <Input id='reset-email' name='email' type='email' value={formData.email} placeholder='you@example.com' autoComplete='email' onChange={handleChange} />
              {fieldError('email')}
            </div>
            <button disabled={loading} className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60'>
              {loading ? 'Sending...' : 'Send reset code'} <i className='fa-solid fa-paper-plane' />
            </button>
          </form>
        ) : (
          <form onSubmit={resetPassword} className='mt-8 space-y-5'>
            {devResetCode && <div className='rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-sm text-amber-800'>Local development code: <strong className='ml-1 tracking-[0.25em]'>{devResetCode}</strong></div>}
            <div>
              <label htmlFor='reset-code' className='text-sm font-semibold text-slate-700'>6-digit reset code</label>
              <Input id='reset-code' name='code' type='text' value={formData.code} placeholder='123456' autoComplete='one-time-code' onChange={handleChange} />
              {fieldError('code')}
            </div>
            <div>
              <label htmlFor='new-password' className='text-sm font-semibold text-slate-700'>New password</label>
              <Input id='new-password' name='password' type='password' value={formData.password} placeholder='Strong new password' autoComplete='new-password' onChange={handleChange} />
              {fieldError('password')}
            </div>
            <div>
              <label htmlFor='confirm-password' className='text-sm font-semibold text-slate-700'>Confirm new password</label>
              <Input id='confirm-password' name='confirmPassword' type='password' value={formData.confirmPassword} placeholder='Repeat new password' autoComplete='new-password' onChange={handleChange} />
              {fieldError('confirmPassword')}
            </div>
            <button disabled={loading} className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60'>
              {loading ? 'Updating...' : 'Reset password'} <i className='fa-solid fa-check' />
            </button>
            <button type='button' onClick={() => { setStep(1); setDevResetCode(''); }} className='w-full text-sm font-semibold text-primary hover:text-primary-dark'>Use a different email</button>
          </form>
        )}

        <p className='mt-8 text-center text-sm text-slate-500'>Remembered your password? <Link to='/login' className='font-semibold text-primary hover:text-primary-dark'>Back to login</Link></p>
      </div>
    </MainLayout>
  );
};

export default ForgotPassword;
