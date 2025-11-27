-- Allow users to view profiles of article authors and reviewers
CREATE POLICY "Users can view profiles of article authors and reviewers" 
ON public.profiles 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.articles
    WHERE (articles.author_id = profiles.id OR articles.reviewed_by = profiles.id)
    AND articles.status = 'published'
  )
);