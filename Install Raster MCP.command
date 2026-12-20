#!/bin/zsh -l
# Register the current studio folder with both clients via their supported CLIs.
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/bin:$HOME/.local/share/mise/installs/python/latest/bin:/opt/homebrew/bin:$PATH"
server="$PWD/studio/mcp_server.py"
python_path="$(command -v python3)"
if [[ ! -f "$server" || ! -x "$python_path" ]]; then
  echo "Keep this installer beside the studio folder and install Python 3."
  exit 1
fi
echo "Checking Raster Studio in $PWD"
"$python_path" - "$server" <<'PY' || exit 1
import json, subprocess, sys
request = json.dumps({"jsonrpc":"2.0","id":1,"method":"tools/list"})
reply = subprocess.check_output([sys.executable,sys.argv[1],"--no-open"],input=request+"\n",text=True,timeout=15)
tools = json.loads(reply)["result"]["tools"]
if not any(tool["name"]=="astra_open" for tool in tools):
    raise SystemExit("Raster did not report its launch tool.")
print("Raster is ready with", len(tools), "tools.")
PY
install_astra_client() {
  local client="$1" existing
  local -a extra
  command -v "$client" >/dev/null || { echo "Missing $client on PATH."; return 1; }
  if existing="$("$client" mcp get astra 2>&1)"; then
    if [[ "$existing" != *"$server"* ]]; then
      echo "$client already has a different astra entry. Left it unchanged."
      return 1
    fi
  else
    [[ "$existing" == *"No MCP server named"* ]] || { echo "$existing"; return 1; }
    if [[ "$client" == claude ]]; then extra=(--scope user); fi
    "$client" mcp add "${extra[@]}" astra -- "$python_path" "$server" || return 1
  fi
  existing="$("$client" mcp get astra 2>&1)" || { echo "$existing"; return 1; }
  [[ "$existing" == *"$server"* ]] || { echo "Could not verify $client."; return 1; }
  if [[ "$client" == claude && "$existing" != *"Scope: User"* ]]; then
    echo "Claude has a project-specific entry. Check its scope with claude mcp get astra."
    return 1
  fi
  echo "$client registration verified."
}
failed=0
install_astra_client codex || failed=1
install_astra_client claude || failed=1
if ((failed)); then
  echo "One or more registrations failed. See the messages above."
else
  echo 'Restart Codex and Claude Code, then ask "Open Raster Studio."'
fi
exit "$failed"
