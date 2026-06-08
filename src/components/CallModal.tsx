'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'sonner'

interface CallModalProps {
  conversationId: string
  targetUserId: string
  isOpen: boolean
  onClose: () => void
  isVideo: boolean
  isCaller: boolean
}

export function CallModal({ conversationId, targetUserId, isOpen, onClose, isVideo, isCaller }: CallModalProps) {
  const { user } = useAuthStore()
  const supabase = createClient()
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(!isVideo)
  const [callStatus, setCallStatus] = useState<'calling' | 'connected' | 'ended'>('calling')

  const pcRef = useRef<RTCPeerConnection | null>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  useEffect(() => {
    if (isOpen) {
      setCallStatus('calling')
      startCall()
    } else {
      endCall(false, true) // silent close if just unmounting
    }
  }, [isOpen])

  const startCall = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: isVideo,
        audio: true
      })
      setStream(mediaStream)
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = mediaStream
      }
      
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      })
      pcRef.current = pc

      mediaStream.getTracks().forEach(track => pc.addTrack(track, mediaStream))

      pc.ontrack = (event) => {
        if (remoteVideoRef.current && remoteVideoRef.current.srcObject !== event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0]
        }
        setCallStatus('connected')
        toast.success('Call connected!')
      }

      const channel = supabase.channel(`webrtc_${conversationId}`)
      channelRef.current = channel

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          channel.send({
            type: 'broadcast',
            event: 'signaling',
            payload: { type: 'candidate', candidate: event.candidate, senderId: user?.id }
          })
        }
      }

      channel.on('broadcast', { event: 'signaling' }, async ({ payload }) => {
        if (payload.senderId === user?.id) return

        try {
          if (payload.type === 'offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.offer))
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            channel.send({
              type: 'broadcast',
              event: 'signaling',
              payload: { type: 'answer', answer, senderId: user?.id }
            })
          } else if (payload.type === 'answer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.answer))
          } else if (payload.type === 'candidate') {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate))
          } else if (payload.type === 'end') {
            endCall(true)
          }
        } catch (e) {
          console.error("WebRTC Error:", e)
        }
      })

      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && isCaller) {
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          channel.send({
            type: 'broadcast',
            event: 'signaling',
            payload: { type: 'offer', offer, senderId: user?.id }
          })
        }
      })
      
    } catch (err) {
      console.error(err)
      toast.error('Failed to access camera/microphone')
      onClose()
    }
  }

  const endCall = (remoteEnded = false, silent = false) => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
    }
    setStream(null)
    
    if (pcRef.current) {
      pcRef.current.close()
      pcRef.current = null
    }

    if (channelRef.current) {
      if (!remoteEnded && !silent) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'signaling',
          payload: { type: 'end', senderId: user?.id }
        })
      }
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }

    if (!silent) {
      setCallStatus('ended')
      onClose()
    }
  }

  const toggleMute = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => track.enabled = !track.enabled)
      setIsMuted(!isMuted)
    }
  }

  const toggleCamera = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => track.enabled = !track.enabled)
      setIsCameraOff(!isCameraOff)
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      >
        <div className="relative w-full max-w-4xl bg-gray-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center min-h-[60vh] border border-white/10">
          
          {/* Main Video Area (Remote or Local if calling) */}
          <div className="absolute inset-0 flex items-center justify-center">
            {callStatus === 'calling' ? (
              <div className="flex flex-col items-center">
                <div className="w-24 h-24 bg-purple-600 rounded-full animate-ping opacity-20 absolute" />
                <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center z-10 shadow-lg">
                  <Phone className="w-10 h-10 text-white animate-pulse" />
                </div>
                <p className="text-white mt-6 font-medium text-lg">Calling...</p>
              </div>
            ) : (
              <div className="w-full h-full bg-black flex items-center justify-center">
                {/* Remote Video element goes here */}
                <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <p className="text-white/50 text-xl absolute">Connected securely end-to-end</p>
              </div>
            )}
          </div>

          {/* Local Video PIP */}
          {isVideo && (
            <div className="absolute bottom-24 right-6 w-32 h-48 bg-black rounded-2xl overflow-hidden shadow-xl border-2 border-white/20 z-20">
              <video 
                ref={localVideoRef} 
                autoPlay 
                playsInline 
                muted 
                className={`w-full h-full object-cover ${isCameraOff ? 'hidden' : ''}`} 
              />
              {isCameraOff && (
                <div className="w-full h-full flex items-center justify-center bg-gray-800">
                  <VideoOff className="w-8 h-8 text-white/50" />
                </div>
              )}
            </div>
          )}

          {/* Controls Bar */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex items-center gap-4 bg-black/50 backdrop-blur-md px-6 py-4 rounded-full border border-white/10 z-30">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={toggleMute}
              className={`rounded-full w-12 h-12 border-none ${isMuted ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </Button>
            
            <Button 
              variant="outline" 
              size="icon" 
              onClick={toggleCamera}
              className={`rounded-full w-12 h-12 border-none ${isCameraOff ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </Button>

            <Button 
              variant="destructive" 
              size="icon" 
              onClick={() => endCall(false)}
              className="rounded-full w-14 h-14 shadow-lg shadow-red-500/20 hover:scale-105 transition-transform"
            >
              <PhoneOff className="w-6 h-6" />
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
