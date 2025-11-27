import { create } from 'zustand'

interface User {
  _id: string
  email: string
  name: string
  roles: string[]
  activeRole: string
  collegeId?: string
  profilePicture?: string
}

interface AuthState {
  user: User | null
  token: string | null
  initialized: boolean
  setAuth: (user: User, token: string) => void
  logout: () => void
  setActiveRole: (role: string) => void
  loadFromStorage: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  initialized: false,

  // Load from localStorage safely AFTER hydration
  loadFromStorage: () => {
    if (typeof window !== "undefined") {
      const user = localStorage.getItem("user")
      const token = localStorage.getItem("token")

      set({
        user: user ? JSON.parse(user) : null,
        token: token || null,
        initialized: true,
      })
    }
  },

  // Save login
  setAuth: (user, token) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("user", JSON.stringify(user))
      localStorage.setItem("token", token)
    }
    set({ user, token })
  },

  // Logout
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("user")
      localStorage.removeItem("token")
    }
    set({ user: null, token: null })
  },

  // Change Active Role
  setActiveRole: (role) => {
    set((state) => {
      if (!state.user) return { user: null }

      const updated = { ...state.user, activeRole: role }

      if (typeof window !== "undefined") {
        localStorage.setItem("user", JSON.stringify(updated))
      }

      return { user: updated }
    })
  },
}))
