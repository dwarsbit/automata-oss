import { t } from "@scholarkit/i18n";
import { rich } from "@scholarkit/i18n/react";
import { BUTTON, Dialog, PRIMARY_BUTTON } from "@scholarkit/editor/components/Dialog";
import { toPdf, toSvg, type Doc, type Picture } from "@scholarkit/automata";
import { exportsOf } from "@scholarkit/automata-editor";
import { download, fileName, toast, toPng } from "@scholarkit/small-app";
import { FileText, Image as ImageIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import cursive from "@/assets/cursive.svg";
import polemic from "@/assets/polemic.svg";

type Way = "polemic" | "cursive" | "picture" | "jflap";

const PNG_SCALE = 3;
const WHITE = "#ffffff";
const png = (picture: Picture) =>
  toPng(toSvg(picture, { paper: WHITE, scale: PNG_SCALE }));

export function ExportDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const made = useMemo(() => exportsOf(doc), [doc]);
  const { picture, jflap } = made;
  const [part, setPart] = useState(0);
  const latex = made.latex[part] ?? made.latex[0];
  const ways: Array<{ way: Way; name: string; note: string; icon: ReactNode }> = [
    ...(latex
      ? [
          {
            way: "polemic" as const,
            name: "Polemic",
            note: t("LaTeX code for your paper"),
            icon: <img src={polemic} alt="" />,
          },
        ]
      : []),
    ...(picture
      ? [
          {
            way: "cursive" as const,
            name: "Cursive",
            note: t("A picture for your page or slides"),
            icon: <img src={cursive} alt="" />,
          },
          {
            way: "picture" as const,
            name: t("Picture"),
            note: t("SVG, PNG or PDF"),
            icon: <ImageIcon aria-hidden />,
          },
        ]
      : []),
    ...(jflap
      ? [
          {
            way: "jflap" as const,
            name: t("JFLAP file"),
            note: t(".jff, to open in JFLAP"),
            icon: <FileText aria-hidden />,
          },
        ]
      : []),
  ];
  const [way, setWay] = useState<Way>(ways[0]?.way ?? "jflap");
  const file = fileName(doc.name, "automaton");

  const copy = (text: string, done: string) =>
    navigator.clipboard.writeText(text).then(
      () => toast({ text: done }),
      () =>
        toast({
          text: t("Your browser didn’t allow copying. Select the code instead."),
        }),
    );
  const copyPicture = async (own: Picture) => {
    try {
      // Safari wants the promise itself, inside the click.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png(own) })]);
      toast({ text: t("Copied the picture") });
    } catch {
      toast({
        text: t("Your browser didn’t allow copying. Download the PNG instead."),
      });
    }
  };
  const save = (
    kind: "svg" | "png" | "pdf",
    own: Picture,
    name = `${file}.${kind}`,
  ) => {
    if (kind === "svg") download(name, toSvg(own), "image/svg+xml");
    else if (kind === "pdf") download(name, toPdf(own) as BlobPart, "application/pdf");
    else void png(own).then((blob) => download(name, blob, "image/png"));
  };

  return (
    <Dialog
      title={t("Export “{name}”", { name: doc.name })}
      onClose={onClose}
      className="export"
    >
      <div className="export-body">
        <div className="export-ways" role="group" aria-label={t("Export to")}>
          {ways.map(({ way: own, name, note, icon }) => (
            <button
              key={own}
              type="button"
              aria-pressed={own === way}
              onClick={() => setWay(own)}
            >
              {icon}
              <span>
                <b>{name}</b>
                <small>{note}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="export-what">
          {!ways.length && (
            <p>{t("There is nothing to export yet. Write some rules first.")}</p>
          )}
          {way === "polemic" && latex && (
            <>
              {made.latex.length > 1 && (
                <div className="segments" role="group" aria-label={t("What to copy")}>
                  {made.latex.map(({ name }, i) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={latex.name === name}
                      onClick={() => setPart(i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              <pre className="select-text">{latex.code}</pre>
              <p>
                {rich(
                  "Add this to your preamble: <0>{code}</0>",
                  [(c) => <code className="select-text">{c}</code>],
                  { code: latex.preamble.replace("\n", " ") },
                )}
              </p>
              {latex.file && (
                <p>
                  {t(
                    "This drawing has too many lines for LaTeX itself. Download it as a PDF and put it next to your paper.",
                  )}
                </p>
              )}
              <Actions onClose={onClose}>
                {latex.file && picture && (
                  <button
                    type="button"
                    className={BUTTON}
                    onClick={() => save("pdf", picture, latex.file)}
                  >
                    {t("Download the PDF")}
                  </button>
                )}
                <button
                  type="button"
                  className={PRIMARY_BUTTON}
                  onClick={() => void copy(latex.code, t("Copied the code"))}
                >
                  {t("Copy LaTeX code")}
                </button>
              </Actions>
            </>
          )}
          {(way === "cursive" || way === "picture") && picture && (
            <>
              <Preview picture={picture} />
              {way === "cursive" ? (
                <>
                  <p>{t("Copy the picture, then paste it in a page in Cursive.")}</p>
                  <Actions onClose={onClose}>
                    <button
                      type="button"
                      className={PRIMARY_BUTTON}
                      onClick={() => void copyPicture(picture)}
                    >
                      {t("Copy picture")}
                    </button>
                  </Actions>
                </>
              ) : (
                <>
                  <p>{t("SVG and PDF stay sharp at every size.")}</p>
                  <Actions onClose={onClose}>
                    {(["svg", "png", "pdf"] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        className={BUTTON}
                        onClick={() => save(kind, picture)}
                      >
                        {t("Download {kind}", { kind: kind.toUpperCase() })}
                      </button>
                    ))}
                  </Actions>
                </>
              )}
            </>
          )}
          {way === "jflap" && jflap && (
            <>
              <pre className="select-text">{jflap}</pre>
              <Actions onClose={onClose}>
                <button
                  type="button"
                  className={PRIMARY_BUTTON}
                  onClick={() => download(`${file}.jff`, jflap, "application/xml")}
                >
                  {t("Download the file")}
                </button>
              </Actions>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function Actions({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div className="mt-auto flex flex-wrap justify-end gap-2 pt-3">
      <button type="button" className={BUTTON} onClick={onClose}>
        {t("Close")}
      </button>
      {children}
    </div>
  );
}

function Preview({ picture }: { picture: Picture }) {
  const src = useMemo(
    () => `data:image/svg+xml,${encodeURIComponent(toSvg(picture, { paper: WHITE }))}`,
    [picture],
  );
  return (
    <div className="preview">
      <img src={src} alt={t("The picture")} />
    </div>
  );
}
