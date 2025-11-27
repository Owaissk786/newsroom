import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { CheckCircle, XCircle } from "lucide-react";

interface ReviewedArticle {
  id: string;
  title: string;
  status: string;
  reviewed_at: string;
  review_notes: string | null;
  author: { full_name: string | null; email: string } | null;
}

export const ReviewHistory = () => {
  const [articles, setArticles] = useState<ReviewedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchReviewHistory();
  }, []);

  const fetchReviewHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("articles")
        .select("id, title, status, reviewed_at, review_notes, author_id")
        .eq("reviewed_by", user.id)
        .in("status", ["published", "rejected"])
        .order("reviewed_at", { ascending: false });

      if (error) throw error;

      // Fetch author profiles
      const articlesWithAuthors = await Promise.all(
        (data || []).map(async (article) => {
          const { data: author } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", article.author_id)
            .single();

          return {
            id: article.id,
            title: article.title,
            status: article.status,
            reviewed_at: article.reviewed_at,
            review_notes: article.review_notes,
            author,
          };
        })
      );

      setArticles(articlesWithAuthors);
    } catch (error) {
      console.error("Error fetching review history:", error);
      toast({
        title: "Error",
        description: "Failed to fetch review history",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground text-center">No review history yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {articles.map((article) => (
        <Card key={article.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{article.title}</CardTitle>
              <Badge
                variant={article.status === "published" ? "default" : "destructive"}
                className="flex items-center gap-1"
              >
                {article.status === "published" ? (
                  <CheckCircle className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                {article.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Author: {article.author?.full_name || article.author?.email}
            </p>
            <p className="text-sm text-muted-foreground">
              Reviewed: {format(new Date(article.reviewed_at), "MMM dd, yyyy 'at' h:mm a")}
            </p>
            {article.review_notes && (
              <div className="mt-2 p-3 bg-muted rounded-md">
                <p className="text-sm font-medium mb-1">Review Notes:</p>
                <p className="text-sm">{article.review_notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
