import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User, Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Shield, Edit, PenTool, BookOpen } from "lucide-react";

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchUserRole = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await supabase.rpc("get_user_role", {
          _user_id: user.id,
        });

        const normalizedRole = typeof data === "string" ? data.toLowerCase() : null;
        setUserRole(normalizedRole);
      } catch (error) {
        console.error("Error fetching user role:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, [user]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleGoToDashboard = () => {
    if (!userRole) return;
    const route = getDashboardRoute();
    navigate(route);
  };

  const getDashboardRoute = () => {
    return "/dashboard";
  };

  const getRoleIcon = () => {
    switch (userRole) {
      case "admin":
        return <Shield className="mr-2 h-5 w-5" />;
      case "editor":
        return <Edit className="mr-2 h-5 w-5" />;
      case "writer":
        return <PenTool className="mr-2 h-5 w-5" />;
      case "reader":
        return <BookOpen className="mr-2 h-5 w-5" />;
      default:
        return <BookOpen className="mr-2 h-5 w-5" />;
    }
  };

  if (loading && user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="text-center space-y-6">
        <h1 className="mb-4 text-4xl font-bold">Welcome to Your App</h1>
        
        {user ? (
          <div className="space-y-4">
            <p className="text-xl text-muted-foreground">
              Hello, {user.email}!
            </p>
            <p className="text-sm text-muted-foreground capitalize">
              Role: {userRole ? userRole.charAt(0).toUpperCase() + userRole.slice(1) : "Unknown"}
            </p>
            <div className="flex gap-4 justify-center">
              {userRole ? (
                <Button asChild size="lg">
                  <Link to={getDashboardRoute()}>
                    {getRoleIcon()}
                    Go to Dashboard
                  </Link>
                </Button>
              ) : (
                <Button size="lg" disabled>
                  Loading role...
                </Button>
              )}
              <Button onClick={handleSignOut} variant="outline" size="lg">
                Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xl text-muted-foreground">
              Start by signing in to access your dashboard
            </p>
            <Button onClick={() => navigate("/auth")} size="lg">
              Sign In
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
