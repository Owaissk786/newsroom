-- Create articles table for content management
CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  author_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  published_at timestamp with time zone
);

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- Writers can view their own articles
CREATE POLICY "Writers can view their own articles"
ON public.articles
FOR SELECT
TO authenticated
USING (
  auth.uid() = author_id 
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'editor'::app_role)
);

-- Writers can create articles
CREATE POLICY "Writers can create articles"
ON public.articles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (
    public.has_role(auth.uid(), 'writer'::app_role)
    OR public.has_role(auth.uid(), 'editor'::app_role)
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
);

-- Writers can update their own draft articles
CREATE POLICY "Writers can update their own articles"
ON public.articles
FOR UPDATE
TO authenticated
USING (
  auth.uid() = author_id
  OR public.has_role(auth.uid(), 'editor'::app_role)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- Writers can delete their own draft articles
CREATE POLICY "Writers can delete their own draft articles"
ON public.articles
FOR DELETE
TO authenticated
USING (
  (auth.uid() = author_id AND status = 'draft')
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- Readers can view published articles
CREATE POLICY "Readers can view published articles"
ON public.articles
FOR SELECT
TO authenticated
USING (
  status = 'published'
  OR auth.uid() = author_id
  OR public.has_role(auth.uid(), 'editor'::app_role)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

-- Add trigger for updated_at
CREATE TRIGGER update_articles_updated_at
BEFORE UPDATE ON public.articles
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();