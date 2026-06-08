'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Shield, Ban, CheckCircle } from 'lucide-react'

export default function AdminDashboard() {
  const { profile } = useAuthStore()
  const supabase = createClient()
  const router = useRouter()
  const [profiles, setProfiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile && !profile.is_admin) {
      router.push('/dashboard')
      return
    }

    async function fetchProfiles() {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        
      if (!error && data) {
        setProfiles(data)
      }
      setLoading(false)
    }

    if (profile?.is_admin) {
      fetchProfiles()
    }
  }, [profile, router, supabase])

  const toggleBan = async (userId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_banned: !currentStatus })
      .eq('id', userId)

    if (error) {
      toast.error('Failed to update user status')
    } else {
      toast.success(`User ${!currentStatus ? 'banned' : 'unbanned'} successfully`)
      setProfiles(prev => prev.map(p => p.id === userId ? { ...p, is_banned: !currentStatus } : p))
    }
  }

  if (!profile?.is_admin) return null

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
          <Shield className="w-6 h-6 text-purple-600 dark:text-purple-400" />
        </div>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Admin Dashboard</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Manage users and platform security.</p>
        </div>
      </div>

      <Card className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20">
        <CardHeader>
          <CardTitle>User Management</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading users...</p>
          ) : (
            <div className="space-y-4">
              {profiles.map(p => (
                <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-white/60 dark:bg-black/40 border border-gray-100 dark:border-white/5">
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={p.avatar_url} />
                      <AvatarFallback>{p.name?.[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-semibold flex items-center gap-2">
                        {p.name}
                        {p.is_admin && <Badge variant="default" className="bg-purple-500 text-white border-0">Admin</Badge>}
                        {p.is_banned && <Badge variant="destructive">Banned</Badge>}
                      </h4>
                      <p className="text-xs text-gray-500">{p.id}</p>
                    </div>
                  </div>
                  {!p.is_admin && (
                    <Button 
                      variant={p.is_banned ? "outline" : "destructive"} 
                      size="sm"
                      onClick={() => toggleBan(p.id, p.is_banned)}
                    >
                      {p.is_banned ? <CheckCircle className="w-4 h-4 mr-2" /> : <Ban className="w-4 h-4 mr-2" />}
                      {p.is_banned ? 'Unban' : 'Ban User'}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
