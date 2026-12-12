import { CircleUserRound } from "lucide-react";
import SectionPage from "../components/feedback/SectionPage";

export default function ProfilePage() {
  return (
    <SectionPage
      title="Профиль"
      description="Настройки и данные вашей учётной записи."
      icon={CircleUserRound}
      emptyTitle="Профиль ещё не подключён"
      emptyDescription="Информация аккаунта станет доступна после реализации авторизации."
    />
  );
}
