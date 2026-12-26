#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export CAP_TELEMETRY_DISABLED=1
mkdir -p reports
trap 'echo "::error::Simulator check failed at line $LINENO. Inspect build.log"' ERR
stage=${1:-all}
app="$PWD/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app"
if [[ $stage == all || $stage == inventory ]]; then
echo "::notice::$(uname -m) $(xcodebuild -version | tr '\n' ' ') $(swift --version | tr '\n' ' ')"
python3 scripts/simctl.py list runtimes
python3 scripts/simctl.py list devices available -j > reports/devices.json
node -e 'for(const [os, devices] of Object.entries(require("./reports/devices.json").devices)){const names=devices.filter(x=>x.name.startsWith("iPhone")).map(x=>x.name);if(names.length)console.log("::notice::"+os+" "+names.join(", "))}'
fi
if [[ $stage == all ]]; then
node -v
npm ci --no-audit --no-fund --fetch-retries=2
npm run build
npm run ios:sync
echo "::notice::Web build and iOS sync complete"
fi
args=(-project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -derivedDataPath "$PWD/ios/DerivedData" CODE_SIGNING_ALLOWED=NO)
if [[ $stage == all || $stage == validate ]]; then
xcodebuild -list -project ios/App/App.xcodeproj
xcodebuild "${args[@]}" -resolvePackageDependencies
xcodebuild "${args[@]}" -showdestinations
fi
if [[ $stage == all || $stage == compile ]]; then
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  cp ios/Tests/shopping.js ios/App/App/public/shopping.js
fi
xcodebuild "${args[@]}" -destination 'generic/platform=iOS Simulator' -resultBundlePath "reports/build-$RANDOM.xcresult" build
test -x "$app/App"
test -x "$app/PlugIns/DirectionWidgets.appex/DirectionWidgets"
echo "::notice::Compiled App and embedded DirectionWidgets binaries"
fi
if [[ $stage =~ ^(all|boot|test|launch|create|edit|verify)$ ]]; then
phone=$(node -e 'const d=require("./reports/devices.json").devices
const list=Object.keys(d).filter(k=>/\.iOS-\d+-\d+$/.test(k)).sort((a,b)=>a.localeCompare(b,"en",{numeric:true})).flatMap(k=>d[k].filter(x=>x.isAvailable&&x.name.startsWith("iPhone")).map(x=>({...x,os:k})))
const p=list.find(x=>x.name==="iPhone 17")||list[0]
if(p){console.error("::notice::Selected "+p.name+" "+p.os);console.log(p.udid)}')
if [[ -z "$phone" ]]; then echo "::error::No available iPhone simulator"; exit 2; fi
echo "::notice::Selected $phone"
fi
if [[ $stage == all || $stage == boot ]]; then
python3 scripts/simctl.py boot "$phone" || python3 scripts/simctl.py list devices booted | grep -F "$phone"
# Check simulator services directly even if a system data migrator reports an error.
for attempt in {1..45}; do
  if python3 scripts/simctl.py listapps "$phone" 2>/dev/null | grep -F com.apple.Preferences >/dev/null; then
    echo "::notice::Simulator app service ready"
    exit_status=0
    break
  fi
  sleep 3
done
test "${exit_status:-1}" = 0
fi
if [[ $stage == all || $stage == test ]]; then
mkdir -p ios/DerivedData
sdk=$(xcrun --sdk iphonesimulator --show-sdk-path)
xcrun --sdk iphonesimulator swiftc -sdk "$sdk" -target arm64-apple-ios16.0-simulator ios/App/Shared.swift ios/Tests/main.swift -o "$PWD/ios/DerivedData/DayChecks"
python3 scripts/simctl.py spawn "$phone" "$PWD/ios/DerivedData/DayChecks" | tee reports/checks.txt
echo "::notice::$(tr '\n' ' ' < reports/checks.txt)"
fi
if [[ $stage == all || $stage == launch ]]; then
echo "::notice::Beginning fresh simulator install"
python3 scripts/simctl.py install "$phone" "$app"
echo "::notice::Installed app. Starting smoke test"
bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")
python3 scripts/simctl.py launch "$phone" "$bundle"
sleep 8
python3 scripts/simctl.py io "$phone" screenshot reports/launch.png || echo "::warning::Launch screenshot unavailable"
python3 scripts/simctl.py spawn "$phone" launchctl list | grep -F "$bundle" | awk '$1 ~ /^[0-9]+$/ {print; ok=1} END{exit !ok}'
echo "::notice::Simulator process survived launch" | tee reports/smoke.txt
fi
if [[ $stage =~ ^(create|edit|verify)$ ]]; then
  phase=$stage
  bundle=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Info.plist")
  container=$(python3 scripts/simctl.py get_app_container "$phone" "$bundle" data)
  if [[ -e "$container/tmp/$phase.txt" ]]; then echo "::error::Unexpected prior test state"; exit 1; fi
  echo "::notice::Starting shopping $phase"
  SIMCTL_CHILD_DIRECTION_SHOP_TEST="$phase" python3 scripts/simctl.py launch --terminate-running-process "$phone" "$bundle"
  file="$container/tmp/$phase.txt"
  for i in {1..90}; do [[ -s "$file" ]] && break; sleep 1; done
  if [[ ! -s "$file" ]]; then
    echo "::error::No WKWebView result for $phase after 90 seconds"
  else
    head -c 600 "$file" | tee -a reports/shopping.txt
    echo
  fi
  grep -q "^PASS $phase seven items" "$file"
  echo "::notice::$(head -c 200 "$file")"
  python3 scripts/simctl.py io "$phone" screenshot "reports/$phase.png" || echo "::warning::Screenshot unavailable for $phase"
fi
