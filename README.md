# RemoveEmbed

A [BetterDiscord](https://betterdiscord.app) plugin that keeps Discord from generating previews (embeds) for the links you paste.

## What it does

- A link pasted into the message box is wrapped in `<>`, which Discord shows as a plain link with no embed: `https://example.com` becomes `<https://example.com>`.
- A link pasted over selected text becomes a masked link with no embed: `[selected text](<https://example.com>)`.
- Several links pasted at once, separated by spaces or line breaks, are each wrapped in `<>`.
- **Ctrl+Shift+V** pastes without changes, for when you do want the embed.

The paste is left untouched when it:

- has other words besides links, such as a command or a code snippet with a URL;
- is a link already wrapped in `<>`;
- is an image or a file;
- is a link that doesn't start with `http://` or `https://`.

If you type `<` right before pasting, the link is pasted as is, so you don't end up with `<<link>`.

## Installation

1. Download [`RemoveEmbed.plugin.js`](RemoveEmbed.plugin.js).
2. Move it to the BetterDiscord plugins folder (in Discord: **User Settings → Plugins → Open Plugins Folder**).
3. Enable **RemoveEmbed** in the plugin list.

## License

[MIT](LICENSE)
