'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Home, Compass, MessageSquare, User, LogOut, Shield, ShieldAlert } from 'lucide-react'
import { motion } from 'framer-motion'
import { logout } from '@/app/(auth)/actions'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/useAuthStore'
import { useEffect } from 'react'

const navItems = [
  { icon: Home, label: 'Dashboard', href: '/dashboard' },
  { icon: Compass, label: 'Discover', href: '/discover' },
  { icon: MessageSquare, label: 'Chats', href: '/chat' },
  { icon: User, label: 'Profile', href: '/profile' },
]

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const profile = useAuthStore(state => state.profile)

  useEffect(() => {
    // If we have a profile loaded and it's not verified, force them to onboarding
    if (profile && !profile.verified && !pathname.includes('/profile')) {
      router.push('/onboarding')
    }
  }, [profile, pathname, router])

  if (profile?.is_banned) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-gray-50 dark:bg-black text-center p-4">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Account Suspended</h1>
        <p className="text-gray-500 mb-6 max-w-md">Your account has been restricted due to violations of our community guidelines. Please contact support for more information.</p>
        <form action={logout}>
          <Button variant="default" type="submit">Log Out</Button>
        </form>
      </div>
    )
  }

  const currentNavItems = profile?.is_admin 
    ? [...navItems, { icon: Shield, label: 'Admin', href: '/admin' }]
    : navItems

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-black overflow-hidden">
      {/* Top Header */}
      <header className="flex-none px-4 py-3 bg-white/70 dark:bg-black/70 backdrop-blur-md border-b border-gray-200 dark:border-white/10 z-10 flex items-center justify-between">
        <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
          ConnectSphere
        </h1>
        <form action={logout}>
          <Button variant="ghost" size="icon" type="submit" className="text-gray-500 hover:text-red-500">
            <LogOut className="w-5 h-5" />
          </Button>
        </form>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0 md:pl-64 z-0">
        <div className="max-w-5xl mx-auto p-4 h-full">
          {children}
        </div>
      </main>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 fixed left-0 top-[60px] bottom-0 bg-white/70 dark:bg-black/70 backdrop-blur-md border-r border-gray-200 dark:border-white/10 z-10 p-4">
        <nav className="flex-1 space-y-2 mt-4">
          {currentNavItems.map((item) => {
            const isActive = pathname.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href}>
                <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors relative ${isActive ? 'text-purple-600 dark:text-purple-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5'}`}>
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 bg-purple-100 dark:bg-purple-900/30 rounded-xl"
                      initial={false}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                  <item.icon className="w-5 h-5 relative z-10" />
                  <span className="font-medium relative z-10">{item.label}</span>
                </div>
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-t border-gray-200 dark:border-white/10 z-50 px-6 py-3 pb-safe flex items-center justify-between">
        {currentNavItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link key={item.href} href={item.href} className="relative flex flex-col items-center justify-center p-2">
              {isActive && (
                <motion.div
                  layoutId="mobile-active"
                  className="absolute inset-0 bg-purple-100 dark:bg-purple-900/40 rounded-2xl"
                  initial={false}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <item.icon className={`w-6 h-6 relative z-10 transition-colors ${isActive ? 'text-purple-600 dark:text-purple-400' : 'text-gray-500 dark:text-gray-400'}`} />
              <span className={`text-[10px] mt-1 relative z-10 font-medium ${isActive ? 'text-purple-600 dark:text-purple-400' : 'text-gray-500 dark:text-gray-400'}`}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
