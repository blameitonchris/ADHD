#!/bin/sh
# Unsigned build for a Mac with Xcode and the iOS simulator SDK installed.
set -eu
cd "$(dirname "$0")/.."
export CAP_TELEMETRY_DISABLED=1
xcodebuild -version
node -v
npm ci
npm run ios:sync
xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath "$PWD/ios/DerivedData" \
  CODE_SIGNING_ALLOWED=NO build
