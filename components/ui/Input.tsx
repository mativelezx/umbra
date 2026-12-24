'use client';

import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { FieldNote } from './FieldNote';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, hint, error, id, ...props }, ref) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const noteId = `${inputId}-note`;
  return <div className="field">
    <label htmlFor={inputId}>{label}</label>
    <input ref={ref} id={inputId} aria-invalid={!!error} aria-describedby={error || hint ? noteId : undefined} {...props} />
    <FieldNote id={noteId} error={error}>{hint}</FieldNote>
  </div>;
});
