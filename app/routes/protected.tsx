import { Outlet } from "react-router";
import { requireUser } from "~/.server/session";
import { ShellBar } from "~/components/shell/ShellBar";
import { TabBar } from "~/components/shell/TabBar";

export async function loader({ request }: { request: Request }) {
  const user = await requireUser(request);
  return { user };
}

export default function ProtectedLayout({
  loaderData,
}: {
  loaderData: Awaited<ReturnType<typeof loader>>;
}) {
  const { user } = loaderData;

  return (
    <>
      <ShellBar user={{ name: user.fullName, email: user.email }} />
      <TabBar />
      <main className="fiori-content">
        <Outlet />
      </main>
    </>
  );
}