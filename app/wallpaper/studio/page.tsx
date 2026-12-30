import Editor from "./editor";
import { wallSets } from "../sets";
export const metadata = { title: "Wall studio | Princorr" };
export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<{ set?: string }>;
}) {
  const { set } = await searchParams;
  return (
    <Editor
      key={set || "studio"}
      pack={wallSets.find((pack) => pack.slug === set)}
    />
  );
}
