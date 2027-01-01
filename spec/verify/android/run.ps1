param([Parameter(Mandatory)][string]$Serial)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=(Resolve-Path "$PSScriptRoot/../../..").Path
$src="$root/build/native/android"
$sdk="$env:LOCALAPPDATA/Android/Sdk"
$bt="$sdk/build-tools/35.0.0"
$android="$sdk/platforms/android-35/android.jar"
$work=New-Item -ItemType Directory -Force "$root/build/profile-regression"
Push-Location $work
try {
@"
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="dev.vida.regression">
<uses-sdk android:minSdkVersion="28" android:targetSdkVersion="35"/>
<application android:debuggable="true"><activity android:name="dev.vida.preview.IdentityActivity" android:exported="false"/></application>
<instrumentation android:name="dev.vida.preview.ProfileRegression" android:targetPackage="dev.vida.regression"/>
</manifest>
"@|Set-Content AndroidManifest.xml
$java=Get-ChildItem "$root/blood/apps/mobile/android" -Filter *.java |Where-Object { $_.Name -notlike "*Test.java" } |ForEach-Object FullName
javac -encoding UTF-8 --release 8 -classpath "$android;$src/bc.jar;$src/qr.jar" -d classes $java "$PSScriptRoot/ProfileRegression.java"
jar cf regression.jar -C classes .
java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 28 --lib $android regression.jar "$src/qr.jar"
& "$bt/aapt.exe" package -f -M AndroidManifest.xml -I $android -F test.apk
jar u0f test.apk classes.dex
java -jar "$bt/lib/apksigner.jar" sign --ks "$src/debug.keystore" --ks-pass pass:android --out signed.apk test.apk
& "$sdk/platform-tools/adb.exe" -s $Serial install -r signed.apk
$result=& "$sdk/platform-tools/adb.exe" -s $Serial shell am instrument -w dev.vida.regression/dev.vida.preview.ProfileRegression
$result
if(!($result -match 'result=PASS 17')){throw 'Profile regression failed'}
} finally {Pop-Location}
