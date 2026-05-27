# 🚀 Flappy Bird - Ultra Premium Mobile Edition

Uma versão moderna, otimizada e cheia de estilo do clássico jogo **Flappy Bird**. Este projeto foi desenvolvido utilizando **HTML5 Canvas** e **JavaScript puro (Vanilla JS)**, focado em alta performance, jogabilidade responsiva (PC e Telemóvel) e elementos visuais avançados (*Game Juice*).

---

## ✨ Funcionalidades Premium

* **📱 Responsividade Total & Mobile-First:** O jogo adapta-se automaticamente ao tamanho de qualquer ecrã de smartphone ou monitor de PC, recalculando os controlos de toque com precisão.
* **🛒 Loja de Skins Integrada:** Colete moedas durante o voo para desbloquear 4 visuais exclusivos para o seu pássaro (*Padrão, Azul Sônico, Esmeralda e Sombrio*) usando filtros de renderização nativos.
* **📈 Dificuldade Progressiva:** O jogo desafia o jogador aumentando a velocidade dos canos e estreitando os vãos dinamicamente a cada 5 pontos.
* **🌅 Ciclo de Tempo Dinâmico:** O plano de fundo altera gradualmente de cor (Manhã ➔ Entardecer ➔ Noite) conforme a pontuação avança.
* **💥 Efeitos Visuais Avançados (Game Juice):** Sistema de partículas de rastro, tremor de ecrã (*screen shake*) em impactos e *flash* de ecrã ao bater recordes.
* **💾 Progresso Salvo:** O seu recorde de pontuação (*High Score*) e as moedas coletadas ficam guardados permanentemente no navegador através do `LocalStorage`.
* **📺 Filtro Retrô CRT:** Uma camada estilizada em CSS que simula as famosas linhas de varrimento (*scanlines*) dos monitores antigos de Arcade.

---

## 📁 Estrutura de Pastas do Projeto

Para que o jogo funcione corretamente com todos os sons e imagens originais, certifique-se de manter a seguinte estrutura de ficheiros:

```text
SuaPastaDoJogo/
│
├── 📁 img/
│   ├── 📄 bird.png         # Spritesheet com as 8 animações do pássaro
│   ├── 📄 pipeup_1.png     # Textura do cano superior
│   └── 📄 pipedown_1.png   # Textura do cano inferior
│
├── 📁 wav/
│   ├── 📄 start.wav        # Som de início de partida
│   ├── 📄 flap.wav         # Som de bater de asas
│   ├── 📄 score.wav        # Som ao pontuar
│   ├── 📄 hit.wav          # Som de colisão com obstáculo
│   └── 📄 die.wav          # Som de fim de jogo
│
├── 📄 index.html           # Interface do utilizador e estilo do gabinete
└── 📄 game.js              # Lógica, física e renderização do jogo
