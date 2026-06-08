'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'sonner'
import { usePathname, useRouter } from 'next/navigation'

export function GlobalNotifications() {
  const { user } = useAuthStore()
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    if (!user) return

    const channel = supabase.channel('global_notifications')
    
    // Listen for new messages
    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      (payload) => {
        const newMsg = payload.new as any
        
        // Ignore own messages
        if (newMsg.sender_id === user.id) return

        // Ignore if we are currently looking at that chat room
        if (pathname === `/chat/${newMsg.conversation_id}`) return

        toast('New Message', {
          description: "You have received a new secure message.",
          action: {
            label: 'View',
            onClick: () => router.push(`/chat/${newMsg.conversation_id}`)
          }
        })
      }
    )

    // Listen for new matches/conversations involving us
    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'participants', filter: `user_id=eq.${user.id}` },
      (payload) => {
        toast.success('New Connection!', {
          description: "Someone matched with you and started a chat.",
          action: {
            label: 'Say Hi',
            onClick: () => router.push(`/chat/${payload.new.conversation_id}`)
          }
        })
      }
    )

    channel.subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, pathname, supabase, router])

  return null
}
