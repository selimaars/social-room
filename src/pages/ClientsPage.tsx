import { UsersRound } from "lucide-react";
import SectionPage from "../components/feedback/SectionPage";

export default function ClientsPage() {
  return (
    <SectionPage
      title="Клиенты"
      description="Проекты, контакты и рабочая информация в одном месте."
      icon={UsersRound}
      emptyTitle="Список клиентов пока пуст"
      emptyDescription="Здесь появятся клиенты, добавленные в ваше рабочее пространство."
    />
  );
}
