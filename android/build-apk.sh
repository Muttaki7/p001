#!/usr/bin/env bash
# Builds a signed APK with the Android SDK command-line tools (no Gradle, no downloads).
# Ubuntu/Debian: sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
# Sign releases with your own key: KEYSTORE=/path/key.jks KEYSTORE_PASS=... bash android/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"

ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
DX="${DX:-dalvik-exchange}"
rm -rf build && mkdir -p build/classes

if [ -z "${KEYSTORE:-}" ]; then
  KEYSTORE="$HOME/.p001-debug.keystore"
  KEYSTORE_PASS="android"
  [ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" \
    -alias erp -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=ERP test build"
  echo "Signing with a local TEST key."
fi

aapt2 compile --dir res -o build/res.zip
aapt2 link -o build/unsigned.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml \
  --min-sdk-version 26 --target-sdk-version 34 --version-code 1 --version-name 1.0.0 build/res.zip
javac --release 8 -nowarn -classpath "$ANDROID_JAR" -d build/classes src/com/p001/erp/*.java
"$DX" --dex --min-sdk-version=26 --output=build/classes.dex build/classes
(cd build && zip -q unsigned.apk classes.dex)
zipalign -f 4 build/unsigned.apk build/aligned.apk
export KEYSTORE_PASS
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --out build/erp.apk build/aligned.apk
apksigner verify build/erp.apk
echo "APK: android/build/erp.apk"
