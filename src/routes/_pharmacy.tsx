import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { PharmacySidebar } from "@/components/PharmacySidebar";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_pharmacy")({
  component: PharmacyLayout,
});

function PharmacyLayout() {
  const { user, loading } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      nav({ to: "/pharmacy-login" });
      return;
    }
    const role = (user as { role?: string }).role;
    if (role && role !== "pharmacy") nav({ to: "/dashboard" });
  }, [user, loading, nav]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emergency" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <PharmacySidebar />
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
