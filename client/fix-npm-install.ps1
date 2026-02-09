# Fix npm offline mode and install @tailwindcss/postcss
# Run this script in PowerShell

# Unset npm offline mode
$env:npm_config_offline = $null

# Install the required package
npm install --save-dev @tailwindcss/postcss

Write-Host "Package installed! You can now run 'npm run dev'" -ForegroundColor Green
