/**
 * @name RemoveEmbed
 * @author Renan Lapazini
 * @description Automatically wraps links pasted into the message box in <> so Discord doesn't generate a preview (embed). Pasted over selected text, a link becomes the masked link [text](<link>). Use Ctrl+Shift+V to paste without changes.
 * @version 1.1.1
 * @source https://github.com/renanlapazini/RemoveEmbed
 */

"use strict";

const LINK = /^https?:\/\/[^\s<>]+$/i;
const WRAPPED_LINK = /^<https?:\/\/[^\s<>]+>$/i;
const SINGLE_LINK = /^\s*(?:<(https?:\/\/[^\s<>]+)>|(https?:\/\/[^\s<>]+))\s*$/i;

/**
 * Returns the text with each link wrapped in <>, or null when there is nothing to change.
 *
 * Only acts when the pasted text is made up of links alone (separated by
 * spaces or line breaks). Text with other words, such as a command or a code
 * snippet that contains a URL, is pasted as is.
 */
function wrapLinks(text) {
    // With the capturing group, even indices hold the words and odd indices the whitespace.
    const parts = text.split(/(\s+)/);
    let changed = false;

    for (let i = 0; i < parts.length; i += 2) {
        const part = parts[i];
        if (part === "" || WRAPPED_LINK.test(part)) continue;
        if (!LINK.test(part)) return null;
        parts[i] = `<${part}>`;
        changed = true;
    }

    return changed ? parts.join("") : null;
}

/**
 * Decides the text that replaces the paste, or returns null to leave the paste
 * to Discord.
 *
 * A single link pasted over selected text becomes the masked link
 * [text](<link>), as Discord does, but without the embed. If the selection has
 * a line break or is already a link, the new link simply replaces it.
 */
function textToPaste(pasted, selected) {
    const link = SINGLE_LINK.exec(pasted);
    // The editor uses zero-width characters that end up in the selection.
    const label = selected.replace(/\uFEFF/g, "");

    if (link && label.trim() && !/[\r\n]|https?:\/\//i.test(label)) {
        // Whitespace at the ends of the selection (common with double-click) stays outside the brackets.
        const [, before, text, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(label);
        return `${before}[${text}](<${link[1] || link[2]}>)${after}`;
    }

    return wrapLinks(pasted);
}

/** Tells whether the cursor sits right after a "<" typed by the user. */
function cursorAfterLessThan() {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed) return false;

    const { anchorNode, anchorOffset } = selection;
    return anchorNode?.nodeType === Node.TEXT_NODE
        && anchorNode.data.slice(0, anchorOffset).endsWith("<");
}

function insertIntoEditor(target, text) {
    // Hands the editor a paste holding only the changed text, so Discord treats
    // it as a regular paste (replacing the selection, line breaks and so on).
    const data = new DataTransfer();
    data.setData("text/plain", text);
    const paste = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
    target.dispatchEvent(paste);

    // Whoever handles a paste cancels the event; if nobody did, insert the text directly.
    if (!paste.defaultPrevented) document.execCommand("insertText", false, text);
}

module.exports = class RemoveEmbed {
    start() {
        this.ignoreUntil = 0;

        this.onKeyDown = (event) => {
            if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === "KeyV") {
                this.ignoreUntil = Date.now() + 500;
            }
        };
        this.onPaste = (event) => this.handlePaste(event);

        // Capture phase: the plugin sees the paste before Discord's editor does.
        document.addEventListener("keydown", this.onKeyDown, true);
        document.addEventListener("paste", this.onPaste, true);
    }

    stop() {
        document.removeEventListener("keydown", this.onKeyDown, true);
        document.removeEventListener("paste", this.onPaste, true);
    }

    handlePaste(event) {
        // Ignores synthetic pastes, including the one the plugin itself dispatches.
        if (!event.isTrusted || !event.clipboardData) return;

        if (Date.now() < this.ignoreUntil) {
            this.ignoreUntil = 0;
            return;
        }

        const target = event.target instanceof Element ? event.target : event.target?.parentElement;
        if (!target?.closest('[data-slate-editor="true"]')) return;
        if (event.clipboardData.files.length) return;

        const selected = window.getSelection()?.toString() ?? "";
        const text = textToPaste(event.clipboardData.getData("text/plain"), selected);
        if (!text || cursorAfterLessThan()) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        insertIntoEditor(target, text);
    }
};
