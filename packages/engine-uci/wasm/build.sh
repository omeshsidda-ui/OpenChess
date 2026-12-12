#!/bin/sh
# Ubuntu 24.04 clang-18 and lld-18. No libc, WASI or external runtime.
set -eu
cd "$(dirname "$0")"
clang-18 --target=wasm32 -O3 -nostdlib -mbulk-memory -Werror -Wall -Wextra \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export-memory -Wl,-z,stack-size=524288 \
  search.c -o search.wasm
