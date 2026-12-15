import Sidebar from "../../components/sidebar";
import { linksCliente } from "../../components/sidebar/links";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar links={linksCliente} />
      <main className="flex-1 min-w-0 p-6">{children}</main>
    </div>
  );
}