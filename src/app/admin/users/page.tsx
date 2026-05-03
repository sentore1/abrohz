"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Ban, Trash2, Eye, CheckCircle } from "lucide-react";

interface User {
  id: string;
  email: string;
  created_at: string;
  subscription_status: string | null;
  plan_name: string | null;
  is_blocked: boolean;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "blocked">("all");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/admin/users");
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleBlock = async (userId: string, currentlyBlocked: boolean) => {
    try {
      await fetch("/api/admin/users/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, blocked: !currentlyBlocked }),
      });
      fetchUsers();
    } catch (error) {
      console.error("Error toggling block:", error);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }

    try {
      await fetch("/api/admin/users/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      fetchUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  };

  const filteredUsers = users.filter((user) => {
    if (filter === "blocked") return user.is_blocked;
    if (filter === "active") return !user.is_blocked && user.subscription_status === "active";
    return true;
  });

  if (loading) {
    return <div className="container mx-auto px-4 py-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>User Management</CardTitle>
            <div className="flex gap-2">
              <Button
                variant={filter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("all")}
              >
                All ({users.length})
              </Button>
              <Button
                variant={filter === "active" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("active")}
              >
                Active ({users.filter((u) => u.subscription_status === "active").length})
              </Button>
              <Button
                variant={filter === "blocked" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("blocked")}
              >
                Blocked ({users.filter((u) => u.is_blocked).length})
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <p className="font-medium">{user.email}</p>
                    {user.is_blocked && (
                      <Badge variant="destructive">Blocked</Badge>
                    )}
                    {user.subscription_status === "active" && (
                      <Badge variant="default">
                        {user.plan_name || "Subscribed"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    Joined: {new Date(user.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleBlock(user.id, user.is_blocked)}
                  >
                    {user.is_blocked ? (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Unblock
                      </>
                    ) : (
                      <>
                        <Ban className="mr-2 h-4 w-4" />
                        Block
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`/admin/users/${user.id}`, "_blank")}
                  >
                    <Eye className="mr-2 h-4 w-4" />
                    View
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteUser(user.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
