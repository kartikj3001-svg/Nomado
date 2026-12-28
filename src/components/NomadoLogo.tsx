interface NomadoLogoProps {
  variant?: 'light' | 'dark' | 'auto';
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Original Nomado logo: a compass needle forming the letter "N"
 * paired with a lowercase "nomado" Gloock wordmark.
 */
export function NomadoLogo({
  variant = 'auto',
  showWordmark = true,
  size = 'md',
  className = '',
}: NomadoLogoProps) {
  const iconSize =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const wordSize =
    size === 'sm'
      ? 'text-[19px]'
      : size === 'lg'
        ? 'text-[30px]'
        : 'text-[22px]';

  // Badge & needle colour combinations for crisp contrast on light and dark backgrounds
  const badgeClass =
    variant === 'dark'
      ? 'bg-[#EFE4CF] text-[#5A1E24]'
      : variant === 'light'
        ? 'bg-[#5A1E24] text-[#EFE4CF]'
        : 'bg-[#5A1E24] text-[#EFE4CF] dark:bg-[#EFE4CF] dark:text-[#5A1E24]';

  const northNeedleClass =
    variant === 'dark'
      ? 'fill-[#5A1E24]'
      : variant === 'light'
        ? 'fill-[#E3A21A]'
        : 'fill-[#E3A21A] dark:fill-[#5A1E24]';

  const southNeedleClass =
    variant === 'dark'
      ? 'fill-[#B57B0D]'
      : variant === 'light'
        ? 'fill-[#A8B89A]'
        : 'fill-[#A8B89A] dark:fill-[#B57B0D]';

  const stemClass =
    variant === 'dark'
      ? 'stroke-[#5A1E24]'
      : variant === 'light'
        ? 'stroke-[#EFE4CF]'
        : 'stroke-[#EFE4CF] dark:stroke-[#5A1E24]';

  const centerDotClass =
    variant === 'dark'
      ? 'fill-[#EFE4CF]'
      : variant === 'light'
        ? 'fill-[#5A1E24]'
        : 'fill-[#5A1E24] dark:fill-[#EFE4CF]';

  const wordColorClass =
    variant === 'dark'
      ? 'text-[#EFE4CF]'
      : variant === 'light'
        ? 'text-[#1E2A24]'
        : 'text-[#1E2A24] dark:text-[#EFE4CF]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${iconSize} rounded-[10px] ${badgeClass} inline-flex items-center justify-center shrink-0 shadow-sm`}
      >
        <svg
          viewBox="0 0 36 36"
          className="w-[78%] h-[78%]"
          fill="none"
          aria-hidden="true"
        >
          {/* Left & right vertical pillars forming the N */}
          <line
            x1="9.5"
            y1="28.5"
            x2="9.5"
            y2="7.5"
            strokeWidth="3.1"
            strokeLinecap="round"
            className={stemClass}
          />
          <line
            x1="26.5"
            y1="28.5"
            x2="26.5"
            y2="7.5"
            strokeWidth="3.1"
            strokeLinecap="round"
            className={stemClass}
          />
          {/* Compass needle forming the diagonal of the N */}
          <polygon points="9.5,7.5 21,16.5 16.5,20" className={northNeedleClass} />
          <polygon points="26.5,28.5 15,19.5 19.5,16" className={southNeedleClass} />
          {/* Tiny compass pivot */}
          <circle cx="18" cy="18" r="2.2" className={centerDotClass} />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`font-display ${wordSize} leading-none tracking-[-0.015em] ${wordColorClass}`}
        >
          nomado
        </span>
      )}
    </span>
  );
}
