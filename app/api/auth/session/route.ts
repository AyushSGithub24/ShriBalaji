import { getUserSession } from "@/lib/session";
export async function GET() {
  const user = await getUserSession();
  return Response.json(
    user
      ? { userId: user.userId, userName: user.userName.split(" ")[0] }
      : null,
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
