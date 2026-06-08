import { create } from 'zustand'
import { User } from '@supabase/supabase-js'

interface Profile {
  id: string
  name: string
  age: number | null
  country: string | null
  languages: string[] | null
  interests: string[] | null
  mood: string | null
  avatar_url: string | null
  verified: boolean
  is_admin: boolean
  is_banned: boolean
}

interface AuthState {
  user: User | null
  profile: Profile | null
  setUser: (user: User | null) => void
  setProfile: (profile: Profile | null) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
}))
