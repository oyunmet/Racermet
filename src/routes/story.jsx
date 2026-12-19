import { createFileRoute } from "@tanstack/react-router";
import StoryExperience from "@/components/story/StoryExperience";
export const Route = createFileRoute("/story")({
 component: StoryExperience,
 head: () => ({ meta: [
  { title: "Hikâye Atölyesi — APEX Anadolu" },
  { name: "description", content: "Kendi karakterini ve dünyanı kur. Yapay zekâ ile resimli, seçimlerle ilerleyen hikâyeler oluştur." }
 ]})
});
