'use client';

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowUp } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  initialDraft?: string;
  placeholder?: string;
  suggestions?: (pick: (text: string) => void) => ReactNode;
}

export function ChatInput({ onSend, disabled, initialDraft = '', suggestions, placeholder = 'Escribí un mensaje…' }: ChatInputProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(initialDraft);

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.focus();
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleInput() {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = `${Math.min(ref.current.scrollHeight, 160)}px`;
    }
  }

  function prepare(text: string) {
    if (disabled || value) return;
    setValue(text);
    ref.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      handleInput();
      ref.current?.setSelectionRange(text.length, text.length);
    });
  }

  return <>
    {!value && !disabled && suggestions?.(prepare)}
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSend();
      }}
      className="chat-composer flex items-end gap-2 rounded-lg border border-text-3 bg-white p-3 focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-text-1"
    >
      <label htmlFor="chat-input" className="sr-only">
        Tu mensaje
      </label>
      <textarea
        id="chat-input"
        ref={ref}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          handleInput();
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        rows={1}
        maxLength={2000}
        aria-label="Tu mensaje"
        aria-describedby="chat-input-hint"
        className="min-w-0 flex-1 resize-none bg-transparent font-body text-text-1 placeholder:text-text-3 focus:outline-none text-base max-h-40"
      />
      <span id="chat-input-hint" className="sr-only">
        Presioná Enter para enviar, Shift+Enter para salto de línea. Máximo 2000 caracteres.
      </span>
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors',
          disabled || !value.trim()
            ? 'bg-umbra-shadow text-text-4 cursor-not-allowed'
            : 'bg-violet-400 text-umbra-void hover:bg-violet-300 ',
        )}
        aria-label="Enviar mensaje"
      >
        <ArrowUp size={18} weight="bold" />
      </button>
    </form>
  </>;
}
