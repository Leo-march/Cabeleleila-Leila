import Sidebar from "../../components/sidebar";
import { linksAdmin } from "../../components/sidebar/links";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar links={linksAdmin} />
      <main className="flex-1 min-w-0 p-6">{children}</main>
    </div>
  );
}