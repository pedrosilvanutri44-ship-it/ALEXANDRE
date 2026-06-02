#!/bin/bash
# Script de automação para compilar o APK Android nativo localmente

echo "================================================================="
echo "📥 INICIANDO PREPARAÇÃO DA COMPILAÇÃO NATIVA ANDROID (CAPACITOR) 📥"
echo "================================================================="

# Verifica se o Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Erro: Node.js não instalado! Instale-o em https://nodejs.org/"
    exit 1
fi

echo "📦 1. Instalando dependências e ferramentas adicionais..."
npm install --legacy-peer-deps

echo "⚙️ 2. Compilando o site React/Vite..."
npm run build

# Valida se a pasta 'dist' foi criada
if [ ! -d "dist" ]; then
    echo "❌ Erro: A compilação da pasta 'dist' falhou!"
    exit 1
fi

# Garante configuração padrão do Capacitor se não houver
if [ ! -f "capacitor.config.json" ] && [ ! -f "capacitor.config.ts" ]; then
    echo "📝 Criando arquivo capacitor.config.json padrão..."
    echo '{"appId":"com.rotas.vendedores","appName":"Rotas Mobile","webDir":"dist","bundledWebRuntime":false}' > capacitor.config.json
fi

echo "🤖 3. Adicionando/Sincronizando plataforma Android nativa..."
if [ ! -d "android" ]; then
    echo "➕ Adicionando suporte nativo Android..."
    npx cap add android
else
    echo "🔄 Sincronizando plataforma Android..."
fi
npx cap sync android

echo "================================================================="
echo "✅ Estrutura Android nativa sincronizada com sucesso!"
echo "================================================================="
echo ""
echo "PRÓXIMOS PASSOS PARA COMPILAR O APK INSTALÁVEL:"
echo "-----------------------------------------------------------------"
echo "Conecte seu celular Android pelo cabo USB ou use um emulador e execute:"
echo ""
echo "🍀 Opção A: Abrir no Android Studio (Recomendado para compilar/gerar APK assinado):"
echo "   👉 npx cap open android"
echo "   (Depois no Android Studio, vá em: Build > Build Bundle(s) / APK(s) > Build APK(s))"
echo ""
echo "⚡ Opção B: Compilar e rodar direto no celular USB pelo terminal:"
echo "   👉 npx cap run android"
echo "-----------------------------------------------------------------"
read -p "Deseja abrir o Android Studio agora? (s/n): " choice
if [[ "$choice" == "s" || "$choice" == "S" ]]; then
    npx cap open android
fi
