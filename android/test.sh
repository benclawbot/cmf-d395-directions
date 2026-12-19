#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"; o="$(mktemp -d)";trap 'rm -rf "$o"' EXIT
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -d "$o" app/src/main/java/dev/velanav/{Parser,Cue,BridgeClient}.java tests/{Check,BridgeFixture}.java
java -cp "$o" dev.velanav.Check
node tests/roundtrip.mjs "$o"
