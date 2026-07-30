import { useDeferredValue, useEffect, useMemo, useState, } from "react";
import { CheckCircle2, FileCheck2, LoaderCircle, RotateCcw } from "lucide-react";
import { CopyButton } from "../components/CopyButton";
import { DownloadButton } from "../components/DownloadButton";
import { FileDropzone } from "../components/FileDropzone";
import { OptionField } from "../components/OptionField";
import { TextField } from "../components/TextWorkspace";
import { ToolActions } from "../components/ToolActions";
import { ValidationMessage } from "../components/ValidationMessage";
import { generateFileHash, generateHash, prepareHashText, verifyHashDigest, type HashAlgorithm, type HashEncoding, type HashLineEndings, } from "../lib/public-tools/hash";
type HashSource = "text" | "file";
type HashStatus = "idle" | "working" | "ready";
const MAX_FILE_BYTES = 250 * 1024 * 1024;
const HASH_ALGORITHMS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
function formatBytes(bytes: number) {
    if (bytes < 1024)
        return `${bytes.toLocaleString()} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function safeFilename(value: string) {
    return Array.from(value, (character) => (character.codePointAt(0) ?? 0) < 32 || /[<>:"/\\|?*]/u.test(character)
        ? "_"
        : character)
        .join("")
        .slice(0, 120);
}
export function HashGeneratorTool() {
    const [input, setInput] = useState("");
    const deferredInput = useDeferredValue(input);
    const [algorithm, setAlgorithm] = useState<HashAlgorithm>("SHA-256");
    const [encoding, setEncoding] = useState<HashEncoding>("hex");
    const [uppercaseHex, setUppercaseHex] = useState(false);
    const [lineEndings, setLineEndings] = useState<HashLineEndings>("preserve");
    const [source, setSource] = useState<HashSource>("text");
    const [file, setFile] = useState<File | null>(null);
    const [output, setOutput] = useState("");
    const [expected, setExpected] = useState("");
    const [status, setStatus] = useState<HashStatus>("idle");
    const [error, setError] = useState("");
    const preparedText = useMemo(() => prepareHashText(deferredInput, lineEndings), [deferredInput, lineEndings]);
    useEffect(() => {
        if (source !== "text" || deferredInput.length === 0)
            return;
        let active = true;
        const timeout = window.setTimeout(async () => {
            try {
                const digest = await generateHash(preparedText, algorithm, encoding);
                if (!active)
                    return;
                setOutput(digest);
                setStatus("ready");
                setError("");
            }
            catch {
                if (!active)
                    return;
                setOutput("");
                setStatus("idle");
                setError("Hashing is not available in this browser context.");
            }
        }, 120);
        return () => {
            active = false;
            window.clearTimeout(timeout);
        };
    }, [algorithm, deferredInput, encoding, preparedText, source]);
    const displayOutput = encoding === "hex" && uppercaseHex ? output.toUpperCase() : output;
    const verification = verifyHashDigest(output, expected, encoding);
    const textBytes = new TextEncoder().encode(prepareHashText(input, lineEndings)).length;
    const checksumExtension = algorithm.toLowerCase().replace("-", "");
    const downloadName = `${safeFilename(file?.name || "text")}.${checksumExtension}`;
    const checksumSubject = (file?.name || "text input").replace(/[\r\n]/gu, " ");
    const downloadContent = displayOutput
        ? `${displayOutput}  ${checksumSubject}\n`
        : "";
    const resetResult = () => {
        setOutput("");
        setStatus(input.length && source === "text" ? "working" : "idle");
        setError("");
    };
    const changeSource = (nextSource: HashSource) => {
        setSource(nextSource);
        setOutput("");
        setError("");
        setStatus(nextSource === "text" && input.length ? "working" : "idle");
    };
    const generateFileDigest = async () => {
        if (!file)
            return;
        if (file.size > MAX_FILE_BYTES) {
            setError("Choose a file no larger than 250 MB.");
            return;
        }
        setStatus("working");
        setError("");
        setOutput("");
        try {
            await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
            const digest = await generateFileHash(file, algorithm, encoding);
            setOutput(digest);
            setStatus("ready");
        }
        catch {
            setStatus("idle");
            setError("The file could not be hashed in this browser.");
        }
    };
    return (<div className="hash-workbench">
      <section className="security-panel hash-source-panel">
        <div className="security-heading">
          <div>
            <p className="eyebrow">Hash source</p>
            <h2>Choose text or file</h2>
          </div>
          <FileCheck2 aria-hidden="true"/>
        </div>
        <div className="tab-list" role="tablist" aria-label="Hash input type">
          <button type="button" role="tab" aria-selected={source === "text"} aria-controls="hash-text-panel" className={source === "text" ? "active" : ""} onClick={() => changeSource("text")}>
            Text
          </button>
          <button type="button" role="tab" aria-selected={source === "file"} aria-controls="hash-file-panel" className={source === "file" ? "active" : ""} onClick={() => changeSource("file")}>
            File
          </button>
        </div>

        {source === "text" ? (<div id="hash-text-panel" role="tabpanel">
            <TextField id="hash-input" label="Text to hash" value={input} onChange={(value) => {
                setInput(value);
                setOutput(value ? output : "");
                setStatus(value ? "working" : "idle");
                setError("");
            }} rows={9} placeholder="Enter text to generate its hash automatically…"/>
            <div className="hash-source-stats" aria-label="Hash text details">
              <span>{input.length.toLocaleString()} characters</span>
              <span>{textBytes.toLocaleString()} UTF-8 bytes</span>
              <span>
                {lineEndings === "preserve"
                ? "Original line endings"
                : lineEndings === "lf"
                    ? "LF line endings"
                    : "CRLF line endings"}
              </span>
            </div>
          </div>) : (<div id="hash-file-panel" role="tabpanel">
            <FileDropzone key={file ? `${file.name}-${file.size}-${file.lastModified}` : "empty"} accept="*/*" ariaLabel="File to hash" onFileSelected={(selected) => {
                if (selected.size > MAX_FILE_BYTES) {
                    setFile(null);
                    setOutput("");
                    setStatus("idle");
                    setError("Choose a file no larger than 250 MB.");
                    return;
                }
                setFile(selected);
                setOutput("");
                setStatus("idle");
                setError("");
            }} label={file ? file.name : "Choose a file to hash"} hint={file
                ? `${formatBytes(file.size)} · modified ${new Date(file.lastModified).toLocaleString()}`
                : "Click or drag a file here. Maximum size: 250 MB."}/>
          </div>)}
      </section>

      <aside className="security-panel hash-options-panel">
        <div className="security-heading">
          <div>
            <p className="eyebrow">Hash settings</p>
            <h2>Choose the exact output</h2>
          </div>
        </div>
        <div className="hash-option-grid">
          <OptionField label="Hash algorithm" htmlFor="hash-algorithm">
            <select id="hash-algorithm" value={algorithm} onChange={(event) => {
            setAlgorithm(event.target.value as HashAlgorithm);
            resetResult();
        }}>
              {HASH_ALGORITHMS.map((value) => (<option key={value}>{value}</option>))}
            </select>
          </OptionField>
          <OptionField label="Output encoding" htmlFor="hash-encoding">
            <select id="hash-encoding" value={encoding} onChange={(event) => {
            setEncoding(event.target.value as HashEncoding);
            resetResult();
        }}>
              <option value="hex">Hexadecimal</option>
              <option value="base64">Base64</option>
            </select>
          </OptionField>
          {source === "text" ? (<OptionField label="Line endings" htmlFor="hash-line-endings">
              <select id="hash-line-endings" value={lineEndings} onChange={(event) => {
                setLineEndings(event.target.value as HashLineEndings);
                resetResult();
            }}>
                <option value="preserve">Preserve exactly</option>
                <option value="lf">Normalize to LF</option>
                <option value="crlf">Normalize to CRLF</option>
              </select>
            </OptionField>) : null}
          <label className="developer-check">
            <input type="checkbox" checked={uppercaseHex} disabled={encoding !== "hex"} onChange={(event) => setUppercaseHex(event.target.checked)}/>
            Uppercase hexadecimal
          </label>
        </div>
        {source === "file" ? (<ToolActions>
            <button type="button" className="primary-button" onClick={generateFileDigest} disabled={!file || status === "working"}>
              {status === "working" ? (<>
                  <LoaderCircle className="hash-spinner" aria-hidden="true"/>
                  Hashing file…
                </>) : ("Generate file hash")}
            </button>
          </ToolActions>) : (<p className="hash-live-note" aria-live="polite">
            {status === "working"
                ? "Updating hash…"
                : output
                    ? "Hash updated from the current text."
                    : "The hash will update as you type."}
          </p>)}
        {error ? <ValidationMessage type="error" message={error}/> : null}
      </aside>

      <section className="security-panel hash-result-panel">
        <div className="security-heading">
          <div>
            <p className="eyebrow">Calculated digest</p>
            <h2>{algorithm} {encoding === "hex" ? "hexadecimal" : "Base64"}</h2>
          </div>
          {status === "ready" ? <CheckCircle2 aria-hidden="true"/> : null}
        </div>
        <TextField id="hash-output" label={`${algorithm} hash (${encoding === "hex" ? "hex" : "Base64"})`} value={displayOutput} readOnly rows={4}/>
        <ToolActions>
          <CopyButton text={displayOutput} toolSlug="hash-generator">
            Copy hash
          </CopyButton>
          <DownloadButton content={downloadContent} filename={downloadName} toolSlug="hash-generator">
            Download checksum
          </DownloadButton>
          <button type="button" className="secondary-button" disabled={!displayOutput} onClick={() => {
            setExpected("");
            setInput("");
            setFile(null);
            setOutput("");
            setStatus("idle");
            setError("");
        }}>
            <RotateCcw aria-hidden="true"/> Clear all
          </button>
        </ToolActions>

        <div className="hash-verifier">
          <label htmlFor="expected-checksum">Compare with a known checksum</label>
          <textarea id="expected-checksum" value={expected} onChange={(event) => setExpected(event.target.value)} rows={3} spellCheck={false} placeholder={`Paste an expected ${encoding === "hex" ? "hexadecimal" : "Base64"} checksum`}/>
          {verification === "match" ? (<ValidationMessage type="success" message="The checksums match."/>) : verification === "mismatch" ? (<ValidationMessage type="error" message="The checksums do not match."/>) : verification === "invalid" && expected ? (<ValidationMessage type="error" message={`Enter a complete ${encoding === "hex" ? "hexadecimal" : "Base64"} checksum for this algorithm.`}/>) : null}
        </div>
      </section>

      <p className="tool-note hash-guidance">
        Hashes are one-way values, not encryption. Even a one-byte or
        line-ending difference produces a different result. Use a dedicated
        password-hashing system—not a general SHA digest—for stored passwords.
      </p>
    </div>);
}
