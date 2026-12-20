# Using Raster with Claude Code and Codex

## Install for both clients on macOS

Keep the extracted folder in a permanent location. Double-click **Install Raster MCP.command** in Finder. It checks the server, registers it in your user configuration for both clients, and verifies both entries. It leaves different existing entries named astra alone. Restart each client and ask it to open Raster Studio.

## Try one session on macOS

Open **Raster with Claude.command** or **Raster with Codex.command** in the extracted folder. Each shortcut launches one terminal session with the same Raster MCP server configured. This leaves your usual client settings untouched. Sign in to the chosen CLI beforehand.

Try this prompt in that terminal.

> Open Raster Studio, show Wick, and stop on frame four. Let me pick the motion before changing anything.

The first Raster tool call starts a loopback server on port 8731 if needed, then opens a browser tab. Both clients can use the same tab. Check for **MCP linked** in the header. If the browser doesn't open, visit http://127.0.0.1:8731/ while the client is running. Keep the session that started the server open. For a server that outlives either client, start **Raster Studio.command** first.

**Chat handoff** lets the connected assistant take the next step. Choose it in the studio, submit a brief or a change, and leave the request open. Tell the assistant “Read and answer the pending Raster request.” The client can read the request and send the drawing directly. Standard MCP clients act when prompted. An idle terminal will not automatically start a new turn. You can also copy and paste JSON from the dialog.

**Codex** in the studio uses a separate local Codex CLI call. A connected Claude Code session can draw using its own tools and chat handoff without a Codex login. **Offline kit** uses the built-in drawing templates. An index.html opened directly from disk has no live connection.

## Use elsewhere

Launch a single configured session from the current directory with either command. The scripts resolve the server location from their own paths.

```sh
python3 studio/client.py claude
python3 studio/client.py codex
```

To register persistently instead, run the desired client command below once from the extracted studio folder, then restart that client. These commands change your account's CLI configuration. The shortcut launchers do not run them. Keep the folder in place after registration.

```sh
claude mcp add --scope user astra -- "$(command -v python3)" "$PWD/studio/mcp_server.py"
codex mcp add astra -- "$(command -v python3)" "$PWD/studio/mcp_server.py"
```

To remove that persistent registration use `claude mcp remove --scope user astra` or `codex mcp remove astra`. To run the server with another stdio host, choose the Python executable and supply the absolute path to studio/mcp_server.py as its first argument. Optional arguments include `--port 8740` to use another port and `--no-open` to control browser startup manually. Ports have separate browser storage.

## Commands available to the assistant

| Tool | Use |
| --- | --- |
| astra_open | Open the app, reconnect, or select a project and one-based revision. |
| astra_inspect | Read the current frame, proof, layers, history, selection and any pending request. Set pixels to true for the raw rows of the selected frame. |
| astra_create | Draw up to three variations for a new project. |
| astra_edit | Apply a recipe as a new revision. A feedback rectangle protects all other pixels. |
| astra_timeline | Seek to a one-based frame number and optionally play. |
| astra_animate | Start an idle, walk, run, attack or float study from the displayed frame, or advance a stage. |
| astra_reply | Respond to the specific pending request in the browser. |

Inspect the sprite before editing. The expected value on an edit or animation is the revision handle returned by the studio. A stale handle fails safely. Timelines count frames from one in the UI and astra_timeline. Recipe frame selectors use zero-based indices, such as `@0 Face dot 3 5 2`. Keep editorial approvals in the studio.

## Connection details

The [MCP stdio transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) carries JSON messages. The local browser sends the current project's proof and structured art data in response to specific tool calls. This includes the brief, project names and current direction. Chat handoff also exposes its pending request to the connected client. Only connect a trusted local client. The link button lets a tab disconnect or claim the active connection. A new tool call can open a fresh tab if none is linked.

One tab receives commands at a time. Keep work in one tab to avoid conflicting browser storage changes. If the owner exits, restart the server and refresh the page to get the new connection token. If a command times out after delivery, inspect before repeating it. Export project backups before switching URLs or clearing browser data.
