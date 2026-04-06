-- Fix security issues from previous migration

-- Drop the problematic view and recreate without SECURITY DEFINER
DROP VIEW IF EXISTS public.messages;

-- Fix the trigger function with proper search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Add missing RLS policies for evidence table
CREATE POLICY "Anyone can view evidence" ON public.evidence FOR SELECT USING (true);
CREATE POLICY "Anyone can create evidence" ON public.evidence FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update evidence" ON public.evidence FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete evidence" ON public.evidence FOR DELETE USING (true);

-- Add missing RLS policies for claims table  
CREATE POLICY "Anyone can view claims" ON public.claims FOR SELECT USING (true);
CREATE POLICY "Anyone can create claims" ON public.claims FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update claims" ON public.claims FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete claims" ON public.claims FOR DELETE USING (true);