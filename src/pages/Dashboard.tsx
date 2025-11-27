import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User, Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { EditorsWritersList } from "@/components/dashboard/EditorsWritersList";
import { ReadersList } from "@/components/dashboard/ReadersList";
import { ApprovedArticlesList } from "@/components/dashboard/ApprovedArticlesList";
import { CreateUserForm } from "@/components/dashboard/CreateUserForm";
import { PendingReviews } from "@/components/dashboard/PendingReviews";
import { ArticlesList } from "@/components/dashboard/ArticlesList";
import { ArticleEditor } from "@/components/dashboard/ArticleEditor";
import { NotificationBell } from "@/components/dashboard/NotificationBell";
import { ReviewHistory } from "@/components/dashboard/ReviewHistory";
import { PublishedArticles } from "@/components/dashboard/PublishedArticles";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Plus, FileCheck, Search } from "lucide-react";

type UserRole = "admin" | "editor" | "writer" | "reader" | null;

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setAuthReady(true);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchUserRole = async () => {
      if (!authReady) return;

      if (!user) {
        setLoading(false);
        navigate("/auth");
        return;
      }

      try {
        const { data } = await supabase.rpc("get_user_role", {
          _user_id: user.id,
        });

        setUserRole(data);
      } catch (error) {
        console.error("Error fetching user role:", error);
        toast({
          title: "Error",
          description: "Failed to load user role.",
          variant: "destructive",
        });
        navigate("/");
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, [authReady, user, navigate, toast]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleEdit = (articleId: string) => {
    setEditingArticleId(articleId);
    setShowEditor(true);
  };

  const handleCreateNew = () => {
    setEditingArticleId(null);
    setShowEditor(true);
  };

  const handleCloseEditor = () => {
    setShowEditor(false);
    setEditingArticleId(null);
  };

  const getDashboardTitle = () => {
    switch (userRole) {
      case "admin":
        return "Admin Dashboard";
      case "editor":
        return "Editor Dashboard";
      case "writer":
        return "Writer Dashboard";
      case "reader":
        return "Reader Dashboard";
      default:
        return "Dashboard";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!userRole) {
    return null;
  }

  // Admin Dashboard View
  if (userRole === "admin") {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <h1 className="text-2xl font-bold text-foreground">{getDashboardTitle()}</h1>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button onClick={() => navigate("/")} variant="ghost" size="sm">
                Home
              </Button>
              <Button onClick={handleSignOut} variant="outline" size="sm">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <Tabs defaultValue="editors-writers" className="space-y-6">
            <TabsList>
              <TabsTrigger value="editors-writers">Editors & Writers</TabsTrigger>
              <TabsTrigger value="readers">Readers</TabsTrigger>
              <TabsTrigger value="create">Create User</TabsTrigger>
              <TabsTrigger value="articles">Approved Articles</TabsTrigger>
            </TabsList>
            <TabsContent value="editors-writers">
              <EditorsWritersList />
            </TabsContent>
            <TabsContent value="readers">
              <ReadersList />
            </TabsContent>
            <TabsContent value="create">
              <CreateUserForm />
            </TabsContent>
            <TabsContent value="articles">
              <ApprovedArticlesList />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    );
  }

  // Editor Dashboard View
  if (userRole === "editor") {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <h1 className="text-2xl font-bold text-foreground">{getDashboardTitle()}</h1>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
              <Button onClick={() => navigate("/")} variant="ghost" size="sm">
                Home
              </Button>
              <Button onClick={handleSignOut} variant="outline" size="sm">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          {showEditor ? (
            <ArticleEditor
              articleId={editingArticleId}
              onClose={handleCloseEditor}
              canPublish={true}
            />
          ) : (
            <Tabs defaultValue="pending" className="space-y-6">
              <div className="flex items-center justify-between">
                <TabsList>
                  <TabsTrigger value="pending">
                    <FileCheck className="mr-2 h-4 w-4" />
                    Pending Reviews
                  </TabsTrigger>
                  <TabsTrigger value="all">All Articles</TabsTrigger>
                  <TabsTrigger value="history">Review History</TabsTrigger>
                </TabsList>
                <Button onClick={handleCreateNew}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Article
                </Button>
              </div>

              <TabsContent value="pending">
                <PendingReviews />
              </TabsContent>

              <TabsContent value="all">
                <ArticlesList onEdit={handleEdit} showAllArticles={true} />
              </TabsContent>
              <TabsContent value="history">
                <ReviewHistory />
              </TabsContent>
            </Tabs>
          )}
        </main>
      </div>
    );
  }

  // Writer Dashboard View
  if (userRole === "writer") {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <h1 className="text-2xl font-bold text-foreground">{getDashboardTitle()}</h1>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
              <Button onClick={() => navigate("/")} variant="ghost" size="sm">
                Home
              </Button>
              <Button onClick={handleSignOut} variant="outline" size="sm">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          {showEditor ? (
            <ArticleEditor
              articleId={editingArticleId}
              onClose={handleCloseEditor}
              canPublish={false}
              canSubmitForReview={true}
            />
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Articles</h2>
                <Button onClick={handleCreateNew}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Article
                </Button>
              </div>
              <ArticlesList onEdit={handleEdit} showAllArticles={false} />
            </div>
          )}
        </main>
      </div>
    );
  }

  // Reader Dashboard View
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="text-2xl font-bold text-foreground">{getDashboardTitle()}</h1>
          <div className="flex gap-2">
            <ThemeToggle />
            <Button onClick={() => navigate("/")} variant="ghost" size="sm">
              Home
            </Button>
            <Button onClick={handleSignOut} variant="outline" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold">Published Articles</h2>
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by title or author..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <PublishedArticles searchQuery={searchQuery} />
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
