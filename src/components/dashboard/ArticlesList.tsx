import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Edit, Trash2 } from "lucide-react";

interface Article {
  id: string;
  title: string;
  content: string | null;
  status: string;
  author_id: string;
  created_at: string;
  updated_at: string;
}

interface ArticlesListProps {
  onEdit: (articleId: string) => void;
  showAllArticles: boolean;
}

const statusColors: Record<string, string> = {
  draft: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  pending_review: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  published: "bg-green-500/10 text-green-500 border-green-500/20",
  rejected: "bg-red-500/10 text-red-500 border-red-500/20",
  archived: "bg-gray-500/10 text-gray-500 border-gray-500/20",
};

export function ArticlesList({ onEdit, showAllArticles }: ArticlesListProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchArticles = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from("articles")
        .select("*")
        .order("updated_at", { ascending: false });

      if (!showAllArticles) {
        query = query.eq("author_id", user.id);
      }

      const { data, error } = await query;

      if (error) throw error;

      setArticles(data || []);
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
  }, [showAllArticles]);

  const handleDelete = async (articleId: string) => {
    if (!confirm("Are you sure you want to delete this article?")) return;

    try {
      const { error } = await supabase
        .from("articles")
        .delete()
        .eq("id", articleId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Article deleted successfully.",
      });

      fetchArticles();
    } catch (error) {
      console.error("Error deleting article:", error);
      toast({
        title: "Error",
        description: "Failed to delete article.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <Card>
        <CardContent className="flex h-32 items-center justify-center">
          <p className="text-muted-foreground">No articles found. Create your first article!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {articles.map((article) => (
        <Card key={article.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <CardTitle>{article.title}</CardTitle>
                <CardDescription>
                  Updated {new Date(article.updated_at).toLocaleDateString()}
                </CardDescription>
              </div>
              <Badge variant="outline" className={statusColors[article.status] || statusColors.draft}>
                {article.status.replace("_", " ")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button 
                onClick={() => onEdit(article.id)} 
                size="sm"
                disabled={article.status === "published"}
              >
                <Edit className="mr-2 h-4 w-4" />
                {article.status === "rejected" ? "Edit & Resubmit" : "Edit"}
              </Button>
              {article.status === "draft" && (
                <Button
                  onClick={() => handleDelete(article.id)}
                  variant="destructive"
                  size="sm"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
