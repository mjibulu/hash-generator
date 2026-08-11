import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { IntlProvider, type AbstractIntlMessages } from "use-intl";
import { Tool } from "../tool/Tool";
import messages from "../tool/messages.json";

type Theme = "light" | "dark";

function preferredTheme(): Theme {
  return typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function App() {
  const [theme, setTheme] = useState<Theme>(preferredTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="site-title" href="./" aria-label="Browser Hash Generator home">
          Browser Hash Generator
        </a>
        <button
          className="icon-button"
          type="button"
          aria-label={`Use ${theme === "light" ? "dark" : "light"} theme`}
          onClick={() =>
            setTheme((current) => (current === "light" ? "dark" : "light"))
          }
        >
          {theme === "light" ? <Moon aria-hidden /> : <Sun aria-hidden />}
        </button>
      </header>

      <main>
        <section className="tool-introduction" aria-labelledby="tool-title">
          <p className="eyebrow">Browser-local utility</p>
          <h1 id="tool-title">Browser Hash Generator</h1>
          <p>Calculate SHA checksums for text or local files, control line endings and output encoding, and compare against a known checksum.</p>
        </section>

        <section className="tool-workspace" aria-label="Tool workspace">
          <IntlProvider
            locale="en"
            messages={messages as unknown as AbstractIntlMessages}
          >
            <Tool />
          </IntlProvider>
        </section>

        <details className="information-section">
          <summary>How to use this tool</summary>
          <div className="information-content">
            <ol>
            <li>{"Choose Text or File as the input source."}</li>
            <li>{"Select SHA-1, SHA-256, SHA-384, or SHA-512 and choose hexadecimal or Base64 output."}</li>
            <li>{"For text, choose how line endings should be handled and type or paste the content; the digest updates automatically."}</li>
            <li>{"For a file, select or drop a file up to 250 MB and start the file hash."}</li>
            <li>{"Copy or download the result, or paste a known checksum to verify whether it matches."}</li>
            </ol>
          </div>
        </details>
      </main>

      <footer className="site-footer">
        <span>Open-source software under the MIT Licence.</span>
        <span>
          Created by Mujeeb for{" "}
          <a href="https://eburp.com/">eBURP</a>.
        </span>
      </footer>
    </div>
  );
}
