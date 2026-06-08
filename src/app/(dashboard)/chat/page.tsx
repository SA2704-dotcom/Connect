'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { decryptMessage } from '@/lib/crypto'

type ConversationList = {
  id: string
  otherUser: {
    id: string
    name: string
    avatar_url: string
  }
  lastMessage?: {
    content: string
    created_at: string
  }
}

export default function ChatListPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const [conversations, setConversations] = useState<ConversationList[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchConversations() {
      if (!user) return



      // 1. Get all conversations the user is part of
      const { data: myParticipants, error: pErr } = await supabase
        .from('participants')
        .select('conversation_id')
        .eq('user_id', user.id)

      if (pErr || !myParticipants || myParticipants.length === 0) {
        setLoading(false)
        return
      }

      const convIds = myParticipants.map(p => p.conversation_id)

      // 2. Fetch the other participants for these conversations
      const { data: otherParticipants } = await supabase
        .from('participants')
        .select(`
          conversation_id,
          user_id,
          profiles!inner(id, name, avatar_url)
        `)
        .in('conversation_id', convIds)
        .neq('user_id', user.id)

      // 3. Fetch recent messages
      const { data: latestMessages } = await supabase
        .from('messages')
        .select('*')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false })

      // Process and combine
      const convList: ConversationList[] = []

      for (const convId of convIds) {
        const otherP = otherParticipants?.find(p => p.conversation_id === convId)
        if (!otherP || !otherP.profiles) continue

        const lastMsgObj = latestMessages?.find(m => m.conversation_id === convId)
        let decryptedLastMsg = undefined
        if (lastMsgObj) {
          decryptedLastMsg = {
            content: await decryptMessage(lastMsgObj.content),
            created_at: lastMsgObj.created_at
          }
        }

        const profileData = Array.isArray(otherP.profiles) ? otherP.profiles[0] : otherP.profiles

        convList.push({
          id: convId,
          otherUser: {
            id: profileData.id,
            name: profileData.name || 'Unknown User',
            avatar_url: profileData.avatar_url || ''
          },
          lastMessage: decryptedLastMsg
        })
      }

      // Sort by latest message date
      convList.sort((a, b) => {
        const aDate = a.lastMessage ? new Date(a.lastMessage.created_at).getTime() : 0
        const bDate = b.lastMessage ? new Date(b.lastMessage.created_at).getTime() : 0
        return bDate - aDate
      })

      setConversations(convList)
      setLoading(false)
    }

    fetchConversations()
  }, [user, supabase])

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Messages</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Your active conversations and connections.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20">
              <CardContent className="p-4 flex items-center gap-4">
                <Skeleton className="w-12 h-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <div className="text-center py-20 bg-white/30 dark:bg-black/20 backdrop-blur-md rounded-3xl border border-white/20">
          <div className="bg-purple-100 dark:bg-purple-900/30 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">💬</span>
          </div>
          <h3 className="text-xl font-semibold mb-2">No conversations yet</h3>
          <p className="text-gray-500 max-w-sm mx-auto">
            Head over to Discover to find people who share your interests and start a chat!
          </p>
          <Link href="/discover" className="mt-6 inline-block bg-purple-600 text-white px-6 py-2 rounded-full hover:bg-purple-700 transition-colors">
            Discover People
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {conversations.map((conv, i) => (
            <motion.div
              key={conv.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Link href={`/chat/${conv.id}`}>
                <Card className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20 hover:bg-white/80 dark:hover:bg-white/5 transition-colors cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <Avatar className="w-12 h-12 border-2 border-white dark:border-gray-800 shadow-sm">
                      <AvatarImage src={conv.otherUser.avatar_url} />
                      <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-500 text-white">
                        {conv.otherUser.name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <h4 className="font-semibold truncate">{conv.otherUser.name}</h4>
                        <span className="text-xs text-gray-500">
                          {conv.lastMessage ? new Date(conv.lastMessage.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                        {conv.lastMessage ? conv.lastMessage.content : 'Start a conversation'}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
