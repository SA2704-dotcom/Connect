'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence, useAnimation, useMotionValue, useTransform } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { MessageCircle, X, Search, Filter } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const INDIAN_LANGUAGES = ['All', 'Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam', 'Gujarati']

const DUMMY_PROFILES: Profile[] = [
  { id: 'd1', name: 'Ananya', age: 24, country: 'India', mood: 'Happy', avatar_url: 'https://i.pravatar.cc/150?u=a042581f4e29026704d', interests: ['Music', 'Travel'], languages: ['Tamil', 'English'] },
  { id: 'd2', name: 'Rahul', age: 27, country: 'India', mood: 'Chill', avatar_url: 'https://i.pravatar.cc/150?u=a042581f4e29026704e', interests: ['Cricket', 'Movies'], languages: ['Hindi', 'English'] },
  { id: 'd3', name: 'Karthik', age: 25, country: 'India', mood: 'Adventurous', avatar_url: 'https://i.pravatar.cc/150?u=a042581f4e29026704f', interests: ['Photography', 'Food'], languages: ['Telugu', 'English'] },
  { id: 'd4', name: 'Priya', age: 22, country: 'India', mood: 'Creative', avatar_url: 'https://i.pravatar.cc/150?u=a042581f4e29026704g', interests: ['Art', 'Dance'], languages: ['Malayalam', 'English'] },
  { id: 'd5', name: 'Rohan', age: 26, country: 'India', mood: 'Focused', avatar_url: 'https://i.pravatar.cc/150?u=a042581f4e29026704h', interests: ['Tech', 'Gaming'], languages: ['Gujarati', 'Hindi', 'English'] },
  { id: 'd6', name: 'Deepa', age: 23, country: 'India', mood: 'Relaxed', avatar_url: 'https://i.pravatar.cc/150?u=a042581f4e29026704i', interests: ['Reading', 'Yoga'], languages: ['Tamil', 'Telugu'] },
]

type Profile = {
  id: string
  name: string
  age: number
  country: string
  mood: string
  avatar_url: string
  interests: string[]
  languages: string[]
}

