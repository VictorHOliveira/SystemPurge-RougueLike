# System Knights: The Dungeon Protocol — versão de desktop

Empacota o jogo (a pasta raiz do projeto) como aplicativo de desktop com [Electron](https://www.electronjs.org/),
para distribuição na Steam, itch.io etc. O código do jogo é o mesmo da versão web: este projeto só
"embrulha" o build.

## Como usar

Pré-requisito: rodar `npm install` uma vez **na raiz do projeto** e uma vez **nesta pasta**.

```powershell
cd SystemPurge-Desktop
npm install          # só na primeira vez
npm start            # gera o build do jogo e abre o app em janela
npm run dist:win     # gera os pacotes de Windows em release/
npm run dist:linux   # gera os pacotes de Linux em release/ (AppImage e .tar.gz)

npm run start:demo       # abre a DEMO (andares 1–10, só o Limpador)
npm run dist:demo:win    # pacotes da demo em release-demo/
npm run dist:demo:linux
```

**Publicação na Steam:** veja [`steam/STEAM.md`](steam/STEAM.md) — conquistas, Steam Cloud, Rich Presence,
depots, scripts de upload (SteamPipe) e rascunhos das artes da loja.

`npm run build:game` roda `npm run build:desktop` na raiz, que gera o jogo em `app/` com:
- caminhos relativos (o build web usa `/SystemPurge-RougueLike/` do GitHub Pages);
- sem Google Analytics.

## O que muda em relação à versão web

- **Tela cheia:** F11 ou Alt+Enter, ou em Configurações → Tela cheia. O app lembra se estava em tela cheia e o tamanho da janela.
- **Menu principal** ganha o botão **SAIR**.
- **Saves em arquivo** (`%APPDATA%\System Knights\saves\*.json` no Windows, `~/.config/System Knights/saves/` no Linux), gravados de forma atômica — prontos para o Steam Cloud. Saves do nome antigo (`%APPDATA%\System Purge`) são copiados automaticamente na primeira execução. Configurações → *Abrir pasta de saves*. Na primeira execução, saves antigos do localStorage são migrados.
- **Steam** (via [steamworks.js](https://github.com/ceifa/steamworks.js)): conquistas, overlay (Shift+Tab) e Rich Presence. O App ID fica em `steam.config.json` (`0` = sem Steam; o jogo funciona normalmente).
- **Controle / Steam Deck:** suporte a controle em todas as telas, com glifos Xbox/PlayStation/Steam.
- **Pausa automática** quando a janela perde o foco.
- **Trapaças de debug desativadas.**
- **Licenças:** `THIRD_PARTY_NOTICES.txt` vai ao lado do executável.
- Só uma instância do jogo abre por vez.

O jogo detecta que está no desktop pela API `window.systemPurgeDesktop` (ver `preload.cjs` e `src/desktop.ts`).

## Pacotes gerados (`release/`)

| Arquivo | Para quê |
|---|---|
| `SystemKnights-<versão>-win-x64.zip` | Windows, sem instalador. O conteúdo (`System Knights.exe` e arquivos ao lado) é o que se envia para a Steam. |
| `SystemKnights-Setup-<versão>.exe` | Instalador do Windows (itch.io, distribuição direta). **Só é gerado rodando `npm run dist:win` no Windows.** |
| `SystemKnights-<versão>-linux-x64.tar.gz` / `.AppImage` | Linux nativo (o build de Windows também roda no Steam Deck via Proton). |

> Gerado fora do Windows, o `.exe` fica com o ícone padrão do Electron (a janela do jogo usa o ícone certo).
> Rodando `npm run dist:win` no Windows, o ícone e a versão são gravados no `.exe` e o instalador é criado.

## Arquivos

- `main.cjs` — processo principal: janela, tela cheia, protocolo `app://` que serve `app/`.
- `preload.cjs` — API exposta ao jogo (saves, Steam, sair, tela cheia, pasta de saves).
- `steam.cjs` — integração com a Steam (inicialização, conquistas, Rich Presence, overlay).
- `steam.config.json` / `steam.demo.config.json` — App IDs do jogo e da demo.
- `electron-builder.config.cjs` / `electron-builder.demo.config.cjs` — configuração dos pacotes (jogo / demo).
- `steam/` — kit de publicação na Steam (guia, conquistas, Rich Presence, SteamPipe, artes).
- `build/icon.png` — ícone do app (512×512).
