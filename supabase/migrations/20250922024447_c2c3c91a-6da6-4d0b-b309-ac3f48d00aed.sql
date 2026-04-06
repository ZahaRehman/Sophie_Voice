-- Create user roles enum
CREATE TYPE public.user_role AS ENUM ('user', 'admin');

-- Create profiles table for user management
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role user_role DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Create function to check demo link validity
CREATE OR REPLACE FUNCTION public.is_valid_demo_token(claim_id_param TEXT, token_param TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.demo_links 
    WHERE claim_id = claim_id_param 
    AND token = token_param 
    AND expires_at > now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Profiles table policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Fix claims table RLS policies
DROP POLICY IF EXISTS "Anyone can create claims" ON public.claims;
DROP POLICY IF EXISTS "Anyone can delete claims" ON public.claims;
DROP POLICY IF EXISTS "Anyone can update claims" ON public.claims;
DROP POLICY IF EXISTS "Anyone can view claims" ON public.claims;

-- New secure claims policies
CREATE POLICY "Admins can manage all claims"
  ON public.claims FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users can view their own claims"
  ON public.claims FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND 
    claimant_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Demo users can view claims with valid token"
  ON public.claims FOR SELECT
  USING (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = claims.claim_id 
      AND dl.expires_at > now()
    )
  );

-- Fix conversations table RLS policies  
DROP POLICY IF EXISTS "Anyone can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Anyone can update conversations" ON public.conversations;
DROP POLICY IF EXISTS "Anyone can view conversations" ON public.conversations;

-- New secure conversations policies
CREATE POLICY "Admins can manage all conversations"
  ON public.conversations FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users can view their own conversations"
  ON public.conversations FOR SELECT
  USING (
    auth.uid() IS NOT NULL AND
    claim_id IN (
      SELECT claim_id FROM public.claims 
      WHERE claimant_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Demo users can create conversations with valid claim"
  ON public.conversations FOR INSERT
  WITH CHECK (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = conversations.claim_id 
      AND dl.expires_at > now()
    )
  );

CREATE POLICY "Demo users can update their conversations"
  ON public.conversations FOR UPDATE
  USING (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = conversations.claim_id 
      AND dl.expires_at > now()
    )
  );

CREATE POLICY "Demo users can view conversations with valid token"
  ON public.conversations FOR SELECT
  USING (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = conversations.claim_id 
      AND dl.expires_at > now()
    )
  );

-- Fix conversation_messages table RLS policies
DROP POLICY IF EXISTS "Anyone can create conversation messages" ON public.conversation_messages;
DROP POLICY IF EXISTS "Anyone can view conversation messages" ON public.conversation_messages;

-- New secure conversation_messages policies
CREATE POLICY "Admins can manage all messages"
  ON public.conversation_messages FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users can view messages for their conversations"
  ON public.conversation_messages FOR SELECT
  USING (
    conversation_id IN (
      SELECT id FROM public.conversations c
      WHERE c.claim_id IN (
        SELECT claim_id FROM public.claims 
        WHERE claimant_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
      )
    )
  );

CREATE POLICY "Demo users can create messages for valid conversations"
  ON public.conversation_messages FOR INSERT
  WITH CHECK (
    conversation_id IN (
      SELECT id FROM public.conversations c
      WHERE EXISTS (
        SELECT 1 FROM public.demo_links dl 
        WHERE dl.claim_id = c.claim_id 
        AND dl.expires_at > now()
      )
    )
  );

CREATE POLICY "Demo users can view messages with valid token"
  ON public.conversation_messages FOR SELECT
  USING (
    auth.uid() IS NULL AND
    conversation_id IN (
      SELECT id FROM public.conversations c
      WHERE EXISTS (
        SELECT 1 FROM public.demo_links dl 
        WHERE dl.claim_id = c.claim_id 
        AND dl.expires_at > now()
      )
    )
  );