export default function DiscoverPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const router = useRouter()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLanguage, setSelectedLanguage] = useState('All')

  useEffect(() => {
    async function fetchProfiles() {
      if (!user) return
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user.id)
        .limit(20)

      if (error) {
        toast.error('Failed to load profiles from database')
        setProfiles(DUMMY_PROFILES)
      } else {
        setProfiles([...(data || []), ...DUMMY_PROFILES])
      }
      setLoading(false)
    }

    fetchProfiles()
  }, [user, supabase])

  const handleConnect = async (targetId: string) => {
    if (!user) return
    
    if (targetId.startsWith('d')) {
      toast.success('Connection request sent! (Mock profile)')
      setProfiles(prev => prev.filter(p => p.id !== targetId))
      return
    }

    const { data: existingParticipant } = await supabase
      .from('participants')
      .select('conversation_id')
      .eq('user_id', user.id)

    if (existingParticipant && existingParticipant.length > 0) {
      const myConvIds = existingParticipant.map(p => p.conversation_id)
      
      const { data: commonConv } = await supabase
        .from('participants')
        .select('conversation_id')
        .eq('user_id', targetId)
        .in('conversation_id', myConvIds)
        .limit(1)

      if (commonConv && commonConv.length > 0) {
        toast.success('Conversation resumed!')
        router.push(`/chat/${commonConv[0].conversation_id}`)
        return
      }
    }

    const newConvId = crypto.randomUUID()
    const { error: convErr } = await supabase
      .from('conversations')
      .insert({ id: newConvId })

    if (convErr) {
      toast.error('Failed to create conversation')
      return
    }

    const { error: partErr } = await supabase
      .from('participants')
      .insert([
        { conversation_id: newConvId, user_id: user.id },
        { conversation_id: newConvId, user_id: targetId }
      ])

    if (partErr) {
      toast.error('Failed to add participants')
      return
    }

    toast.success('Connected! Say Hi!')
    router.push(`/chat/${newConvId}`)
  }

  const handleSkip = (targetId: string) => {
    setProfiles(prev => prev.filter(p => p.id !== targetId))
  }

  const filteredProfiles = selectedLanguage === 'All' 
    ? profiles 
    : profiles.filter(p => p.languages?.includes(selectedLanguage))

  const stackProfiles = filteredProfiles.slice(0, 3).reverse()

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Discover</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Find people with similar interests and languages.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="bg-white/50 dark:bg-black/20 backdrop-blur-md cursor-not-allowed opacity-50">
            <Search className="w-4 h-4 mr-2" />
            Search
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-white/50 px-2.5 h-7 text-[0.8rem] font-medium transition-all hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 dark:border-input dark:bg-black/20 dark:hover:bg-input/50 backdrop-blur-md cursor-pointer">
              <Filter className="w-3.5 h-3.5" />
              {selectedLanguage === 'All' ? 'Filter by Language' : selectedLanguage}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-white/90 dark:bg-black/90 backdrop-blur-xl">
              {INDIAN_LANGUAGES.map(lang => (
                <DropdownMenuItem key={lang} onClick={() => setSelectedLanguage(lang)} className="cursor-pointer">
                  {lang}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20">
              <CardContent className="p-6 flex flex-col items-center space-y-4">
                <Skeleton className="w-24 h-24 rounded-full" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex gap-2 w-full mt-4">
                  <Skeleton className="h-10 flex-1" />
                  <Skeleton className="h-10 flex-1" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="text-center py-20">
          <div className="bg-purple-100 dark:bg-purple-900/30 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-10 h-10 text-purple-500" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No profiles found</h3>
          <p className="text-gray-500">Check back later or try a different language filter.</p>
        </div>
      ) : (
        <div className="relative w-full max-w-md mx-auto h-[600px] mt-10">
          <AnimatePresence mode="popLayout">
            {stackProfiles.map((profile, i) => {
              const isTop = i === stackProfiles.length - 1
              return (
              <motion.div
                key={profile.id}
                className="absolute top-0 left-0 w-full"
                initial={{ opacity: 0, scale: 0.8, y: 50 }}
                animate={{ 
                  opacity: 1, 
                  scale: isTop ? 1 : 0.95 - (stackProfiles.length - 1 - i) * 0.05, 
                  y: isTop ? 0 : (stackProfiles.length - 1 - i) * 20 
                }}
                exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                drag={isTop ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={1}
                onDragEnd={(e, info) => {
                  if (info.offset.x > 100) {
                    handleConnect(profile.id)
                  } else if (info.offset.x < -100) {
                    handleSkip(profile.id)
                  }
                }}
                whileDrag={{ scale: 1.05, cursor: "grabbing" }}
                style={{ zIndex: i }}
              >
                <Card className="bg-white/80 dark:bg-black/60 backdrop-blur-xl border-white/20 overflow-hidden shadow-2xl transition-shadow duration-300 h-[500px] flex flex-col cursor-grab active:cursor-grabbing">
                  <div className="h-32 bg-gradient-to-r from-purple-500 to-pink-500 shrink-0" />
                  <CardContent className="p-6 relative pt-0 flex-1 flex flex-col">
                    <div className="flex justify-center -mt-16 mb-4 shrink-0">
                      <Avatar className="w-32 h-32 border-4 border-white dark:border-gray-900 shadow-xl bg-white">
                        <AvatarImage src={profile.avatar_url} />
                        <AvatarFallback className="text-3xl">{profile.name?.[0]}</AvatarFallback>
                      </Avatar>
                    </div>
                    
                    <div className="text-center mb-4 shrink-0">
                      <h3 className="text-2xl font-bold truncate">
                        {profile.name} {profile.age && <span className="text-gray-500 font-normal">, {profile.age}</span>}
                      </h3>
                      <p className="text-md text-gray-500 dark:text-gray-400 truncate">
                        {profile.country || 'Unknown Location'}
                      </p>
                      {profile.mood && (
                        <Badge variant="secondary" className="mt-3 bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 text-sm py-1 px-3">
                          Feeling {profile.mood}
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-4 flex-1 overflow-y-auto min-h-0">
                      {profile.languages && profile.languages.length > 0 && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Speaks</p>
                          <div className="flex flex-wrap gap-2">
                            {profile.languages.map(lang => (
                              <Badge key={lang} variant="outline" className="text-sm py-1">{lang}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {profile.interests && profile.interests.length > 0 && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Interests</p>
                          <div className="flex flex-wrap gap-2">
                            {profile.interests.map(interest => (
                              <Badge key={interest} variant="outline" className="text-sm py-1">{interest}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-4 pt-4 shrink-0 mt-auto border-t border-gray-100 dark:border-white/10">
                      <Button 
                        variant="outline" 
                        size="lg"
                        className="flex-1 h-14 rounded-2xl border-gray-200 text-gray-600 hover:bg-red-50 hover:text-red-500 hover:border-red-200 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-red-900/20"
                        onClick={() => handleSkip(profile.id)}
                      >
                        <X className="w-6 h-6" />
                      </Button>
                      <Button 
                        size="lg"
                        className="flex-1 h-14 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white border-0 shadow-xl shadow-purple-500/30"
                        onClick={() => handleConnect(profile.id)}
                      >
                        <MessageCircle className="w-6 h-6 mr-2" />
                        Say Hi
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )})}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
