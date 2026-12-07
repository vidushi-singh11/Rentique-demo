import type { ReactNode } from 'react';

interface BadgeProps {
  tone?: 'neutral' | 'success' | 'warning' | 'error';
  children: ReactNode;
}

export function Badge({ tone = 'neutral', children }: BadgeProps) {
  const styles = {
    neutral: 'bg-champagne text-espresso',
    success: 'bg-[#58745C]/15 text-[#58745C]',
    warning: 'bg-[#A77A39]/15 text-[#A77A39]',
    error: 'bg-[#A6534B]/15 text-[#A6534B]',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider rounded-[3px] ${styles[tone]}`}
    >
      {children}
    </span>
  );
}
