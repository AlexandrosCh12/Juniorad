import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CHUNK_SIZE = 2000;

function chunkKey(key: string, index: number): string {
  return `${key}.${index}`;
}

function chunkValue(value: string): string[] {
  if (value.length === 0) {
    return [''];
  }

  const chunks: string[] = [];
  for (let offset = 0; offset < value.length; offset += CHUNK_SIZE) {
    chunks.push(value.slice(offset, offset + CHUNK_SIZE));
  }
  return chunks;
}

const authStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      if (typeof localStorage === 'undefined') {
        return null;
      }
      return localStorage.getItem(key);
    }

    const chunks: string[] = [];
    for (let index = 0; ; index += 1) {
      const chunk = await SecureStore.getItemAsync(chunkKey(key, index));
      if (chunk == null) {
        break;
      }
      chunks.push(chunk);
    }

    if (chunks.length === 0) {
      return null;
    }

    return chunks.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof localStorage === 'undefined') {
        return;
      }
      localStorage.setItem(key, value);
      return;
    }

    const chunks = chunkValue(value);
    for (let index = 0; index < chunks.length; index += 1) {
      await SecureStore.setItemAsync(chunkKey(key, index), chunks[index]);
    }

    for (let index = chunks.length; ; index += 1) {
      const existing = await SecureStore.getItemAsync(chunkKey(key, index));
      if (existing == null) {
        break;
      }
      await SecureStore.deleteItemAsync(chunkKey(key, index));
    }
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof localStorage === 'undefined') {
        return;
      }
      localStorage.removeItem(key);
      return;
    }

    for (let index = 0; ; index += 1) {
      const existing = await SecureStore.getItemAsync(chunkKey(key, index));
      if (existing == null) {
        break;
      }
      await SecureStore.deleteItemAsync(chunkKey(key, index));
    }
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL. Add it to .env (see .env.example).',
  );
}

if (!supabaseAnonKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_ANON_KEY. Add it to .env (see .env.example).',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
