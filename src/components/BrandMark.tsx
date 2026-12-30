interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <path
        d="M8 21.5L13.5 14L17.5 18L24 9.5"
        stroke="#60A5FA"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="9.5" r="2.3" fill="#FFFFFF" />
      <path d="M8 24.5H24" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
