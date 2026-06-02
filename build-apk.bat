@echo off
:: Script de automação para compilar o APK Android nativo localmente no Windows
chcp 65001 > nul

echo =================================================================
echo 📥 INICIANDO PREPARAÇÃO DA COMPILAÇÃO NATIVA ANDROID (CAPACITOR) 📥
echo =================================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Erro: Node.js nao instalado! Instale-o em https://nodejs.org/
    pause
    exit /b 1
)

echo 📦 1. Instalando dependências e ferramentas adicionais...
call npm install --legacy-peer-deps

echo ⚙️ 2. Compilando o site React/Vite...
call npm run build

if not exist dist (
    echo ❌ Erro: A compilacao da pasta 'dist' falhou!
    pause
    exit /b 1
)

if not exist capacitor.config.json (
    if not exist capacitor.config.ts (
        echo 📝 Criando arquivo capacitor.config.json padrao...
        echo {"appId":"com.rotas.vendedores","appName":"Rotas Mobile","webDir":"dist","bundledWebRuntime":false} > capacitor.config.json
    )
)

echo 🤖 3. Adicionando/Sincronizando plataforma Android nativa...
if not exist android (
    echo ➕ Adicionando suporte nativo Android...
    call npx cap add android
) else (
    echo 🔄 Sincronizando plataforma Android...
)
call npx cap sync android

echo =================================================================
echo ✅ Estrutura Android nativa sincronizada com sucesso!
echo =================================================================
echo.
echo PRÓXIMOS PASSOS PARA COMPILAR O APK INSTALÁVEL:
echo -----------------------------------------------------------------
echo Conecte seu celular Android pelo cabo USB ou use um emulador e execute:
echo.
echo 🍀 Opcao A: Abrir no Android Studio (Recomendado para compilar/gerar APK assinado):
echo    👉 npx cap open android
echo    (Depois no Android Studio, va em: Build ^> Build Bundle(s) / APK(s) ^> Build APK(s)^)
echo.
echo ⚡ Opcao B: Compilar e rodar direto no celular USB pelo terminal:
echo    👉 npx cap run android
echo -----------------------------------------------------------------
set /p choice=Deseja abrir o Android Studio agora? (s/n): 
if /i "%choice%"=="s" (
    call npx cap open android
)
pause
