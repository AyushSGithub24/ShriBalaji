import { live } from "@/lib/inventory";
import Configurator from "../configurator";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return {
    title:
      ((await live()).designs.find((d) => d.slug === slug)?.name ||
        "Wall art") + " | Princorr",
  };
}
export default async function Artwork({ params }: Props) {
  const { slug } = await params;
  const design = (await live()).designs.find((d) => d.slug === slug);
  if (!design) notFound();
  return <Configurator key={slug} id={design.id} />;
}
