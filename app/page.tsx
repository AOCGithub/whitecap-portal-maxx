import Workspace from "./workspace";
import Login from "./login";
import { currentUser, demo, provider } from "./auth";
export default async function Page() {
  const user = await currentUser();
  if (!user) return <Login demo={demo} configured={!!provider()} />;
  return <Workspace employee={user.employee} person={user.person} />;
}
