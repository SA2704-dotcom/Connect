'use client'

import React, { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { encryptMessage, decryptMessage } from '@/lib/crypto'
import { scanMessage } from '@/lib/automod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Send, ArrowLeft, Phone, Video } from 'lucide-react'
import Link from 'next/link'
import { SafetyMenu } from '@/components/SafetyMenu'
import { CallModal } from '@/components/CallModal'

type Message = {
  id: string
  content: string
  sender_id: string
  created_at: string
}

export default function ChatRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: conversationId } = React.use(params)
  const { user } = useAuthStore()
  const supabase = createClient()
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  
  // Calling State
  const [isCallModalOpen, setIsCallModalOpen] = useState(false)
  const [isVideoCall, setIsVideoCall] = useState(false)
  const [isCaller, setIsCaller] = useState(false)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  const startCall = (video: boolean) => {
    setIsVideoCall(video)
    setIsCaller(true)
    setIsCallModalOpen(true)
    
    // Notify the other user
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'incoming-call',
        payload: { isVideo: video, senderId: user?.id }
      })
    }
  }

  useEffect(() => {
    if (!user) return

    // Fetch initial messages and decrypt them
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
      
      if (data) {
        // Decrypt all fetched messages
        const decryptedMsgs = await Promise.all(
          data.map(async (msg) => ({
            ...msg,
            content: await decryptMessage(msg.content)
          }))
        )
        setMessages(decryptedMsgs)
      }
    }

    fetchMessages()

    // Subscribe to new messages and signaling
    const channel = supabase
      .channel(`chat_${conversationId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        async (payload) => {
          const newMsg = payload.new as Message
          newMsg.content = await decryptMessage(newMsg.content)
          setMessages((prev) => [...prev, newMsg])
        }
      )
      .on('broadcast', { event: 'incoming-call' }, ({ payload }) => {
        if (payload.senderId !== user.id) {
          setIsVideoCall(payload.isVideo)
          setIsCaller(false)
          setIsCallModalOpen(true)
        }
      })
      .subscribe()
      
    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, conversationId, supabase])

  // Scroll to bottom on new message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !user) return

    // 1. Run through Auto-Mod BEFORE encrypting or sending
    const modResult = scanMessage(newMessage)
    if (!modResult.isSafe) {
      toast.error(modResult.reason || 'Message blocked by Auto-Mod')
      return
    }

    const tempMessage = {
      id: crypto.randomUUID(),
      content: newMessage,
      sender_id: user.id,
      created_at: new Date().toISOString()
    }
    
    setNewMessage('')
    
    // Encrypt the message content before saving it to the database
    const encryptedContent = await encryptMessage(tempMessage.content)

    // For MVP, if conversationId is 'mock', just append locally
    if (conversationId === 'mock') {
      setMessages(prev => [...prev, tempMessage])
      return
    }

    // Insert into DB with encrypted content
    await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content: encryptedContent
    })
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-80px)] -mt-4 -mx-4 md:m-0 md:rounded-2xl bg-white/50 dark:bg-black/20 backdrop-blur-md border border-gray-200 dark:border-white/10 overflow-hidden shadow-xl">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10 bg-white/80 dark:bg-black/50 backdrop-blur-xl z-10">
        <div className="flex items-center gap-3">
          <Link href="/chat">
            <Button variant="ghost" size="icon" className="md:hidden">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <Avatar className="w-10 h-10 border border-gray-200 dark:border-gray-800">
            <AvatarFallback className="bg-purple-100 text-purple-700">U</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold leading-none mb-1">User {conversationId.slice(0,4)}</h3>
            <span className="text-xs text-green-500 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500"></span> Online
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => startCall(false)}
            className="text-gray-400 hover:text-purple-500 hidden sm:flex"
          >
            <Phone className="w-5 h-5" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => startCall(true)}
            className="text-gray-400 hover:text-purple-500 hidden sm:flex"
          >
            <Video className="w-5 h-5" />
          </Button>
          <SafetyMenu targetUserId={conversationId} />
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((msg, i) => {
            const isMe = msg.sender_id === user?.id
            return (
              <motion.div
                key={msg.id || i}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[75%] px-4 py-2.5 rounded-2xl shadow-sm ${
                    isMe 
                      ? 'bg-gradient-to-br from-purple-600 to-pink-500 text-white rounded-br-none' 
                      : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-bl-none border border-gray-100 dark:border-gray-700'
                  }`}
                >
                  <p className="text-sm">{msg.content}</p>
                </div>
                <span className="text-[10px] text-gray-400 mt-1 px-1">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </motion.div>
            )
          })}
        </AnimatePresence>
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white/80 dark:bg-black/50 backdrop-blur-xl border-t border-gray-200 dark:border-white/10">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <Input 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..." 
            className="flex-1 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 rounded-full px-4 h-11"
          />
          <Button 
            type="submit" 
            size="icon" 
            className="h-11 w-11 rounded-full bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/20 shrink-0"
            disabled={!newMessage.trim()}
          >
            <Send className="w-5 h-5 ml-1" />
          </Button>
        </form>
      </div>

      <CallModal 
        conversationId={conversationId}
        targetUserId={'placeholder'}
        isOpen={isCallModalOpen}
        onClose={() => setIsCallModalOpen(false)}
        isVideo={isVideoCall}
        isCaller={isCaller}
      />
    </div>
  )
}
