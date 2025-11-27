import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Article {
  id: string;
  title: string;
  content: string | null;
  status: string;
  author_id: string;
  created_at: string;
  updated_at: string;
}

interface ArticleWithAuthor extends Article {
  author_email?: string;
}

export function PendingReviews() {
  const [articles, setArticles] = useState<ArticleWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<ArticleWithAuthor | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const { toast } = useToast();

  const fetchPendingArticles = async () => {
    try {
      const { data: articles, error } = await supabase
        .from("articles")
        .select("*")
        .eq("status", "pending_review")
        .order("updated_at", { ascending: false });

      if (error) throw error;

      // Fetch author emails
      const articlesWithAuthors = await Promise.all(
        (articles || []).map(async (article) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("email")
            .eq("id", article.author_id)
            .single();

          return {
            ...article,
            author_email: profile?.email || "Unknown",
          };
        })
      );

      setArticles(articlesWithAuthors);
    } catch (error) {
      console.error("Error fetching pending articles:", error);
      toast({
        title: "Error",
        description: "Failed to load pending reviews.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingArticles();
  }, []);

  const handleReview = async (articleId: string, approved: boolean) => {
    setReviewing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const newStatus = approved ? "published" : "rejected";

      // Update article
      const { error: updateError } = await supabase
        .from("articles")
        .update({
          status: newStatus,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_notes: reviewNotes || null,
          ...(approved ? { published_at: new Date().toISOString() } : {}),
        })
        .eq("id", articleId);

      if (updateError) throw updateError;

      // Create notification for the author
      const article = articles.find((a) => a.id === articleId);
      if (article) {
        const { error: notifError } = await supabase
          .from("article_notifications")
          .insert({
            article_id: articleId,
            user_id: article.author_id,
            type: approved ? "approved" : "rejected",
            message: approved
              ? `Your article "${article.title}" has been approved and published!`
              : `Your article "${article.title}" was rejected. ${reviewNotes || "No notes provided."}`,
          });

        if (notifError) console.error("Error creating notification:", notifError);
      }

      toast({
        title: "Success",
        description: approved
          ? "Article approved and published!"
          : "Article rejected.",
      });

      setSelectedArticle(null);
      setReviewNotes("");
      fetchPendingArticles();
    } catch (error) {
      console.error("Error reviewing article:", error);
      toast({
        title: "Error",
        description: "Failed to review article.",
        variant: "destructive",
      });
    } finally {
      setReviewing(false);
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
        <CardContent className="flex h-32 items-center justify-center">
          <p className="text-muted-foreground">No articles pending review.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid gap-4">
        {articles.map((article) => (
          <Card key={article.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle>{article.title}</CardTitle>
                  <CardDescription>
                    Submitted by {article.author_email} on{" "}
                    {new Date(article.updated_at).toLocaleDateString()}
                  </CardDescription>
                </div>
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                  Pending Review
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {article.content && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {article.content}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={() => setSelectedArticle(article)}
                    size="sm"
                    variant="outline"
                  >
                    <Eye className="mr-2 h-4 w-4" />
                    Review
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!selectedArticle} onOpenChange={() => setSelectedArticle(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedArticle?.title}</DialogTitle>
            <DialogDescription>
              Submitted by {selectedArticle?.author_email}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Content</Label>
              <div className="rounded-md border border-border bg-muted/50 p-4">
                <p className="whitespace-pre-wrap text-sm">{selectedArticle?.content}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-notes">Review Notes (optional)</Label>
              <Textarea
                id="review-notes"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Add notes for the author..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              onClick={() => handleReview(selectedArticle!.id, false)}
              disabled={reviewing}
              variant="destructive"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Reject
            </Button>
            <Button
              onClick={() => handleReview(selectedArticle!.id, true)}
              disabled={reviewing}
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              Approve & Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
