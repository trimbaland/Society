#!/usr/bin/env bash
# Compiles the app shell (code, manifest, icon, speech library) without the game or the model.
# Usage: ABI=arm64-v8a LIB=path/libsociety_ear.so OUT=shell.apk [DEBUG=1] tools/build_android.sh
# tools/pack_android.py then adds the game and the model. Never commit a signing key or an APK.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"; work="$(mktemp -d)"
sdk="${ANDROID_HOME:?Set ANDROID_HOME}"; jar="${ANDROID_JAR:-$(ls -d "$sdk"/platforms/android-3[4-6]/android.jar | sort -V | tail -1)}"; bt="$(ls -d "$sdk"/build-tools/3[4-6]*.0 | sort -V | tail -1)"
mkdir -p "$work/classes" "$work/lib/$ABI"; cp "$LIB" "$work/lib/$ABI/libsociety_ear.so"
"$bt/aapt2" compile --dir "$root/android/res" -o "$work/res.zip"
"$bt/aapt2" link -I "$jar" --manifest "$root/android/AndroidManifest.xml" ${DEBUG:+--debug-mode} -o "$work/base.apk" "$work/res.zip"
javac -encoding UTF-8 --release 11 -nowarn -proc:none -classpath "$jar" -d "$work/classes" "$root"/android/java/app/society/*.java
find "$work/classes" -name '*.class' -print0 | xargs -0 "$bt/d8" --release --min-api 28 --lib "$jar" --output "$work"
(cd "$work" && zip -q base.apk classes.dex "lib/$ABI/libsociety_ear.so"); cp "$work/base.apk" "$OUT"; rm -rf "$work"
