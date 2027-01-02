import Image from "next/image";
import { useEffect, useState } from "react";

interface AvatarProps {
  fallbackSrc: string;
  src: string;
  alt: string;
  width?: number | `${number}` | undefined;
  height?: number | `${number}` | undefined;
  className?: string;
}

const Avatar = ({ fallbackSrc, src, alt, ...props }: AvatarProps) => {
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
  }, []);

  return (
    <Image
      onError={() => setError(true)}
      alt={alt}
      draggable={false}
      src={error ? fallbackSrc : src}
      {...props}
    />
  );
};

export default Avatar;
