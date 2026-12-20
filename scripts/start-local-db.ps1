$ErrorActionPreference = 'Stop'
$databaseDirectory = Join-Path $env:LOCALAPPDATA 'IBMS/development-postgres'
$pgControl = 'C:/Program Files/PostgreSQL/18/bin/pg_ctl.exe'
if (!(Test-Path -LiteralPath (Join-Path $databaseDirectory 'PG_VERSION'))) {
    throw 'The isolated IBMS development database has not been initialized.'
}
& $pgControl -D $databaseDirectory status *> $null
if ($LASTEXITCODE -eq 0) { Write-Output 'IBMS local database is already running.'; exit 0 }
& $pgControl -D $databaseDirectory -l (Join-Path $env:LOCALAPPDATA 'IBMS/development-postgres.log') -o '-h 127.0.0.1 -p 55432' -w start
if ($LASTEXITCODE -ne 0) { throw 'The local database could not start.' }
