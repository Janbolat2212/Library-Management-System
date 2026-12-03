$ErrorActionPreference='Stop'
$folder=Join-Path $PSScriptRoot '.deps'
New-Item -ItemType Directory -Path $folder -Force | Out-Null
$packages=@(
  @{File='gson-2.13.2.jar';Path='com/google/code/gson/gson/2.13.2/gson-2.13.2.jar';Hash='DD0CE1B55A3ED2080CB70F9C655850CDA86C206862310009DCB5E5C95265A5E0'},
  @{File='sqlite-jdbc-3.51.1.0.jar';Path='org/xerial/sqlite-jdbc/3.51.1.0/sqlite-jdbc-3.51.1.0.jar';Hash='29EDA0D1E5AB235B0F1BAAD05C531106C59C4A72C92A51A4B9C1A4E4C84ABFFE'}
)
foreach($package in $packages){
  $file=Join-Path $folder $package.File
  if(-not(Test-Path -LiteralPath $file)){Invoke-WebRequest -Uri ('https://repo.maven.apache.org/maven2/'+$package.Path) -OutFile $file -UseBasicParsing}
  if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $package.Hash){throw ('Dependency checksum mismatch: '+$package.File)}
}
