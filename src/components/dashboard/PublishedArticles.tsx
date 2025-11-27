import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface PublishedArticlesProps {
  searchQuery?: string;
}

interface Article {
  id: string;
  title: string;
  content: string | null;
  published_at: string;
  profiles?: {
    full_name: string | null;
    email: string;
  };
}

export function PublishedArticles({ searchQuery = "" }: PublishedArticlesProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchArticles = async () => {
    try {
      // Base query: only published articles
      let baseQuery = supabase
        .from("articles")
        .select("id, title, content, published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false });

      if (searchQuery) {
        baseQuery = baseQuery.or(`title.ilike.%${searchQuery}%`);
      }

      const { data, error } = await baseQuery;

      if (error) throw error;

      setArticles((data || []) as Article[]);
    } catch (error) {
      console.error("Error fetching articles:", error);
      toast({
        title: "Error",
        description: "Failed to load articles.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchArticles();
  }, [searchQuery]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <Card>
        <CardContent className="flex h-48 items-center justify-center">
          <p className="text-muted-foreground">No published articles yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      {articles.map((article) => (
        <Card key={article.id}>
          <CardHeader>
            <CardTitle>{article.title}</CardTitle>
            <CardDescription>
              Published {new Date(article.published_at).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: article.content || "" }} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
