#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export CAP_TELEMETRY_DISABLED=1
mkdir -p reports
trap 'echo "::error::Simulator check failed at line $LINENO. Inspect build.log"' ERR
uname -m
xcodebuild -version
swift --version
xcrun simctl list runtimes
xcrun simctl list devices available -j > reports/devices.json
node -v
npm ci
npm run build
npm run ios:sync
args=(-project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -derivedDataPath "$PWD/ios/DerivedData" CODE_SIGNING_ALLOWED=NO)
xcodebuild -list -project ios/App/App.xcodeproj
xcodebuild "${args[@]}" -resolvePackageDependencies
xcodebuild "${args[@]}" -showdestinations
xcodebuild "${args[@]}" -destination 'generic/platform=iOS Simulator' -resultBundlePath "reports/build-$RANDOM.xcresult" build
phone=$(node -e 'const d=require("./reports/devices.json").devices
for(const k of Object.keys(d).filter(k=>k.includes(".iOS-")).sort((a,b)=>b.localeCompare(a,"en",{numeric:true}))){
const p=d[k].find(x=>x.isAvailable&&x.name.startsWith("iPhone"))
if(p){console.log(p.udid);break}}')
if [[ -z "$phone" ]]; then echo "::error::No available iPhone simulator"; exit 2; fi
echo "Selected $phone"
xcrun simctl bootstatus "$phone" -b
sdk=$(xcrun --sdk iphonesimulator --show-sdk-path)
xcrun --sdk iphonesimulator swiftc -sdk "$sdk" -target arm64-apple-ios16.0-simulator ios/App/Shared.swift ios/Tests/main.swift -o "$PWD/ios/DerivedData/DayChecks"
xcrun simctl spawn "$phone" "$PWD/ios/DerivedData/DayChecks" | tee reports/checks.txt
app="$PWD/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app"
test -x "$app/PlugIns/DirectionWidgets.appex/DirectionWidgets"
xcrun simctl install "$phone" "$app"
bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")
xcrun simctl launch "$phone" "$bundle"
sleep 8
xcrun simctl io "$phone" screenshot reports/launch.png
xcrun simctl spawn "$phone" launchctl list | grep -F "$bundle" | awk '$1 ~ /^[0-9]+$/ {print; ok=1} END{exit !ok}'
echo "Simulator process survived launch" >reports/smoke.txt
