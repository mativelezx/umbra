/** Five custom, upright monoline letterforms. No font is required for the logo. */
export function BrandWordmark({ className = '' }: { className?: string }) {
  return (
    <svg className={`brand-wordmark ${className}`} width="96" height="27" viewBox="0 0 174 48" fill="none" stroke="currentColor" strokeWidth="5.1" aria-hidden="true" focusable="false">
      <path d="M4 12V31C4 38.5 8 42 14.8 42S26 37.5 26 30.7M26 12V43.6" />
      <path d="M36 43.6V12M36 25C36 18.3 40.9 13.7 47 13.7C53.4 13.7 56.5 17.7 56.5 24V43.6M56.5 25C56.5 18.4 61.2 13.7 67.4 13.7C73.7 13.7 77 17.8 77 24.4V43.6" />
      <path d="M87 2.3V43.6M87 27.8C87 19.6 92.6 13.5 100.6 13.5C108.3 13.5 114.2 19.6 114.2 27.8C114.2 36 108.3 42 100.6 42C92.6 42 87 36 87 27.8Z" />
      <path d="M123 43.6V12M123 27.5C123 18.5 128.3 13.6 137.5 13.6" />
      <path d="M169 12V43.6M169 27.8C169 19.6 163.2 13.5 155.3 13.5C147.5 13.5 141.7 19.6 141.7 27.8C141.7 36 147.5 42 155.3 42C163.2 42 169 36 169 27.8Z" />
    </svg>
  );
}
