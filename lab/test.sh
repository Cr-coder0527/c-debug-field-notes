#!/bin/sh
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT HUP INT TERM
"${CC:-cc}" -std=c11 -Wall -Wextra -Wpedantic -Werror -O1 \
  -fsanitize=address,undefined -fno-omit-frame-pointer \
  "$here/diagnosis.c" -o "$work/diagnosis"
ASAN_OPTIONS=detect_leaks=0 "$work/diagnosis" "$@"
