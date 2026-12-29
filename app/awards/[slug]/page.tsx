import { notFound } from "next/navigation";
import { stock } from "@/lib/stock";
const styles = async () => (await stock()).filter((x) => x.kind === "award");
import Engraver from "../engraver";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return {
    title:
      ((await styles()).find((x) => x.slug === slug)?.name || "Awards") +
      " | Princorr",
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const awardStyles = await styles();
  const id = awardStyles.findIndex((x) => x.slug === slug);
  if (id < 0) notFound();
  return <Engraver styles={awardStyles} initial={id} />;
}
