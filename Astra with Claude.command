#!/bin/zsh -l
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
exec python3 studio/client.py claude
