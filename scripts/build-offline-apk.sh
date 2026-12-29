#!/usr/bin/env bash
# Optional fallback: package the identical Web export in a self-contained Android WebView.
set -euo pipefail
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK path}"
BT="$ANDROID_HOME/build-tools/36.0.0"
JAR="$ANDROID_HOME/platforms/android-36/android.jar"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
test -f dist/index.html
BUILD="$ROOT/build-check/offline-apk"
rm -rf "$BUILD"
mkdir -p "$BUILD/assets/web" "$BUILD/classes" "$BUILD/dex"
cp -r dist/. "$BUILD/assets/web/"
# APK already has offline assets; don't install a browser service worker inside the WebView.
python3 - "$BUILD/assets/web/index.html" <<'PY'
import re,sys
p=sys.argv[1]
s=open(p).read()
s=re.sub(r'<script>if\("serviceWorker"in navigator\)\{navigator\.serviceWorker\.register\("/sw\.js"\)\.catch\(console\.warn\);\}</script>','',s)
open(p,'w').write(s)
PY
"$BT/aapt2" compile --dir android-offline-wrapper/res -o "$BUILD/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest android-offline-wrapper/AndroidManifest.xml -A "$BUILD/assets" --min-sdk-version 24 --target-sdk-version 34 -o "$BUILD/unsigned.apk" "$BUILD/res.zip"
javac --release 8 -classpath "$JAR" -d "$BUILD/classes" android-offline-wrapper/src/fr/foodjubi/prismnexus/offline/MainActivity.java
mapfile -t classes < <(find "$BUILD/classes" -name '*.class')
"$BT/d8" --lib "$JAR" --min-api 24 --output "$BUILD/dex" "${classes[@]}"
(cd "$BUILD/dex" && zip -q -j "$BUILD/unsigned.apk" *.dex)
"$BT/zipalign" -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
# Local test signing only. For publication configure a personal release key.
"$BT/apksigner" sign --ks android/app/debug.keystore --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out "$BUILD/Prism_Nexus_Offline.apk" "$BUILD/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$BUILD/Prism_Nexus_Offline.apk"
"$BT/aapt2" dump badging "$BUILD/Prism_Nexus_Offline.apk" | head -10
