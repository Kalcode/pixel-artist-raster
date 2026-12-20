"""Launch one client session with Raster available, without editing shared config."""
import argparse
import json
import os
from pathlib import Path
import shutil
import sys


def invocation(client):
    script = str(Path(__file__).resolve().with_name("mcp_server.py"))
    python = sys.executable
    if client == "codex":
        table = (
            "mcp_servers.astra={command="
            + json.dumps(python, ensure_ascii=False)
            + ",args="
            + json.dumps([script], ensure_ascii=False)
            + "}"
        )
        return ["codex", "-c", table]
    config = {
        "mcpServers": {"astra": {"type": "stdio", "command": python, "args": [script]}}
    }
    return ["claude", "--mcp-config", json.dumps(config)]


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("client", choices=("codex", "claude"))
    options = p.parse_args()
    argv = invocation(options.client)
    exe = shutil.which(argv[0])
    if not exe:
        raise SystemExit(
            f"{argv[0]} is missing from PATH. Install or sign into the client first."
        )
    os.execv(exe, argv)
