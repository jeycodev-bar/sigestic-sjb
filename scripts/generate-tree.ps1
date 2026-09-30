$root = Get-Location

$excluded = @(
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
    '.vite',
    '.turbo'
)

function Show-Tree {
    param(
        [string]$Path,
        [string]$Prefix = ''
    )

    $items = Get-ChildItem -LiteralPath $Path -Force |
        Where-Object {
            $excluded -notcontains $_.Name
        } |
        Sort-Object @{Expression={$_.PSIsContainer}; Descending=$true}, Name

    for ($i = 0; $i -lt $items.Count; $i++) {

        $item = $items[$i]

        if ($i -eq $items.Count - 1) {
            $connector = '└── '
            $newPrefix = $Prefix + '    '
        }
        else {
            $connector = '├── '
            $newPrefix = $Prefix + '│   '
        }

        Write-Output "$Prefix$connector$($item.Name)"

        if ($item.PSIsContainer) {
            Show-Tree -Path $item.FullName -Prefix $newPrefix
        }
    }
}

Write-Output (Split-Path $root -Leaf)
Show-Tree -Path $root

# EJECUTAR CON PowerShell EN LA RAIZ CON: .\scripts\generate-tree.ps1