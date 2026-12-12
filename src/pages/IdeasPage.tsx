import { Lightbulb } from "lucide-react";
import SectionPage from "../components/feedback/SectionPage";

export default function IdeasPage() {
  return (
    <SectionPage
      title="Банк идей"
      description="Сохраняйте задумки для контента и находите их по категориям."
      icon={Lightbulb}
      emptyTitle="Идей пока нет"
      emptyDescription="Добавленные идеи для Reels, Stories, постов и рекламных кампаний появятся здесь."
    />
  );
}
