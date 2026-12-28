import { getActiveAnnouncements } from "@/data/site-announcements";
import LabLibraryView from "@/components/lab/LabLibraryView";

export const metadata = {
  title: "Proving Grounds Library | Dopeboy Lab",
  description:
    "Graduated laboratory proving grounds, historical explorations, and promoted design system patterns.",
};

export default function LabLibraryPage() {
  const announcements = getActiveAnnouncements();

  return <LabLibraryView announcements={announcements} />;
}
