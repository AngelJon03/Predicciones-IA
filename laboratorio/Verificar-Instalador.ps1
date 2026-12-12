param(
    [Parameter(Mandatory)][string]$Carpeta
)
$ErrorActionPreference = 'Stop'
$nombre = 'CanchaLab-Setup-x64.exe'
$lista = Get-Content -LiteralPath (Join-Path $Carpeta 'SHA256SUMS.txt')
$entradas = @($lista | Where-Object { $_ -match '^[a-fA-F0-9]{64}\s+\*?CanchaLab-Setup-x64\.exe$' })
if ($entradas.Count -ne 1) { throw 'Falta un checksum unico para el instalador.' }
$actual = Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $Carpeta $nombre)
if ($actual.Hash -ne $entradas[0].Substring(0,64)) {
    throw 'El archivo no coincide. No lo ejecutes.'
}
Write-Output "SHA-256 correcto para $nombre"
