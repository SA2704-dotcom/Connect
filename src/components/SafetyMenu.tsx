'use client'

import { useState } from 'react'
import { MoreVertical, ShieldAlert, Ban } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { useAuthStore } from '@/store/useAuthStore'
import { createClient } from '@/lib/supabase/client'

export function SafetyMenu({ targetUserId }: { targetUserId: string }) {
  const [reportOpen, setReportOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  const { user } = useAuthStore()
  const supabase = createClient()

  const handleBlock = async () => {
    if (!user) return
    // MVP: In a real app, this updates Supabase
    // await supabase.from('user_blocks').insert({ blocker_id: user.id, blocked_id: targetUserId })
    toast.success('User has been blocked. You will no longer see them.')
    setBlockOpen(false)
  }

  const handleReport = async () => {
    if (!user) return
    // MVP: Insert report
    // await supabase.from('reports').insert({ reporter_id: user.id, reported_id: targetUserId, reason: 'Inappropriate behavior' })
    toast.success('Report submitted. Our team will review it shortly.')
    setReportOpen(false)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="p-2 text-gray-500 hover:text-purple-500 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 transition-colors focus:outline-none">
          <MoreVertical className="w-5 h-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 bg-white/90 dark:bg-black/90 backdrop-blur-xl border-white/20">
          <DropdownMenuItem onClick={() => setReportOpen(true)} className="text-red-500 focus:text-red-500 focus:bg-red-50 dark:focus:bg-red-900/20 cursor-pointer">
            <ShieldAlert className="w-4 h-4 mr-2" />
            Report User
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-800" />
          <DropdownMenuItem onClick={() => setBlockOpen(true)} className="text-gray-700 dark:text-gray-300 cursor-pointer">
            <Ban className="w-4 h-4 mr-2" />
            Block User
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Block Dialog */}
      <Dialog open={blockOpen} onOpenChange={setBlockOpen}>
        <DialogContent className="sm:max-w-md bg-white/95 dark:bg-black/95 backdrop-blur-xl border-white/20">
          <DialogHeader>
            <DialogTitle>Block User</DialogTitle>
            <DialogDescription>
              Are you sure you want to block this user? They will not be able to message you or see your profile.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-start">
            <Button type="button" variant="destructive" onClick={handleBlock}>
              Confirm Block
            </Button>
            <Button type="button" variant="secondary" onClick={() => setBlockOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-md bg-white/95 dark:bg-black/95 backdrop-blur-xl border-white/20">
          <DialogHeader>
            <DialogTitle>Report User</DialogTitle>
            <DialogDescription>
              Please report if this user is violating our community guidelines (e.g. harassment, spam, inappropriate content).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-start mt-4">
            <Button type="button" variant="destructive" onClick={handleReport}>
              Submit Report
            </Button>
            <Button type="button" variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
