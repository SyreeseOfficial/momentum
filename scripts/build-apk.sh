#!/usr/bin/env bash
# Builds the signed release APK. Key + passwords live outside the repo (~/.momentum-signing, ~/.gradle/gradle.properties).
set -e
cd "$(dirname "$0")/.."
export ANDROID_HOME=${ANDROID_HOME:-$HOME/Android/Sdk}
[ -d android ] || { npx expo prebuild --platform android; git checkout package.json; }
# Point the release build at our own key (prebuild defaults to the debug key). Idempotent.
if ! grep -q MOMENTUM_STORE_FILE android/app/build.gradle; then
  python3 - <<'PY'
p='android/app/build.gradle'; s=open(p).read()
s=s.replace("    buildTypes {","""    signingConfigs {
        release {
            storeFile file(MOMENTUM_STORE_FILE)
            storePassword MOMENTUM_STORE_PASSWORD
            keyAlias MOMENTUM_KEY_ALIAS
            keyPassword MOMENTUM_KEY_PASSWORD
        }
    }
    buildTypes {""",1)
i=s.index("release {", s.index("buildTypes {"))
s=s[:i]+s[i:].replace("signingConfig signingConfigs.debug","signingConfig signingConfigs.release",1)
open(p,'w').write(s)
PY
fi
cd android && ./gradlew assembleRelease
echo "APK: $(pwd)/app/build/outputs/apk/release/app-release.apk"
