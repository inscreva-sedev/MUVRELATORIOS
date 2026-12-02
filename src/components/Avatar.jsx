import React, { useEffect, useState } from 'react';
import { getInitials } from '../constants.js';

export default function Avatar({
  src,
  name = '',
  color = '#3E6AE1',
  sizeClass = 'w-8 h-8 text-xs',
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-[#e2e3e3] bg-[#f4f4f4]`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full font-semibold text-white flex items-center justify-center shrink-0`}
      style={{ backgroundColor: color || '#3E6AE1' }}
    >
      {getInitials(name)}
    </span>
  );
}
