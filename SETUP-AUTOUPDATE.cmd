@echo off
setlocal
cd /d "%~dp0"
set "REPO=mamonidas75813-beep/Cryon-Client"
set "KEYDIR=%USERPROFILE%\.cryon-signing"
set "KEY=%KEYDIR%\launcher.key"
if exist "%ProgramFiles%\GitHub CLI\gh.exe" set "PATH=%ProgramFiles%\GitHub CLI;%PATH%"
where node >nul 2>&1 || (
 echo Node.js is missing.
 pause
 exit /b 1
)
where gh >nul 2>&1 || (
 echo GitHub CLI was not found. Install it using the following command.
 echo winget install --id GitHub.cli -e --source winget
 echo Then open a new CMD window and run this script again.
 pause
 exit /b 1
)
if not exist "scripts\check-updater-key.mjs" (
 echo Extract this file into the Cryon-Client folder containing package.json.
 pause
 exit /b 1
)
gh auth status --hostname github.com >nul 2>&1
if errorlevel 1 (
 gh auth login --hostname github.com --web || (
  echo GitHub login failed.
  pause
  exit /b 1
 )
)
gh repo view "%REPO%" --json name >nul || (
 echo Cannot access the repository.
 pause
 exit /b 1
)
if not exist "%KEY%" (
 if exist "%KEY%.pub" (
  echo Private key missing. Restore your original backup first.
  pause
  exit /b 1
 )
 gh variable list --repo "%REPO%" --json name --jq ".[].name" > "%TEMP%\cryon-public-vars.txt" || (
  echo Cannot read GitHub repository variables.
  pause
  exit /b 1
 )
 findstr /x "CRYON_UPDATER_PUBLIC_KEY" "%TEMP%\cryon-public-vars.txt" >nul
 if not errorlevel 1 (
  echo Signing is already configured. Restore your original signing keys first.
  pause
  exit /b 1
 )
 if not exist "%KEYDIR%" mkdir "%KEYDIR%"
 call npx --yes @tauri-apps/cli@2.13.1 signer generate --ci -w "%KEY%" >nul || (
  echo Key generation failed.
  pause
  exit /b 1
 )
)
node scripts/check-updater-key.mjs "%KEY%.pub" "%REPO%" || (
 echo Signing setup incomplete. Check the error above.
 pause
 exit /b 1
)
gh secret set TAURI_SIGNING_PRIVATE_KEY --repo "%REPO%" < "%KEY%" || (
 echo Signing setup incomplete. Check the error above.
 pause
 exit /b 1
)
gh variable set CRYON_UPDATER_PUBLIC_KEY --repo "%REPO%" < "%KEY%.pub" || (
 echo Signing setup incomplete. Check the error above.
 pause
 exit /b 1
)
echo Done. Keep your signing key backup private.
echo In GitHub Actions run CRYON CLIENT - Publish auto-update.
pause
exit /b 0
