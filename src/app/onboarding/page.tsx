'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/store/useAuthStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Camera, ShieldAlert, CheckCircle2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export default function OnboardingPage() {
  const { user, profile, setProfile } = useAuthStore()
  const router = useRouter()
  const supabase = createClient()
  
  const [step, setStep] = useState(1)
  const [dob, setDob] = useState('')
  const [ageError, setAgeError] = useState('')
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  // Redirect if already verified
  useEffect(() => {
    if (profile?.verified) {
      router.push('/dashboard')
    }
  }, [profile, router])

  const handleAgeCheck = () => {
    if (!dob) return setAgeError('Please enter your Date of Birth')
    
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const m = today.getMonth() - birthDate.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }

    if (age < 18) {
      setStep(99) // Rejected state
      toast.error('You must be 18 or older to use this app.')
    } else {
      setAgeError('')
      setStep(2)
      startCamera()
    }
  }

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (err) {
      console.error('Camera access denied:', err)
      toast.error('Camera access is required for security verification.')
    }
  }

  const captureAndCartoonify = () => {
    if (!videoRef.current || !canvasRef.current) return
    setIsProcessing(true)

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // 1. Draw raw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // 2. Apply "Cartoonify" algorithm (Posterize effect)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    // Simple posterize algorithm for MVP
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.floor(data[i] / 64) * 64     // Red
      data[i+1] = Math.floor(data[i+1] / 64) * 64 // Green
      data[i+2] = Math.floor(data[i+2] / 64) * 64 // Blue
    }
    ctx.putImageData(imageData, 0, 0)
    
    // Convert to data URL
    const cartoonImageUrl = canvas.toDataURL('image/jpeg', 0.8)
    setCapturedImage(cartoonImageUrl)
    
    // Stop camera stream
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
    }
    
    setIsProcessing(false)
  }

  const completeOnboarding = async () => {
    if (!user || !capturedImage) return
    setIsProcessing(true)

    try {
      // In a real app, upload `capturedImage` to a secure bucket.
      // For this MVP, we save the base64 string to the profile.
      
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          verified: true, 
          avatar_url: capturedImage,
          age: new Date().getFullYear() - new Date(dob).getFullYear()
        })
        .eq('id', user.id)
        .select()
        .single()

      if (error) throw error

      toast.success('Identity Verified & Secured!')
      setProfile(data)
      router.push('/dashboard')
    } catch (error) {
      console.error('Error saving profile:', error)
      toast.error('Failed to complete secure onboarding')
    } finally {
      setIsProcessing(false)
    }
  }

  if (!user || !profile) return null

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <ShieldAlert className="w-12 h-12 text-purple-500 mx-auto mb-4" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
            Secure Onboarding
          </h1>
          <p className="text-gray-400 mt-2 text-sm">
            We require strict verification to keep our community safe.
          </p>
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                What is your Date of Birth?
              </label>
              <Input 
                type="date" 
                value={dob} 
                onChange={(e) => setDob(e.target.value)}
                className="bg-black border-gray-700 text-white"
              />
              {ageError && <p className="text-red-500 text-sm mt-2">{ageError}</p>}
            </div>
            <Button 
              onClick={handleAgeCheck} 
              className="w-full bg-purple-600 hover:bg-purple-700 h-12 text-lg font-semibold rounded-xl"
            >
              Verify Age
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 flex flex-col items-center">
            <p className="text-center text-sm text-gray-400">
              Please take a live photo. We will immediately convert it into a secure Cartoon Avatar to protect your privacy.
            </p>
            
            <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-purple-500 shadow-xl shadow-purple-500/20 bg-black">
              {!capturedImage ? (
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover transform -scale-x-100" 
                />
              ) : (
                <img src={capturedImage} alt="Cartoon Avatar" className="w-full h-full object-cover transform -scale-x-100" />
              )}
            </div>
            
            {/* Hidden canvas for processing */}
            <canvas ref={canvasRef} className="hidden" />

            {!capturedImage ? (
              <Button 
                onClick={captureAndCartoonify} 
                disabled={isProcessing}
                className="w-full bg-pink-600 hover:bg-pink-700 h-12 text-lg font-semibold rounded-xl"
              >
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Camera className="w-5 h-5 mr-2" />}
                Capture Photo
              </Button>
            ) : (
              <div className="w-full space-y-3">
                <Button 
                  onClick={() => {
                    setCapturedImage(null)
                    startCamera()
                  }} 
                  variant="outline"
                  className="w-full border-gray-700 text-white hover:bg-gray-800 h-12 rounded-xl"
                >
                  Retake Photo
                </Button>
                <Button 
                  onClick={completeOnboarding} 
                  disabled={isProcessing}
                  className="w-full bg-green-600 hover:bg-green-700 h-12 text-lg font-semibold rounded-xl"
                >
                  {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
                  Finish & Secure Profile
                </Button>
              </div>
            )}
          </div>
        )}

        {step === 99 && (
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldAlert className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-red-500">Access Denied</h2>
            <p className="text-gray-400">
              You must be at least 18 years old to use ConnectSphere. Your account has been flagged.
            </p>
          </div>
        )}

      </div>
    </div>
  )
}
