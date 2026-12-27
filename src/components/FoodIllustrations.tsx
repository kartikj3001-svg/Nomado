import type { FoodIconKey } from '../data/tripConfig';

export function FoodIllustration({ iconKey }: { iconKey: FoodIconKey }) {
  switch (iconKey) {
    case 'veg':
      return (
        <svg viewBox="0 0 80 64" className="w-14 h-11 shrink-0" aria-hidden="true">
          <circle cx="40" cy="30" r="23" fill="#14575C" fillOpacity="0.1" />
          <path d="M16 34 C16 48 64 48 64 34 Z" fill="#14575C" />
          <ellipse cx="40" cy="34" rx="24" ry="5.5" fill="#1E6B71" />
          <path d="M27 33 C27 21 39 17 40 33" fill="#4E6E5D" />
          <path d="M40 33 C41 16 54 20 53 33" fill="#7EA18E" />
          <circle cx="34" cy="30" r="2.8" fill="#C4653F" />
          <circle cx="45" cy="29" r="2.8" fill="#C89B54" />
        </svg>
      );
    case 'seafood':
      return (
        <svg viewBox="0 0 80 64" className="w-14 h-11 shrink-0" aria-hidden="true">
          <circle cx="40" cy="32" r="23" fill="#C4653F" fillOpacity="0.12" />
          <path d="M18 32 Q36 14 58 32 Q36 50 18 32 Z" fill="#C4653F" />
          <path d="M56 32 L68 22 L65 32 L68 42 Z" fill="#DF9576" />
          <circle cx="29" cy="29" r="2.5" fill="#F6F0E4" />
          <path d="M37 25 Q42 32 37 39" stroke="#F6F0E4" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="20" cy="46" r="3" fill="#14575C" fillOpacity="0.7" />
        </svg>
      );
    case 'vegan':
      return (
        <svg viewBox="0 0 80 64" className="w-14 h-11 shrink-0" aria-hidden="true">
          <circle cx="40" cy="32" r="23" fill="#4E6E5D" fillOpacity="0.12" />
          <path d="M40 50 C40 30 22 26 20 14 C38 14 46 28 40 50 Z" fill="#4E6E5D" />
          <path d="M40 50 C40 28 58 22 60 12 C42 12 34 28 40 50 Z" fill="#14575C" />
          <path d="M40 52 L40 24" stroke="#F6F0E4" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case 'jain':
      return (
        <svg viewBox="0 0 80 64" className="w-14 h-11 shrink-0" aria-hidden="true">
          <circle cx="40" cy="32" r="23" fill="#8E6734" fillOpacity="0.12" />
          <ellipse cx="40" cy="42" rx="21" ry="6.5" fill="#EDE3D2" stroke="#8E6734" strokeWidth="1.4" />
          <path d="M40 16 C48 24 48 34 40 40 C32 34 32 24 40 16 Z" fill="#C89B54" />
          <path d="M40 40 C30 38 22 30 24 22 C32 24 37 32 40 40 Z" fill="#C4653F" fillOpacity="0.88" />
          <path d="M40 40 C50 38 58 30 56 22 C48 24 43 32 40 40 Z" fill="#C4653F" fillOpacity="0.88" />
        </svg>
      );
    case 'egg':
      return (
        <svg viewBox="0 0 80 64" className="w-14 h-11 shrink-0" aria-hidden="true">
          <circle cx="40" cy="32" r="23" fill="#C89B54" fillOpacity="0.14" />
          <path d="M22 33 C20 20 34 15 44 18 C56 22 61 32 54 42 C46 50 24 48 22 33 Z" fill="#F6F0E4" stroke="#1F2A2E" strokeOpacity="0.18" strokeWidth="1.4" />
          <circle cx="41" cy="32" r="9" fill="#C89B54" />
          <circle cx="38" cy="29" r="2.4" fill="#F6F0E4" />
        </svg>
      );
    case 'mix':
    default:
      return (
        <svg viewBox="0 0 80 64" className="w-14 h-11 shrink-0" aria-hidden="true">
          <circle cx="40" cy="32" r="23" fill="#14575C" fillOpacity="0.1" />
          <circle cx="40" cy="32" r="20" fill="#F6F0E4" stroke="#14575C" strokeWidth="2" />
          <circle cx="32" cy="25" r="5.5" fill="#C4653F" />
          <circle cx="48" cy="25" r="5.5" fill="#14575C" />
          <circle cx="32" cy="40" r="5.5" fill="#C89B54" />
          <circle cx="48" cy="40" r="5.5" fill="#4E6E5D" />
          <circle cx="40" cy="32" r="3.6" fill="#EDE3D2" />
        </svg>
      );
  }
}
