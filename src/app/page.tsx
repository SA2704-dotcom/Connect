import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, Globe, MessageSquareHeart } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-purple-600/30 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-pink-600/30 blur-[120px] rounded-full pointer-events-none" />

      <header className="px-6 py-6 flex items-center justify-between z-10">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
          ConnectSphere
        </h1>
        <div className="space-x-4">
          <Link href="/login">
            <Button variant="ghost" className="text-white hover:text-white/80">Log In</Button>
          </Link>
          <Link href="/signup">
            <Button className="bg-white text-black hover:bg-white/90 rounded-full px-6">Sign Up</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 z-10">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-purple-300 mb-8 backdrop-blur-md">
          <Sparkles className="w-4 h-4" />
          <span>The next generation of social discovery</span>
        </div>
        
        <h2 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 max-w-4xl leading-tight">
          Have meaningful <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-500 to-red-500">
            conversations
          </span>
        </h2>
        
        <p className="text-lg md:text-xl text-white/60 mb-10 max-w-2xl">
          Match with real humans around the world based on your current mood, interests, and languages. Say goodbye to superficial swiping.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-md">
          <Link href="/signup" className="w-full">
            <Button size="lg" className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-full text-lg h-14 shadow-xl shadow-purple-500/20 border-0">
              Get Started
            </Button>
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl w-full text-left">
          <div className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-sm">
            <div className="bg-purple-500/20 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <Globe className="text-purple-400 w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Global Matchmaking</h3>
            <p className="text-white/60">Connect with native speakers and learn new languages through real-time text chat.</p>
          </div>
          <div className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-sm">
            <div className="bg-pink-500/20 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <MessageSquareHeart className="text-pink-400 w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Mood-based Discovery</h3>
            <p className="text-white/60">Feeling adventurous or want a chill chat? We match you with people on the same wavelength.</p>
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-white/40 text-sm z-10">
        © {new Date().getFullYear()} ConnectSphere. All rights reserved.
      </footer>
    </div>
  )
}
