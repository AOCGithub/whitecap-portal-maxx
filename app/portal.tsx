import * as store from "./persistent";
import Workspace from "./workspace";
import Login from "./login";
import { currentUser, demo, provider, loadWorkspace } from "./auth";
import { navigation, href } from "./navigation";
import { notFound } from "next/navigation";
export default async function Portal({ path }: { path: string }) {
  const user = await currentUser();
  if (user) {
    const section = navigation(user.employee).find(
      (item) => href(item) === path,
    );
    if (!section) notFound();
    const initial = await loadWorkspace(user.actor).catch(() => null);
    if (initial)
      return (
        <Workspace
          key={user.actor + path}
          section={section}
          {...user}
          aiAvailable={store.persistent && !!process.env.OPENAI_API_KEY?.trim()}
          persistent={store.persistent}
          initial={initial}
        />
      );
  }
  return <Login demo={demo} configured={store.persistent || !!provider()} />;
}
