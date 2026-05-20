import React, { useState, useEffect } from 'react';
import { getAvatar } from './avatarDB';
import { getGroupUserAvatar } from './groupUserAvatarDB';
import { formatAvatarUrl } from './url';

interface CachedAvatarProps {
  userId: number;
  avatarUrl?: string | null;
  name?: string;
  isFriend?: boolean;
}

export const CachedAvatar: React.FC<CachedAvatarProps> = ({
  userId,
  avatarUrl,
  name,
  isFriend = false,
}) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadAvatar = async () => {
      // 1. Try IndexedDB cache first
      let cachedBase64: string | null = null;

      if (isFriend) {
        // Friend: use avatarDB
        cachedBase64 = await getAvatar(userId);
      } else {
        // Non-friend group user: use groupUserAvatarDB
        cachedBase64 = await getGroupUserAvatar(userId);
      }

      if (cachedBase64 && isMounted) {
        setImgSrc(cachedBase64);
        return;
      }

      // 2. If not in cache, use remote URL
      const formattedUrl = avatarUrl ? formatAvatarUrl(avatarUrl) : null;
      if (formattedUrl && isMounted) {
        setImgSrc(formattedUrl);
      }
    };

    loadAvatar();

    return () => {
      isMounted = false;
    };
  }, [userId, avatarUrl, isFriend]);

  if (imgSrc) {
    return (
      <img
        src={imgSrc}
        alt={`${name || 'User'}'s avatar`}
        className="w-full h-full object-cover"
      />
    );
  }

  // Fallback: show first letter of name
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 font-bold text-lg">
      {initial}
    </div>
  );
};