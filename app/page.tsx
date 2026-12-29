import Workspace from "./workspace";
import Login from "./login";
import { currentUser, demo, provider, loadWorkspace } from "./auth";
export default async function Page() {
  const user = await currentUser();
  if (user) {
    const initial = await loadWorkspace(user.actor).catch(() => null);
    if (initial)
      return <Workspace key={user.actor} {...user} initial={initial} />;
  }
  return <Login demo={demo} configured={!!provider()} />;
}
