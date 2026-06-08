-- Enable the "uuid-ossp" extension for UUID generation
create extension if not exists "uuid-ossp";

-- PROFILES TABLE
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  name text,
  age int,
  country text,
  languages text[], -- Array of languages spoken
  interests text[], -- Array of interests
  mood text,
  avatar_url text,
  verified boolean default false,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- CONVERSATIONS TABLE
create table conversations (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- PARTICIPANTS TABLE
create table participants (
  conversation_id uuid references conversations on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  last_read_at timestamp with time zone default timezone('utc'::text, now()),
  primary key (conversation_id, user_id)
);

-- MESSAGES TABLE
create table messages (
  id uuid default uuid_generate_v4() primary key,
  conversation_id uuid references conversations on delete cascade not null,
  sender_id uuid references profiles(id) on delete cascade not null,
  content text not null,
  status text default 'sent', -- 'sent', 'delivered', 'read'
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- BLOCKS TABLE
create table user_blocks (
  blocker_id uuid references profiles(id) on delete cascade not null,
  blocked_id uuid references profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  primary key (blocker_id, blocked_id)
);

-- REPORTS TABLE
create table reports (
  id uuid default uuid_generate_v4() primary key,
  reporter_id uuid references profiles(id) on delete cascade not null,
  reported_id uuid references profiles(id) on delete cascade not null,
  reason text not null,
  status text default 'pending', -- 'pending', 'reviewed', 'resolved'
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Set up Row Level Security (RLS)
alter table profiles enable row level security;
alter table conversations enable row level security;
alter table participants enable row level security;
alter table messages enable row level security;
alter table user_blocks enable row level security;
alter table reports enable row level security;

-- Profiles: Anyone can view profiles (except blocked users - logic can be handled in app or advanced RLS)
-- User can update their own profile
create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);
create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- Conversations & Participants
create policy "Users can view their conversations" on conversations
  for select using (
    exists (
      select 1 from participants
      where conversation_id = conversations.id
      and user_id = auth.uid()
    )
  );
create policy "Users can view their participations" on participants
  for select using (user_id = auth.uid() or exists (
    select 1 from participants p2 where p2.conversation_id = participants.conversation_id and p2.user_id = auth.uid()
  ));
create policy "Users can insert into participants if creating a conversation" on participants
  for insert with check (true); 
create policy "Anyone authenticated can create a conversation" on conversations
  for insert with check (auth.role() = 'authenticated');

-- Messages
create policy "Users can view messages in their conversations" on messages
  for select using (
    exists (
      select 1 from participants
      where conversation_id = messages.conversation_id
      and user_id = auth.uid()
    )
  );
create policy "Users can insert messages in their conversations" on messages
  for insert with check (
    auth.uid() = sender_id and
    exists (
      select 1 from participants
      where conversation_id = messages.conversation_id
      and user_id = auth.uid()
    )
  );
create policy "Users can update status of messages in their conversations" on messages
  for update using (
    exists (
      select 1 from participants
      where conversation_id = messages.conversation_id
      and user_id = auth.uid()
    )
  );

-- Function to handle new user signups via Supabase Auth
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to call handle_new_user when a user signs up
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Realtime Setup
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table conversations;
alter publication supabase_realtime add table profiles;
