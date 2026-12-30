import React from 'react';
import { Croissant } from 'lucide-react';

export const ProductImage: React.FC<{ src?: string; alt: string; className?: string }> = ({ src, alt, className = '' }) =>
  src ? (
    <img src={src} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} />
  ) : (
    <div role="img" aria-label={alt} className={`flex items-center justify-center bg-[#F8F4ED] text-[#C89545] dark:bg-white/5 ${className}`}>
      <Croissant className="h-1/3 w-1/3 min-h-5 min-w-5" strokeWidth={1.5} />
    </div>
  );
