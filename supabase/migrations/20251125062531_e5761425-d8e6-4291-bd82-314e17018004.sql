-- Update articles table to support approval workflow
ALTER TABLE public.articles 
DROP CONSTRAINT IF EXISTS articles_status_check;

ALTER TABLE public.articles 
ADD CONSTRAINT articles_status_check 
CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'archived'));

-- Add columns for review workflow
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS reviewed_by uuid,
ADD COLUMN IF NOT EXISTS reviewed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS review_notes text;

-- Create notifications table for workflow updates
CREATE TABLE IF NOT EXISTS public.article_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('submitted', 'approved', 'rejected')),
  message text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.article_notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view their own notifications"
ON public.article_notifications
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- System can create notifications (handled by triggers or edge functions)
CREATE POLICY "Authenticated users can create notifications"
ON public.article_notifications
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can mark their notifications as read
CREATE POLICY "Users can update their own notifications"
ON public.article_notifications
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);