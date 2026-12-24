import type { Account } from "@scholarkit/editor/lib/account";
import { useCallback, useEffect, useState } from "react";
import type { ProjectFilesServer } from "./server";

export interface AccountState {
  /** Undefined until the server answered; null when nobody is signed in or it can't be reached. */
  account: Account | null | undefined;
  signOut: () => Promise<void>;
}

/** Who is signed in. The app works without an account, so a server that is down is no error. */
export function useAccount(server: ProjectFilesServer): AccountState {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  useEffect(() => {
    let gone = false;
    const look = () =>
      server.me().then(
        (me) => !gone && setAccount(me),
        () => !gone && setAccount((known) => known ?? null),
      );
    void look();
    // Signing in or out in another tab counts here too.
    const back = () => {
      if (document.visibilityState === "visible") void look();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", back);
    };
  }, [server]);
  const signOut = useCallback(async () => {
    await server.signOut();
    setAccount(null);
  }, [server]);
  return { account, signOut };
}
