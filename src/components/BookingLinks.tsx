import { BedDouble, Bus, ExternalLink, Plane, TrainFront } from 'lucide-react';

interface BookingLinksProps {
  destination: string;
  compact?: boolean;
  className?: string;
}

export function BookingLinks({
  destination,
  compact = false,
  className = '',
}: BookingLinksProps) {
  const stayUrl = destination.trim()
    ? `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(destination.trim())}`
    : 'https://www.booking.com/';

  const links = [
    {
      label: 'Book train',
      href: 'https://www.irctc.co.in/nget/train-search',
      provider: 'IRCTC',
      Icon: TrainFront,
    },
    {
      label: 'Book bus',
      href: 'https://www.redbus.in/',
      provider: 'redBus',
      Icon: Bus,
    },
    {
      label: 'Book flight',
      href: 'https://www.makemytrip.com/flights/',
      provider: 'MakeMyTrip',
      Icon: Plane,
    },
    {
      label: 'Book stay',
      href: stayUrl,
      provider: 'Booking.com',
      Icon: BedDouble,
    },
  ];

  return (
    <div
      className={`grid ${
        compact ? 'grid-cols-2 gap-2' : 'grid-cols-2 sm:grid-cols-4 gap-2.5'
      } ${className}`}
    >
      {links.map(({ label, href, provider, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          title={`Open ${provider} in a new tab`}
          onClick={(e) => e.stopPropagation()}
          className={`press-btn group flex items-center justify-between gap-2 rounded-full border border-[#1E2A24]/16 bg-[#E2D4B8] hover:bg-[#A8B89A]/45 hover:border-[#5A1E24]/40 text-[#1E2A24] whitespace-nowrap ${
            compact
              ? 'min-h-[38px] px-3 text-[11px] font-semibold'
              : 'min-h-[42px] px-4 text-xs sm:text-sm font-semibold'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
            <Icon
              className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#5A1E24] shrink-0`}
            />
            <span className="truncate">{label}</span>
          </span>
          <ExternalLink
            className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-[#1E2A24]/45 group-hover:text-[#5A1E24] shrink-0 transition-colors`}
          />
        </a>
      ))}
    </div>
  );
}
