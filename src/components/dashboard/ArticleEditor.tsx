import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Save, Send } from "lucide-react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

interface ArticleEditorProps {
  articleId: string | null;
  onClose: () => void;
  canPublish: boolean;
  canSubmitForReview?: boolean;
}

export function ArticleEditor({ articleId, onClose, canPublish, canSubmitForReview = false }: ArticleEditorProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<string>("draft");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (articleId) {
      fetchArticle();
    }
  }, [articleId]);

  const fetchArticle = async () => {
    if (!articleId) return;

    try {
      const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("id", articleId)
        .single();

      if (error) throw error;

      setTitle(data.title);
      setContent(data.content || "");
      setStatus(data.status);
    } catch (error) {
      console.error("Error fetching article:", error);
      toast({
        title: "Error",
        description: "Failed to load article.",
        variant: "destructive",
      });
    }
  };

  const handleSave = async (action: "draft" | "publish" | "submit") => {
    if (!title.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a title.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let newStatus = "draft";
      if (action === "publish") newStatus = "published";
      if (action === "submit") newStatus = "pending_review";

      const articleData = {
        title,
        content,
        status: newStatus,
        author_id: user.id,
        ...(action === "publish" && !articleId ? { published_at: new Date().toISOString() } : {}),
      };

      let savedArticleId = articleId;

      if (articleId) {
        const { error } = await supabase
          .from("articles")
          .update(articleData)
          .eq("id", articleId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("articles")
          .insert([articleData])
          .select()
          .single();

        if (error) throw error;
        savedArticleId = data.id;
      }

      // Create notification for editors when submitting for review
      if (action === "submit") {
        // Get all editors and admins
        const { data: editorRoles } = await supabase
          .from("user_roles")
          .select("user_id")
          .in("role", ["editor", "admin"]);

        if (editorRoles) {
          const notifications = editorRoles.map((role) => ({
            article_id: savedArticleId!,
            user_id: role.user_id,
            type: "submitted",
            message: `New article "${title}" has been submitted for review.`,
          }));

          await supabase.from("article_notifications").insert(notifications);
        }
      }

      toast({
        title: "Success",
        description:
          action === "publish"
            ? "Article published successfully!"
            : action === "submit"
            ? "Article submitted for review!"
            : "Article saved as draft.",
      });

      onClose();
    } catch (error) {
      console.error("Error saving article:", error);
      toast({
        title: "Error",
        description: "Failed to save article.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <Button onClick={onClose} variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <CardTitle>{articleId ? "Edit Article" : "New Article"}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter article title..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="content">Content</Label>
          <div className="min-h-[400px]">
            <ReactQuill
              theme="snow"
              value={content}
              onChange={setContent}
              placeholder="Write your article content here..."
              className="h-[350px]"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => handleSave("draft")} disabled={loading} variant="outline">
            <Save className="mr-2 h-4 w-4" />
            Save Draft
          </Button>
          {canSubmitForReview && (
            <Button onClick={() => handleSave("submit")} disabled={loading}>
              <Send className="mr-2 h-4 w-4" />
              Submit for Review
            </Button>
          )}
          {canPublish && (
            <Button onClick={() => handleSave("publish")} disabled={loading} variant="default">
              <Send className="mr-2 h-4 w-4" />
              Publish
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
