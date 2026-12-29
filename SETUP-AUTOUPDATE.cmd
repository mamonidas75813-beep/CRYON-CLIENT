@echo off
setlocal
cd /d "%~dp0"
set "REPO=mamonidas75813-beep/Cryon-Client"
set "KEYDIR=%USERPROFILE%\.cryon-signing"
set "KEY=%KEYDIR%\launcher.key"
where node >nul 2>&1 || goto :error
where gh >nul 2>&1 || goto :missing
gh auth status --hostname github.com >nul 2>&1
if errorlevel 1 gh auth login --hostname github.com --web
gh repo view "%REPO%" --json name >nul || goto :error
if exist "%KEY%" goto :upload
if exist "%KEY%.pub" goto :missingkey
gh variable list --repo "%REPO%" --json name --jq ".[].name" > "%TEMP%\cryon-public-vars.txt" || goto :error
findstr /x "CRYON_UPDATER_PUBLIC_KEY" "%TEMP%\cryon-public-vars.txt" >nul && goto :missingkey
if not exist "%KEYDIR%" mkdir "%KEYDIR%" || goto :error
call npx --yes @tauri-apps/cli@2.13.1 signer generate --ci -w "%KEY%" >nul || goto :error
:upload
if not exist "%KEY%.pub" goto :missingkey
node scripts/check-updater-key.mjs "%KEY%.pub" "%REPO%" || goto :error
gh secret set TAURI_SIGNING_PRIVATE_KEY --repo "%REPO%" < "%KEY%" || goto :error
gh variable set CRYON_UPDATER_PUBLIC_KEY --repo "%REPO%" < "%KEY%.pub" || goto :error
echo Done. Keep a secure offline backup of %KEYDIR%. Never share launcher.key.
echo In GitHub Actions run CRYON CLIENT - Publish auto-update.
pause
exit /b 0
:missing
echo Install GitHub CLI from https://cli.github.com/ and reopen this file.
pause
exit /b 1
:missingkey
echo Existing signing identity detected. Restore your original launcher.key and launcher.key.pub backup.
pause
exit /b 1
:error
echo Setup incomplete. Check Node.js, GitHub CLI login and repository permissions.
pause
exit /b 1
