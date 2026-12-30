import React, { useId } from "react";
import {
  LayoutGrid,
  ScanLine,
  FileText,
  Signature,
  Image,
  ArrowUpRight,
} from "lucide-react";

const apps = [
  [
    "WaveScan",
    "Scan documents",
    ScanLine,
    "https://camscanner-project.vercel.app/",
  ],
  ["Paperik", "Edit PDFs", FileText, "https://editmypdf-ric.vercel.app/"],
  [
    "RicInk",
    "Edit signatures",
    Signature,
    "https://editmysignature-ric.vercel.app/",
  ],
  ["Ricreates", "Edit photos", Image, "https://editmyphoto-ric.vercel.app/"],
];

export default function Apps() {
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="suiteButton"
        popoverTarget={id}
        aria-label="Apps"
        title="Apps"
      >
        <LayoutGrid aria-hidden="true" />
        <span>Apps</span>
      </button>
      <div
        role="navigation"
        className="suiteLinks"
        id={id}
        popover="auto"
        aria-label="Apps"
      >
        {apps.map(([name, description, Icon, url]) => (
          <a
            key={name}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={name}
            title={description + " in a new tab"}
            onClick={(e) => e.currentTarget.parentElement.hidePopover()}
          >
            <Icon aria-hidden="true" />
            <span>
              {name}
              <small>{description}</small>
            </span>
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
    </>
  );
}
