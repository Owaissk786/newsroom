import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ArrowUp, ArrowDown } from "lucide-react";

interface RoleManagerProps {
  userId: string;
  currentRole: string;
  onRoleChange: () => void;
}

export const RoleManager = ({ userId, currentRole, onRoleChange }: RoleManagerProps) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleRoleChange = async (newRole: "writer" | "editor") => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("user_id", userId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `User role updated to ${newRole}`,
      });
      
      onRoleChange();
    } catch (error) {
      console.error("Error updating role:", error);
      toast({
        title: "Error",
        description: "Failed to update user role",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (currentRole === "writer") {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={() => handleRoleChange("editor")}
        disabled={loading}
      >
        <ArrowUp className="mr-2 h-4 w-4" />
        Promote to Editor
      </Button>
    );
  }

  if (currentRole === "editor") {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={() => handleRoleChange("writer")}
        disabled={loading}
      >
        <ArrowDown className="mr-2 h-4 w-4" />
        Demote to Writer
      </Button>
    );
  }

  return null;
};
