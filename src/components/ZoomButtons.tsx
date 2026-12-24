import { t } from "@scholarkit/i18n";
import { Maximize, Minus, Plus } from "lucide-react";

export function ZoomButtons({
  onZoom,
  onFit,
}: {
  onZoom: (by: number) => void;
  onFit: () => void;
}) {
  return (
    <div className="zoom">
      <IconButton label={t("Zoom out")} onClick={() => onZoom(1 / 1.25)}>
        <Minus aria-hidden />
      </IconButton>
      <IconButton label={t("Fit in the window")} onClick={onFit}>
        <Maximize aria-hidden />
      </IconButton>
      <IconButton label={t("Zoom in")} onClick={() => onZoom(1.25)}>
        <Plus aria-hidden />
      </IconButton>
    </div>
  );
}

export function IconButton({
  label,
  shortcut,
  onClick,
  pressed,
  disabled,
  children,
}: {
  label: string;
  shortcut?: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** For a button that stays on. */
  pressed?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      aria-pressed={pressed}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
