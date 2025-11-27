import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

interface Article {
  id: string;
  title: string;
  published_at: string;
  author: { full_name: string | null; email: string } | null;
  reviewer: { full_name: string | null; email: string } | null;
}

export const ApprovedArticlesList = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchArticles();
  }, []);

  const fetchArticles = async () => {
    try {
      const { data, error } = await supabase
        .from("articles")
        .select("id, title, published_at, author_id, reviewed_by")
        .eq("status", "published")
        .order("published_at", { ascending: false });

      if (error) throw error;

      // Fetch author and reviewer profiles
      const articlesWithProfiles = await Promise.all(
        (data || []).map(async (article) => {
          const [authorData, reviewerData] = await Promise.all([
            supabase
              .from("profiles")
              .select("full_name, email")
              .eq("id", article.author_id)
              .single(),
            article.reviewed_by
              ? supabase
                  .from("profiles")
                  .select("full_name, email")
                  .eq("id", article.reviewed_by)
                  .single()
              : Promise.resolve({ data: null }),
          ]);

          return {
            id: article.id,
            title: article.title,
            published_at: article.published_at,
            author: authorData.data,
            reviewer: reviewerData.data,
          };
        })
      );

      setArticles(articlesWithProfiles);
    } catch (error) {
      console.error("Error fetching articles:", error);
      toast({
        title: "Error",
        description: "Failed to fetch approved articles",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground text-center">No approved articles found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Approved Articles</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Approved By</TableHead>
              <TableHead>Published Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {articles.map((article) => (
              <TableRow key={article.id}>
                <TableCell className="font-medium">{article.title}</TableCell>
                <TableCell>{article.author?.full_name || article.author?.email}</TableCell>
                <TableCell>{article.reviewer?.full_name || article.reviewer?.email || "N/A"}</TableCell>
                <TableCell>
                  {article.published_at
                    ? format(new Date(article.published_at), "MMM dd, yyyy")
                    : "N/A"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