-- Fix evidence table RLS policies
DROP POLICY IF EXISTS "Anyone can create evidence" ON public.evidence;
DROP POLICY IF EXISTS "Anyone can delete evidence" ON public.evidence;
DROP POLICY IF EXISTS "Anyone can update evidence" ON public.evidence;
DROP POLICY IF EXISTS "Anyone can view evidence" ON public.evidence;

-- New secure evidence policies
CREATE POLICY "Admins can manage all evidence"
  ON public.evidence FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users can manage evidence for their claims"
  ON public.evidence FOR ALL
  USING (
    claim_id IN (
      SELECT claim_id FROM public.claims 
      WHERE claimant_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Demo users can manage evidence with valid token"
  ON public.evidence FOR ALL
  USING (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = evidence.claim_id 
      AND dl.expires_at > now()
    )
  );

-- Fix demo_links table RLS policies
DROP POLICY IF EXISTS "Anyone can create demo_links" ON public.demo_links;
DROP POLICY IF EXISTS "Anyone can delete demo_links" ON public.demo_links;
DROP POLICY IF EXISTS "Anyone can update demo_links" ON public.demo_links;
DROP POLICY IF EXISTS "Anyone can view demo_links" ON public.demo_links;

-- New secure demo_links policies (only admins can manage)
CREATE POLICY "Only admins can manage demo links"
  ON public.demo_links FOR ALL
  USING (public.is_admin());

-- Fix appointments table RLS policies
DROP POLICY IF EXISTS "Anyone can create appointments" ON public.appointments;
DROP POLICY IF EXISTS "Anyone can delete appointments" ON public.appointments;
DROP POLICY IF EXISTS "Anyone can update appointments" ON public.appointments;
DROP POLICY IF EXISTS "Anyone can view appointments" ON public.appointments;

-- New secure appointments policies
CREATE POLICY "Admins can manage all appointments"
  ON public.appointments FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users can manage appointments for their claims"
  ON public.appointments FOR ALL
  USING (
    claim_id IN (
      SELECT claim_id FROM public.claims 
      WHERE claimant_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Demo users can manage appointments with valid token"
  ON public.appointments FOR ALL
  USING (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = appointments.claim_id 
      AND dl.expires_at > now()
    )
  );

-- Fix valuations table RLS policies
DROP POLICY IF EXISTS "Anyone can create valuations" ON public.valuations;
DROP POLICY IF EXISTS "Anyone can delete valuations" ON public.valuations;
DROP POLICY IF EXISTS "Anyone can update valuations" ON public.valuations;
DROP POLICY IF EXISTS "Anyone can view valuations" ON public.valuations;

-- New secure valuations policies
CREATE POLICY "Admins can manage all valuations"
  ON public.valuations FOR ALL
  USING (public.is_admin());

CREATE POLICY "Users can view valuations for their claims"
  ON public.valuations FOR SELECT
  USING (
    claim_id IN (
      SELECT claim_id FROM public.claims 
      WHERE claimant_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Demo users can view valuations with valid token"
  ON public.valuations FOR SELECT
  USING (
    auth.uid() IS NULL AND
    EXISTS (
      SELECT 1 FROM public.demo_links dl 
      WHERE dl.claim_id = valuations.claim_id 
      AND dl.expires_at > now()
    )
  );

-- Create initial admin user (optional - you can comment this out if you want to create admin manually)
-- This creates a default admin account - CHANGE THE PASSWORD IMMEDIATELY after first login
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_user_meta_data, raw_app_meta_data, aud, role)
VALUES (
  gen_random_uuid(),
  'admin@phenixai.com',
  crypt('ChangeThisPassword123!', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"full_name": "System Admin"}'::jsonb,
  '{}'::jsonb,
  'authenticated',
  'authenticated'
)
ON CONFLICT (email) DO NOTHING;

-- Update the admin role in profiles
UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'admin@phenixai.com';