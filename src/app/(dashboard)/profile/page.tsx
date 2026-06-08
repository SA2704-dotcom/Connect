'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { TagInput } from '@/components/ui/tag-input'
import { Camera, Upload } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export default function ProfilePage() {
  const { user, profile, setProfile } = useAuthStore()
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(false)

  // Controlled form state
  const [name, setName] = useState('')
  const [age, setAge] = useState<number | ''>('')
  const [mood, setMood] = useState('')
  const [languages, setLanguages] = useState<string[]>([])
  const [interests, setInterests] = useState<string[]>([])
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  // Initialize state when profile loads
  useEffect(() => {
    if (profile) {
      setName(profile.name || '')
      setAge(profile.age || '')
      setMood(profile.mood || '')
      setLanguages(profile.languages || [])
      setInterests(profile.interests || [])
      setAvatarUrl(profile.avatar_url || '')
    }
  }, [profile])

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    try {
      if (!e.target.files || e.target.files.length === 0) return
      if (!user) return
      
      setIsUploading(true)
      const file = e.target.files[0]
      const fileExt = file.name.split('.').pop()
      const filePath = `${user.id}-${Math.random()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      setAvatarUrl(publicUrl)
      toast.success('Avatar uploaded! Make sure to save changes.')
    } catch (error: any) {
      toast.error('Error uploading avatar: ' + error.message)
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!user) return

    setIsLoading(true)
    
    const updates = {
      id: user.id,
      name,
      age: age === '' ? null : age,
      country: 'India',
      mood,
      languages,
      interests,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    }

    const { error, data } = await supabase
      .from('profiles')
      .upsert(updates)
      .select()
      .single()

    if (error) {
      toast.error('Failed to update profile: ' + error.message)
    } else {
      toast.success('Profile updated successfully!')
      setProfile(data)
    }
    
    setIsLoading(false)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Your Profile</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Update your details so others can find and match with you.
        </p>
      </div>

      <Card className="bg-white/50 dark:bg-black/20 backdrop-blur-md border-white/20 shadow-xl">
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Manage your public persona</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-col items-center justify-center mb-6 space-y-4">
              <div className="relative group">
                <Avatar className="w-32 h-32 border-4 border-white dark:border-gray-900 shadow-xl">
                  <AvatarImage src={avatarUrl} />
                  <AvatarFallback className="text-4xl bg-purple-100 text-purple-700">{name?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <label 
                  htmlFor="avatar-upload" 
                  className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity backdrop-blur-sm"
                >
                  {isUploading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Camera className="w-8 h-8" />}
                </label>
                <input 
                  id="avatar-upload"
                  type="file" 
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={isUploading}
                />
              </div>
              <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Profile Picture</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Display Name</Label>
                <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input id="age" name="age" type="number" value={age} onChange={(e) => setAge(e.target.value ? parseInt(e.target.value) : '')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input id="country" name="country" value="India" readOnly className="bg-gray-100 dark:bg-gray-800 text-gray-500 cursor-not-allowed" title="ConnectSphere MVP is currently exclusive to India" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mood">Current Mood</Label>
                <Input id="mood" name="mood" value={mood} onChange={(e) => setMood(e.target.value)} placeholder="e.g. Chill, Happy, Adventurous" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="languages">Languages</Label>
              <TagInput 
                tags={languages} 
                setTags={setLanguages} 
                placeholder="e.g. Tamil, English (Type and press comma or Enter)" 
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="interests">Interests</Label>
              <TagInput 
                tags={interests} 
                setTags={setInterests} 
                placeholder="e.g. Reading, Gaming (Type and press comma or Enter)" 
              />
            </div>

            <Button type="submit" className="w-full sm:w-auto bg-purple-600 hover:bg-purple-700 text-white" disabled={isLoading}>
              {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  )
}
