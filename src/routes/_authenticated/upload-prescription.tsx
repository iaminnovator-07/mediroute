import { createFileRoute } from "@tanstack/react-router";
import { UploadPage } from "./upload";

export const Route = createFileRoute("/_authenticated/upload-prescription")({
  component: UploadPage,
});
