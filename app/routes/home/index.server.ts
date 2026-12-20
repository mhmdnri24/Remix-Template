import { requirePermission } from "~/.server/session";

export async function loader({ request }: { request: Request }) {
  const user = await requirePermission(
    request,
    "dashboard:view",
  );
  console.log(user, 'user')
  return {user};
}
