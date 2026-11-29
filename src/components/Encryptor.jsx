import { useCallback, useEffect, useRef, useState } from "react";
import { decryptText, encryptText } from "../Crypto";

const mask = (text) => "*".repeat(text.length);

/** True while the Ctrl key is held down (reset when the window loses focus). */
const useCtrlPeek = () => {
    const [peeking, setPeeking] = useState(false);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === "Control") setPeeking(true);
        };
        const onKeyUp = (e) => {
            if (e.key === "Control") setPeeking(false);
        };
        const onBlur = () => setPeeking(false);

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onBlur);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", onBlur);
        };
    }, []);

    return peeking;
};

const copyToClipboard = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }
    // Fallback for non-secure contexts (e.g. http on a LAN address)
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand("copy");
    } finally {
        document.body.removeChild(ta);
    }
};

export const Encryptor = () => {
    const [raw, setRaw] = useState("");
    const [key, setKey] = useState("");
    const [result, setResult] = useState("");
    const [copied, setCopied] = useState(false);
    const peeking = useCtrlPeek();
    const copiedTimer = useRef(null);

    useEffect(() => () => clearTimeout(copiedTimer.current), []);

    const handleEncrypt = () => {
        setResult(encryptText(raw, key));
    };

    const handleDecrypt = () => {
        try {
            const res = decryptText(raw, key);
            // Wrong key / bad input usually yields an empty string
            setResult(res || "Unable to decrypt: wrong key or invalid input");
        } catch (err) {
            setResult("Unable to decrypt: wrong key or invalid input");
        }
    };

    const handleCopy = useCallback(async () => {
        if (!result) return;
        try {
            await copyToClipboard(result);
            setCopied(true);
            clearTimeout(copiedTimer.current);
            copiedTimer.current = setTimeout(() => setCopied(false), 1200);
        } catch (err) {
            console.error("Copy failed", err);
        }
    }, [result]);

    // Password inputs are masked; holding Ctrl switches them to plain text
    const inputType = peeking ? "text" : "password";

    return (
        <div className="container">
            <div className="form-group mb-3">
                <label htmlFor="noteInput">Note</label>
                <input
                    type={inputType}
                    className="form-control"
                    id="noteInput"
                    placeholder="input note to be proceed..."
                    autoComplete="off"
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                />
            </div>
            <div className="form-group mb-3">
                <label htmlFor="keyInput">Key</label>
                <input
                    type={inputType}
                    className="form-control"
                    id="keyInput"
                    autoComplete="off"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                />
            </div>
            <div className="mb-3 d-flex flex-row justify-content-between">
                <button className="btn btn-primary" onClick={handleEncrypt}>
                    Encrypt
                </button>
                <button className="btn btn-success" onClick={handleDecrypt}>
                    Decrypt
                </button>
            </div>
            <div
                className="result-box text-wrap text-break"
                onDoubleClick={handleCopy}
                title={result ? "Double click to copy, hold Ctrl to peek" : undefined}
            >
                {copied ? (
                    <span className="text-success">Copied!</span>
                ) : peeking ? (
                    result
                ) : (
                    mask(result)
                )}
            </div>
        </div>
    );
};
