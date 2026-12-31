# Meu Treino

App de treino (PWA) — funciona no navegador, offline, e pode ser instalado na tela inicial.

## Publicar no GitHub Pages
Settings → Pages → Source: "Deploy from a branch" → escolha o branch e a pasta `/ (root)`.

## Instalar no celular
- **iPhone (Safari):** Compartilhar → "Adicionar à Tela de Início".
- **Android (Chrome):** menu ⋮ → "Instalar app".
- **PC (Chrome/Edge):** ícone de instalar na barra de endereço.

Os dados ficam salvos no próprio aparelho. Nada do usuário é gravado neste repositório.

## Execução (pasta `execucao/`)
App separado que avalia a execução dos exercícios por vídeo, no próprio aparelho. Endereço: o do Meu Treino + `execucao/`.
- `motor.js`: ângulos, repetições, tempos e nota. `exercicios.js`: ficha, faixas e fontes de cada exercício.
- `planilha.js`: gera o .xlsx. `vendor/`: leitor de movimento MediaPipe 0.10.21 (Apache 2.0).
- Não atualizar o MediaPipe sem conferir: versões novas (vista na 1.5.0) enviam métricas de uso ao Google.
- `node execucao/teste.mjs` confere o motor com movimentos simulados de resposta conhecida.
