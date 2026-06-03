import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy route: forward to new partner console root.
export const Route = createFileRoute("/_authenticated/pharmacy")({
  beforeLoad: () => {
    throw redirect({ to: "/pharmacy-dashboard" });
  },
  component: () => null,
});
