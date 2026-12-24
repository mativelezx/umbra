'use client';

import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { FieldNote } from './FieldNote';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, hint, error, id, ...props }, ref) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const noteId = `${textareaId}-note`;
  return <div className="field">
    <label htmlFor={textareaId}>{label}</label>
    <textarea ref={ref} id={textareaId} aria-invalid={!!error} aria-describedby={error || hint ? noteId : undefined} {...props} />
    <FieldNote id={noteId} error={error}>{hint}</FieldNote>
  </div>;
});
