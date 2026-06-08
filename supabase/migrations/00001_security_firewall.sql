-- ========================================================
-- FIREWALL & SECURITY RULES (ROW LEVEL SECURITY)
-- ========================================================

-- Enable RLS on all tables to act as a database firewall
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;

-- 1. Profiles Firewall
-- Users can read all verified profiles (for discovering matches)
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (verified = true);

-- Users can only update their OWN profile
CREATE POLICY "Users can insert their own profile." ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile." ON public.profiles
  FOR UPDATE USING (auth.uid() = id);


-- 2. Conversations Firewall
-- Users can only see conversations they are a participant in
CREATE POLICY "Users can see their conversations" ON public.conversations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.participants
      WHERE conversation_id = id AND user_id = auth.uid()
    )
  );


-- 3. Messages Firewall
-- Users can only read messages from conversations they are a part of
CREATE POLICY "Users can read messages in their conversations" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.participants
      WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()
    )
  );

-- Users can only send messages to conversations they are a part of, and only as themselves
CREATE POLICY "Users can insert messages in their conversations" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.participants
      WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()
    )
  );

-- 4. Supabase Storage Security (Photos)
-- Assuming we create a bucket called 'secure-avatars'
INSERT INTO storage.buckets (id, name, public) VALUES ('secure-avatars', 'secure-avatars', false) ON CONFLICT DO NOTHING;

-- Storage Firewall: Users can only upload their own avatars
CREATE POLICY "Users can upload their own avatar" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'secure-avatars' AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage Firewall: Nobody can read original photos except the owner (The public only sees the cartoonified Data URL saved in DB)
CREATE POLICY "Users can read their own original avatar" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'secure-avatars' AND auth.uid()::text = (storage.foldername(name))[1]
  );
