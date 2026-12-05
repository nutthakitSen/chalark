import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function Avatar({
  emoji,
  className = '',
}: {
  emoji: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full border border-white/15 bg-stage-3 ${className}`}
    >
      <span className="leading-none">{emoji}</span>
    </span>
  );
}

type Tone = 'gold' | 'festive' | 'ghost';

const TONES: Record<Tone, string> = {
  gold: 'bg-gradient-to-b from-gold-2 to-gold text-stage shadow-[0_10px_40px_rgba(245,196,81,0.35)]',
  festive:
    'bg-gradient-to-b from-festive to-[#c74b62] text-cream shadow-[0_10px_40px_rgba(232,93,117,0.35)]',
  ghost: 'bg-white/10 text-cream border border-white/20',
};

export function BigButton({
  children,
  onClick,
  disabled = false,
  tone = 'gold',
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: Tone;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      disabled={disabled}
      className={`font-display cursor-pointer rounded-3xl px-8 py-5 text-2xl font-semibold transition disabled:pointer-events-none disabled:opacity-40 ${TONES[tone]} ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className = '',
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex rounded-2xl border border-white/15 bg-white/5 p-1 ${className}`}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`font-display cursor-pointer rounded-xl px-4 py-2 text-base transition ${
            value === o.value
              ? 'bg-gold font-semibold text-stage'
              : 'text-cream/70'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Panel({
  title,
  children,
  className = '',
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-3xl border border-white/10 bg-white/5 p-5 ${className}`}
    >
      <h2 className="font-display mb-3 text-xl text-gold">{title}</h2>
      {children}
    </section>
  );
}
