import React from 'react'

const Input = ({ id, name, type, value, className = "", disabled = false, placeholder, autoComplete = "off", onChange }) => {
  return (
    <input id={id} type={type} name={name} value={value} disabled={disabled} autoComplete={autoComplete} className={`block w-full mt-2 rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 transition outline-none hover:border-slate-200 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 ${disabled ? "bg-slate-100" : ""} ${className}`} placeholder={placeholder} onChange={onChange} />
  )
}
export default Input

export const Textarea = ({ id, name, type, value, className = "", placeholder, onChange }) => {
  return (
    <textarea id={id} type={type} name={name} value={value} className={`mt-2 block w-full min-h-40 resize-y rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition hover:border-slate-200 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 ${className}`} placeholder={placeholder} onChange={onChange} />
  )
}

