import { createFileRoute } from "@tanstack/react-router";
import { NearbyPage } from "./nearby";

export const Route = createFileRoute("/_authenticated/nearby-pharmacies")({
  component: NearbyPage,
});
