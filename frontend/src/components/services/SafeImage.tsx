import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { mediaUrl } from '@/lib/api';
import icon from '@/assets/neru-icon-rose.png';

/**
 * <img> that resolves backend media paths and, if the file is missing or the
 * URL is empty, shows a branded placeholder instead of a broken-image icon
 * or exposed alt text.
 */
export default function SafeImage({
  src, alt, className = '', ...rest
}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string | null }) {
  const resolved = mediaUrl(src || '');
  const [failed, setFailed] = useState(!resolved);
  useEffect(() => setFailed(!resolved), [resolved]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt || 'Neru Beauty'}
        className={`flex items-center justify-center ${className}`}
        style={{ background: 'linear-gradient(135deg,#FFE4EC 0%,#FFF1F2 50%,#FFEDD5 100%)' }}
      >
        <img src={icon} alt="" className="w-14 h-14 object-contain opacity-70" />
      </div>
    );
  }
  return <img src={resolved} alt={alt} className={className} onError={() => setFailed(true)} {...rest} />;
}
