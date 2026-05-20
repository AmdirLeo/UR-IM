import { formatAvatarUrl } from './url';
import { saveGroupUserAvatar } from './groupUserAvatarDB';

const CACHE_KEY = 'group_user_cache_meta';
const URL_CACHE_KEY_PREFIX = 'cached_group_user_avatar_url_';

export interface CachedGroupUser {
  user_id: number;
  username: string;
  avatar_url: string | null;
}

const fileToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const loadGroupUserCache = (): CachedGroupUser[] => {
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (e) {
      console.error('Failed to parse group user cache:', e);
      return [];
    }
  }
  return [];
};

export const saveGroupUserCache = (users: CachedGroupUser[]): void => {
  localStorage.setItem(CACHE_KEY, JSON.stringify(users));
};

export const getGroupUserFromCache = (userId: number): CachedGroupUser | undefined => {
  const cache = loadGroupUserCache();
  return cache.find(u => u.user_id === userId);
};

export const addOrUpdateGroupUsers = async (users: CachedGroupUser[]): Promise<void> => {
  const cache = loadGroupUserCache();
  const updatedCache = [...cache];

  for (const user of users) {
    const existingIndex = updatedCache.findIndex(u => u.user_id === user.user_id);
    const formattedUser = {
      ...user,
      avatar_url: user.avatar_url ? formatAvatarUrl(user.avatar_url) : null,
    };

    if (existingIndex >= 0) {
      updatedCache[existingIndex] = formattedUser;
    } else {
      updatedCache.push(formattedUser);
    }

    // Cache avatar to IndexedDB if URL exists
    if (formattedUser.avatar_url) {
      try {
        const cachedUrlKey = `${URL_CACHE_KEY_PREFIX}${user.user_id}`;
        const cachedUrl = localStorage.getItem(cachedUrlKey);

        if (cachedUrl !== formattedUser.avatar_url) {
          const fetchResponse = await fetch(formattedUser.avatar_url);
          if (fetchResponse.ok) {
            const blob = await fetchResponse.blob();
            const base64Data = await fileToBase64(blob);
            await saveGroupUserAvatar(user.user_id, base64Data);
            localStorage.setItem(cachedUrlKey, formattedUser.avatar_url);
          }
        }
      } catch (err) {
        console.error(`Failed to cache avatar for group user ${user.user_id}:`, err);
      }
    }
  }

  saveGroupUserCache(updatedCache);
};

export const clearGroupUserCache = (): void => {
  localStorage.removeItem(CACHE_KEY);
  // Clear URL cache keys
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(URL_CACHE_KEY_PREFIX)) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach(key => localStorage.removeItem(key));
};