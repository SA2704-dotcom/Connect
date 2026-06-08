'use client'

import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { UserPlus, MessageCircle, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'

export default function DashboardPage() {
  const profile = useAuthStore(state => state.profile)
  const router = useRouter()
  const supabase = createClient()
  const [isMatching, setIsMatching] = useState(false)

  const handleTalkNow = async () => {
    if (!profile) return toast.error('Please complete your profile first')
    setIsMatching(true)
    
    const { data: users, error } = await supabase
      .from('profiles')
      .select('id')
      .neq('id', profile.id)
      .limit(1)

    if (error || !users || users.length === 0) {
      toast.error('No users online right now to match with!')
      setIsMatching(false)
      return
    }

    const matchedUserId = users[0].id

    const newConvId = crypto.randomUUID()
    const { error: convError } = await supabase.from('conversations').insert({ id: newConvId })
    
    if (!convError) {
      await supabase.from('participants').insert([
        { conversation_id: newConvId, user_id: profile.id },
        { conversation_id: newConvId, user_id: matchedUserId }
      ])
      toast.success('Match found! Connecting you...')
      router.push(`/chat/${newConvId}`)
    } else {
      console.error('Conversation error:', convError)
      toast.error(`Failed to create secure room: ${convError?.message || 'Unknown error'}`)
      setIsMatching(false)
    }
  }

  const onlineUsers = [
    { id: 'd1', name: 'Ananya', mood: 'Happy', avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026704d' },
    { id: 'd2', name: 'Rahul', mood: 'Chill', avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026704e' },
    { id: 'd5', name: 'Rohan', mood: 'Focused', avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026704h' },
  ]

  const recentChats = [
    { id: 1, name: 'David', lastMessage: 'Hey, how are you?', time: '2m ago' },
    { id: 2, name: 'Emma', lastMessage: 'Are we still on for later?', time: '1h ago' },
  ]

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  }

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  }

  return (
    <motion.div 
      className="space-y-6"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Hello, {profile?.name || 'Explorer'} 👋
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Ready for a new conversation today?
          </p>
        </div>
      </motion.div>

      <motion.div variants={item}>
        <Card className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 border-none shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 p-8 opacity-20">
            <Sparkles className="w-32 h-32 text-white" />
          </div>
          <CardContent className="p-8 relative z-10 flex flex-col items-start space-y-4">
            <h3 className="text-2xl font-bold text-white">Find a connection</h3>
            <p className="text-white/80 max-w-sm">
              Match instantly with people around the world based on your current mood and interests.
            </p>
            <Button 
              size="lg" 
              onClick={handleTalkNow}
              disabled={isMatching}
              className="bg-white text-purple-600 hover:bg-gray-100 rounded-full px-8 font-semibold shadow-lg"
            >
              {isMatching ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
              Talk Now
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div variants={item}>
          <Card className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20 h-full shadow-lg">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Online Now
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[250px] pr-4">
                <div className="space-y-4">
                  {onlineUsers.map(user => (
                    <div key={user.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer border border-transparent hover:border-gray-200 dark:hover:border-white/10">
                      <div className="flex items-center gap-3">
                        <Avatar className="ring-2 ring-green-500/50 ring-offset-2 ring-offset-background">
                          <AvatarImage src={user.avatar} />
                          <AvatarFallback>{user.name[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm text-gray-900 dark:text-white">{user.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Feeling {user.mood}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="rounded-full h-8 w-8 text-purple-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20">
                        <UserPlus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20 h-full shadow-lg">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-purple-500" />
                Recent Chats
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentChats.map(chat => (
                  <Link key={chat.id} href={`/chat/${chat.id}`}>
                    <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer">
                      <Avatar>
                        <AvatarFallback className="bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300">
                          {chat.name[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm text-gray-900 dark:text-white truncate">{chat.name}</p>
                          <span className="text-xs text-gray-500">{chat.time}</span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{chat.lastMessage}</p>
                      </div>
                    </div>
                  </Link>
                ))}
                <Link href="/chat">
                  <Button variant="outline" className="w-full mt-4 bg-transparent border-dashed">
                    View All Messages
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  )
}
