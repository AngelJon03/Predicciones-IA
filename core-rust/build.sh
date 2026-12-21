#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
rustc --edition=2021 --crate-type=cdylib --target wasm32-unknown-unknown -C opt-level=s -C strip=symbols -C panic=abort core-rust/lib.rs -o dist/modelo/core.wasm
