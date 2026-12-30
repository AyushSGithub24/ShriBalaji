import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SetCards } from "@/components/wall-discovery";

export const metadata = { title: "Poster sets | Princorr" };
export default function SetsPage() {
  return (
    <div className="discovery-shell discovery-index">
      <div className="discovery-section-title">
        <div>
          <h1>Poster sets</h1>
          <p>
            Coordinated prints you can preview and customise in Wall Studio.
          </p>
        </div>
        <Link className="discovery-outline" href="/wallpaper/studio">
          Build your own set <ArrowRight size={17} />
        </Link>
      </div>
      <SetCards />
    </div>
  );
}
