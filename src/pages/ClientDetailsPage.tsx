import { ArrowLeft, BriefcaseBusiness } from "lucide-react";
import { Link } from "react-router-dom";
import SectionPage from "../components/feedback/SectionPage";

export default function ClientDetailsPage() {
  return (
    <>
      <Link
        to="/clients"
        className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-room-purple hover:text-room-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-room-purple"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        К списку клиентов
      </Link>
      <SectionPage
        title="Карточка клиента"
        description="Здесь будут собраны сведения о проекте и связанные материалы."
        icon={BriefcaseBusiness}
        emptyTitle="Данные клиента пока недоступны"
        emptyDescription="Карточка заполнится после подключения базы и появления клиентской записи."
      />
    </>
  );
}
