$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { throw 'Install Java 21 JDK and configure JAVA_HOME/PATH before building.' }
$javaVersion = (& java -version 2>&1 | Out-String)
if ($javaVersion -notmatch 'version "21\.') { throw 'Java 21 JDK is required (not Java 17). Set JAVA_HOME and PATH to JDK 21.' }
if (-not (Get-Command javac -ErrorAction SilentlyContinue)) { throw 'The Java 21 JDK compiler (javac) is not available.' }
$g = Get-Command gradle -ErrorAction SilentlyContinue
if ($g) { $gradle = $g.Source } else {
    $version = '8.10.2'
    $dir = Join-Path $PSScriptRoot '.tools'
    $archive = Join-Path $dir "gradle-$version-bin.zip"
    $gradle = Join-Path $dir "gradle-$version\bin\gradle.bat"
    if (-not (Test-Path $gradle)) {
        New-Item -ItemType Directory -Force $dir | Out-Null
        $url = "https://services.gradle.org/distributions/gradle-$version-bin.zip"
        Write-Host 'Downloading official Gradle distribution...'
        Invoke-WebRequest -Uri $url -OutFile $archive
        $expected = (Invoke-WebRequest -Uri "$url.sha256").Content.Trim().ToLower()
        $actual = (Get-FileHash $archive -Algorithm SHA256).Hash.ToLower()
        if ($expected -notmatch '^[a-f0-9]{64}$' -or $expected -ne $actual) { throw 'Gradle checksum verification failed.' }
        Expand-Archive $archive -DestinationPath $dir -Force
    }
}
& $gradle --no-daemon clean build
if ($LASTEXITCODE -ne 0) { throw "Gradle build failed with exit code $LASTEXITCODE. See the output above." }
Write-Host 'Build successful. Mod JAR (not sources JAR):'
Get-ChildItem "$PSScriptRoot\build\libs\*.jar" | Where-Object Name -NotLike '*-sources.jar' | Select-Object FullName
