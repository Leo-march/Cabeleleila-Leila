import Sidebar from "../../components/sidebar";
import { linksCliente } from "../../components/sidebar/links";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar links={linksCliente} />
      <div className="min-w-0 flex-1 p-4 sm:p-6">{children}</div>
    </div>
  );
}