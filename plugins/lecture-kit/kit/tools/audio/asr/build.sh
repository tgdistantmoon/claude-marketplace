#!/bin/zsh
# Builds ASRTool.app (on-device speech-to-text). Needs: Dictation ON (System Settings > Keyboard), and the first run asks for
# Speech Recognition permission for "ASRTool". Run with:
#   open -W -n ASRTool.app --stdout out.txt --stderr err.txt --args "<wav>" <startSec> <durSec> 10
# (10-second chunks: longer chunks drop most of the words.) Output lines: absolute wav seconds <TAB> text.
cd "${0:A:h}"; swiftc -O asr.swift -o asr -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __info_plist -Xlinker Info.plist
A=ASRTool.app/Contents; mkdir -p $A/MacOS
sed 's#<key>CFBundleName</key>#<key>CFBundleExecutable</key><string>asr</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleName</key>#' Info.plist > $A/Info.plist
cp asr $A/MacOS/asr; codesign -s - --force --deep ASRTool.app
