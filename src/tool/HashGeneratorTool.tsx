import { useDeferredValue, useEffect, useMemo, useState, } from "react";
import { useLocale, useTranslations } from "use-intl";
import { CheckCircle2, FileCheck2, LoaderCircle, RotateCcw } from "lucide-react";
import { CopyButton } from "../components/CopyButton";
import { DownloadButton } from "../components/DownloadButton";
import { FileDropzone } from "../components/FileDropzone";
import { OptionField } from "../components/OptionField";
import { TextField } from "../components/TextWorkspace";
import { ToolActions } from "../components/ToolActions";
import { ValidationMessage } from "../components/ValidationMessage";
import { truncateFilename } from "../lib/public-tools/outputFilename";
import { generateFileHash, generateHash, prepareHashText, verifyHashDigest, type HashAlgorithm, type HashEncoding, type HashLineEndings, } from "../lib/public-tools/hash";
type HashSource = "text" | "file";
type HashErrorKey = "unavailable" | "fileTooLarge" | "fileFailed";
const MAX_FILE_BYTES = 250 * 1024 * 1024;
const HASH_ALGORITHMS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
const HASH_STATUS = {
    idle: "idle",
    working: "working",
    ready: "ready",
} as const;
type HashStatus = (typeof HASH_STATUS)[keyof typeof HASH_STATUS];
function safeFilename(value: string) {
    return Array.from(value, (character) => (character.codePointAt(0) ?? 0) < 32 || /[<>:"/\\|?*]/u.test(character)
        ? "_"
        : character)
        .join("")
        .slice(0, 120);
}
export function HashGeneratorTool() {
    const locale = useLocale();
    const t = useTranslations("tools.privacy.hash-generator.tool");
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
    const [status, setStatus] = useState<HashStatus>(HASH_STATUS.idle);
    const [errorKey, setErrorKey] = useState<HashErrorKey | null>(null);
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
                setStatus(HASH_STATUS.ready);
                setErrorKey(null);
            }
            catch {
                if (!active)
                    return;
                setOutput("");
                setStatus(HASH_STATUS.idle);
                setErrorKey("unavailable");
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
    const downloadName = `${safeFilename(file?.name || t("download.textFilename"))}.${checksumExtension}`;
    const checksumSubject = (file?.name || t("download.textSubject")).replace(/[\r\n]/gu, " ");
    const downloadContent = displayOutput
        ? `${displayOutput}  ${checksumSubject}\n`
        : "";
    const formatBytes = (bytes: number) => {
        if (bytes < 1024) {
            return t("units.bytes", { value: bytes.toLocaleString(locale) });
        }
        if (bytes < 1024 * 1024) {
            return t("units.kilobytes", { value: (bytes / 1024).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
        }
        return t("units.megabytes", {
            value: (bytes / (1024 * 1024)).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        });
    };
    const encodingLabel = encoding === "hex"
        ? t("result.hexadecimal")
        : t("result.base64");
    const shortEncodingLabel = encoding === "hex"
        ? t("result.hex")
        : t("result.base64");
    const resetResult = () => {
        setOutput("");
        setStatus(input.length && source === "text" ? HASH_STATUS.working : HASH_STATUS.idle);
        setErrorKey(null);
    };
    const changeSource = (nextSource: HashSource) => {
        setSource(nextSource);
        setOutput("");
        setErrorKey(null);
        setStatus(nextSource === "text" && input.length ? HASH_STATUS.working : HASH_STATUS.idle);
    };
    const generateFileDigest = async () => {
        if (!file)
            return;
        if (file.size > MAX_FILE_BYTES) {
            setErrorKey("fileTooLarge");
            return;
        }
        setStatus(HASH_STATUS.working);
        setErrorKey(null);
        setOutput("");
        try {
            await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
            const digest = await generateFileHash(file, algorithm, encoding);
            setOutput(digest);
            setStatus(HASH_STATUS.ready);
        }
        catch {
            setStatus(HASH_STATUS.idle);
            setErrorKey("fileFailed");
        }
    };
    return (<div className="hash-workbench">
      <section className="security-panel hash-source-panel">
        <div className="security-heading">
          <div>
            <p className="eyebrow">{t("source.eyebrow")}</p>
            <h2>{t("source.heading")}</h2>
          </div>
          <FileCheck2 aria-hidden="true"/>
        </div>
        <div className="tab-list" role="tablist" aria-label={t("source.tabsAria")}>
          <button type="button" role="tab" aria-selected={source === "text"} aria-controls="hash-text-panel" className={source === "text" ? "active" : ""} onClick={() => changeSource("text")}>
            {t("source.text")}
          </button>
          <button type="button" role="tab" aria-selected={source === "file"} aria-controls="hash-file-panel" className={source === "file" ? "active" : ""} onClick={() => changeSource("file")}>
            {t("source.file")}
          </button>
        </div>

        {source === "text" ? (<div id="hash-text-panel" role="tabpanel">
            <TextField id="hash-input" label={t("source.textLabel")} value={input} onChange={(value) => {
                setInput(value);
                setOutput(value ? output : "");
                setStatus(value ? HASH_STATUS.working : HASH_STATUS.idle);
                setErrorKey(null);
            }} rows={9} placeholder={t("source.placeholder")}/>
            <div className="hash-source-stats" aria-label={t("source.detailsAria")}>
              <span>{t("source.characters", { count: input.length.toLocaleString(locale) })}</span>
              <span>{t("source.utf8Bytes", { count: textBytes.toLocaleString(locale) })}</span>
              <span>
                {lineEndings === "preserve"
                ? t("source.originalEndings")
                : lineEndings === "lf"
                    ? t("source.lfEndings")
                    : t("source.crlfEndings")}
              </span>
            </div>
          </div>) : (<div id="hash-file-panel" role="tabpanel">
            <FileDropzone key={file ? `${file.name}-${file.size}-${file.lastModified}` : "empty"} accept="*/*" ariaLabel={t("source.fileAria")} onFileSelected={(selected) => {
                if (selected.size > MAX_FILE_BYTES) {
                    setFile(null);
                    setOutput("");
                    setStatus(HASH_STATUS.idle);
                    setErrorKey("fileTooLarge");
                    return;
                }
                setFile(selected);
                setOutput("");
                setStatus(HASH_STATUS.idle);
                setErrorKey(null);
            }} label={file ? t("source.differentFile") : t("source.chooseFile")} hint={file
                ? undefined
                : t("source.fileHint")}/>
            {file ? (<div className="selected-file">
                <strong>{truncateFilename(file.name)}</strong>
                <span>
                  {t("source.modified", {
                    size: formatBytes(file.size),
                    date: new Date(file.lastModified).toLocaleString(locale),
                })}
                </span>
              </div>) : null}
          </div>)}
      </section>

      <aside className="security-panel hash-options-panel">
        <div className="security-heading">
          <div>
            <p className="eyebrow">{t("settings.eyebrow")}</p>
            <h2>{t("settings.heading")}</h2>
          </div>
        </div>
        <div className="hash-option-grid">
          <OptionField label={t("settings.algorithm")} htmlFor="hash-algorithm">
            <select id="hash-algorithm" value={algorithm} onChange={(event) => {
            setAlgorithm(event.target.value as HashAlgorithm);
            resetResult();
        }}>
              {HASH_ALGORITHMS.map((value) => (<option key={value}>{value}</option>))}
            </select>
          </OptionField>
          <OptionField label={t("settings.encoding")} htmlFor="hash-encoding">
            <select id="hash-encoding" value={encoding} onChange={(event) => {
            setEncoding(event.target.value as HashEncoding);
            resetResult();
        }}>
              <option value="hex">{t("settings.hexadecimal")}</option>
              <option value="base64">{t("settings.base64")}</option>
            </select>
          </OptionField>
          {source === "text" ? (<OptionField label={t("settings.lineEndings")} htmlFor="hash-line-endings">
              <select id="hash-line-endings" value={lineEndings} onChange={(event) => {
                setLineEndings(event.target.value as HashLineEndings);
                resetResult();
            }}>
                <option value="preserve">{t("settings.preserve")}</option>
                <option value="lf">{t("settings.normalizeLf")}</option>
                <option value="crlf">{t("settings.normalizeCrlf")}</option>
              </select>
            </OptionField>) : null}
          <label className="developer-check">
            <input type="checkbox" checked={uppercaseHex} disabled={encoding !== "hex"} onChange={(event) => setUppercaseHex(event.target.checked)}/>
            {t("settings.uppercase")}
          </label>
        </div>
        {source === "file" ? (<ToolActions>
            <button type="button" className="primary-button" onClick={generateFileDigest} disabled={!file || status === HASH_STATUS.working}>
              {status === HASH_STATUS.working ? (<>
                  <LoaderCircle className="hash-spinner" aria-hidden="true"/>
                  {t("settings.hashingFile")}
                </>) : (t("settings.generateFile"))}
            </button>
          </ToolActions>) : (<p className="hash-live-note" aria-live="polite">
            {status === HASH_STATUS.working
                ? t("settings.updating")
                : output
                    ? t("settings.updated")
                    : t("settings.typeHint")}
          </p>)}
        {errorKey ? (<ValidationMessage type="error" message={t(`errors.${errorKey}`)}/>) : null}
      </aside>

      <section className="security-panel hash-result-panel">
        <div className="security-heading">
          <div>
            <p className="eyebrow">{t("result.eyebrow")}</p>
            <h2>{t("result.heading", { algorithm, encoding: encodingLabel })}</h2>
          </div>
          {status === HASH_STATUS.ready ? <CheckCircle2 aria-hidden="true"/> : null}
        </div>
        <TextField id="hash-output" label={t("result.label", {
            algorithm,
            encoding: shortEncodingLabel,
        })} value={displayOutput} readOnly rows={4}/>
        <ToolActions sticky>
          <CopyButton text={displayOutput} toolSlug="hash-generator">
            {t("result.copy")}
          </CopyButton>
          <DownloadButton content={downloadContent} filename={downloadName} toolSlug="hash-generator">
            {t("result.download")}
          </DownloadButton>
          <button type="button" className="secondary-button" disabled={!displayOutput} onClick={() => {
            setExpected("");
            setInput("");
            setFile(null);
            setOutput("");
            setStatus(HASH_STATUS.idle);
            setErrorKey(null);
        }}>
            <RotateCcw aria-hidden="true"/> {t("result.clear")}
          </button>
        </ToolActions>

        <div className="hash-verifier">
          <label htmlFor="expected-checksum">{t("verify.label")}</label>
          <textarea id="expected-checksum" value={expected} onChange={(event) => setExpected(event.target.value)} rows={3} spellCheck={false} placeholder={t("verify.placeholder", { encoding: encodingLabel })}/>
          {verification === "match" ? (<ValidationMessage type="success" message={t("verify.match")}/>) : verification === "mismatch" ? (<ValidationMessage type="error" message={t("verify.mismatch")}/>) : verification === "invalid" && expected ? (<ValidationMessage type="error" message={t("verify.invalid", { encoding: encodingLabel })}/>) : null}
        </div>
      </section>

      <p className="tool-note hash-guidance">{t("guidance")}</p>
    </div>);
}
