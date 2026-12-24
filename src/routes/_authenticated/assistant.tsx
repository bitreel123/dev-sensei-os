import { createFileRoute } from "@tanstack/react-router";
import { HealthDashboard } from "@/components/jeradin/health-dashboard";
import { AssistantPreview } from "@/components/jeradin/assistant-preview";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "AI Research Assistant · Jeradin" },
      {
        name: "description",
        content:
          "Organize temporary biomedical research chats with in-depth prompts, editable questions and session history.",
      },
      { property: "og:title", content: "AI Research Assistant · Jeradin" },
      {
        property: "og:description",
        content:
          "Create and edit temporary biomedical research conversations with detailed evidence prompts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <HealthDashboard view="assistant">
      <AssistantPreview />
    </HealthDashboard>
  ),
});
