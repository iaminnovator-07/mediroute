import { createFileRoute } from "@tanstack/react-router";
import { Verify } from "./verify";

export const Route = createFileRoute("/_authenticated/verify-medicine")({
  component: Verify,
});
