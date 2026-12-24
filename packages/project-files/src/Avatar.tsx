import { AccountMenu } from "@scholarkit/account-menu";
import { accountPage, signInPage } from "@scholarkit/account-menu/addresses";
import type { AccountServer } from "@scholarkit/editor/lib/account";
import { t } from "@scholarkit/i18n";
import type { AccountState } from "./use-account";

export interface AvatarProps extends AccountState {
  server: AccountServer;
}

/** The account at the far right of a small app's header, or a way to sign in. */
export function Avatar({ server, account, signOut }: AvatarProps) {
  if (account === undefined) return null;
  const go = (path: string) => window.location.assign(accountPage(path));
  return account ? (
    <AccountMenu
      account={{ ...account, photo: account.image }}
      plan={account.plan}
      loadUsage={() => server.usage()}
      onManage={() => go("/account")}
      onUpgrade={go}
      external={false}
      onSignOut={signOut}
    />
  ) : (
    <button
      type="button"
      className="button is-quiet bar-sign-in"
      onClick={() => window.location.assign(signInPage(window.location.href))}
    >
      {t("Sign in")}
    </button>
  );
}
