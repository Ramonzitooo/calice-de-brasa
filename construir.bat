@echo off
setlocal
title Dark Brazilian Folklore Edition - Build
cd /d "%~dp0"

rem O "npm install" falha dentro do Google Drive (milhares de arquivos pequenos),
rem entao o projeto e espelhado para uma pasta local, compilado la,
rem e apenas o dist final volta para ca. O jogar.bat serve somente o dist.

set "BUILD_DIR=%LOCALAPPDATA%\GobletVanguardBuild"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale em https://nodejs.org e tente novamente.
  pause
  exit /b 1
)

echo [1/4] Copiando fontes para %BUILD_DIR% ...
rem node_modules por nome (protege a pasta local contra o /MIR); SPRITES por caminho
rem completo, para nao excluir tambem public\art\sprites.
robocopy "%~dp0." "%BUILD_DIR%" /MIR /XD node_modules "%~dp0SPRITES" >nul
if errorlevel 8 (
  echo Falha ao copiar os fontes.
  pause
  exit /b 1
)

pushd "%BUILD_DIR%"

if not exist "node_modules\vite\package.json" (
  echo [2/4] Instalando dependencias ...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    popd
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
) else (
  echo [2/4] Dependencias ja instaladas.
)

echo [3/4] Compilando (tsc + vite) ...
call npm run build
if errorlevel 1 (
  popd
  echo Falha no build. Leia os erros acima.
  pause
  exit /b 1
)
popd

echo [4/4] Publicando dist ...
robocopy "%BUILD_DIR%\dist" "%~dp0dist" /MIR >nul
if errorlevel 8 (
  echo Falha ao publicar o dist.
  pause
  exit /b 1
)

echo.
echo Build concluido. Feche esta janela e rode jogar.bat para jogar a nova versao.
pause
