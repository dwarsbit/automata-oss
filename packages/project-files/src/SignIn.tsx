import { accountPage, signInPage } from "@scholarkit/account-menu/addresses";
import { BUTTON, Dialog, PRIMARY_BUTTON } from "@scholarkit/editor/components/Dialog";
import { t } from "@scholarkit/i18n";

export const signInAddress = (back: string) => signInPage(back);
export const signUpAddress = (back: string) =>
  accountPage(`/sign-up?next=${encodeURIComponent(back)}`);

export interface SignInProps {
  /** The app's address, which signing in comes back to. */
  back: string;
  /** Another way out for someone without an account. */
  onExport?: () => void;
  onClose: () => void;
}

/** Asks someone who saves to sign in. The app keeps the work in the browser meanwhile. */
export function SignIn({ back, onExport, onClose }: SignInProps) {
  const go = (address: string) => () => window.location.assign(address);
  return (
    <Dialog title={t("Sign in to save to a project")} onClose={onClose}>
      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
        {t(
          "With your Scholarkit account you can save your work to a project in Cursive, Polemic or Binder. It stays open here while you sign in.",
        )}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {onExport && (
          <button type="button" className={`${BUTTON} mr-auto`} onClick={onExport}>
            {t("Export instead…")}
          </button>
        )}
        <button type="button" className={BUTTON} onClick={go(signUpAddress(back))}>
          {t("Create an account")}
        </button>
        <button
          type="button"
          autoFocus
          className={PRIMARY_BUTTON}
          onClick={go(signInAddress(back))}
        >
          {t("Sign in")}
        </button>
      </div>
    </Dialog>
  );
}
