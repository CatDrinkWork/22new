$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$tools = Join-Path (Split-Path -Parent $project) 'tools'
$jdk = Get-ChildItem $tools -Directory -Filter 'jdk-*' | Select-Object -First 1
$maven = Get-ChildItem $tools -Directory -Filter 'apache-maven-*' | Select-Object -First 1
if (-not $jdk -or -not $maven) { throw 'Portable JDK/Maven not found in the workspace tools folder.' }
$env:JAVA_HOME = $jdk.FullName
$env:MAVEN_HOME = $maven.FullName
$env:Path = "$($jdk.FullName)\bin;$($maven.FullName)\bin;$env:Path"
$env:MAVEN_OPTS = "-Dmaven.repo.local=$(Join-Path (Split-Path -Parent $project) '.m2')"
Write-Host 'Java API: build and run with Maven'
Push-Location (Join-Path $project 'backend-java')
& mvn spring-boot:run
Pop-Location
