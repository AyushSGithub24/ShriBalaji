import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ThemeCards } from "@/components/wall-discovery";

export const metadata = { title: "Poster collections | Princorr" };
export default function CollectionsPage() {
  return (
    <div className="discovery-shell discovery-index">
      <div className="discovery-section-title">
        <div>
          <h1>Poster collections</h1>
          <p>Browse wall art by theme.</p>
        </div>
        <Link className="discovery-outline" href="/wallpaper">
          Shop all prints <ArrowRight size={18} />
        </Link>
      </div>
      <ThemeCards all />
    </div>
  );
}
