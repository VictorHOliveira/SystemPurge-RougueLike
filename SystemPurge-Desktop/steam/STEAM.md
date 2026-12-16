# System Knights: The Dungeon Protocol na Steam — guia de publicação

Tudo o que dá para deixar pronto no código já está pronto. Este guia cobre o que só você pode fazer
(conta, pagamentos, página da loja) e onde cada peça do projeto se encaixa no Steamworks.

> Pasta: `SystemPurge-Desktop/steam/`
> - `achievements/` — lista de conquistas (`achievements.csv`/`.json`) e ícones 256×256 (normal + bloqueado)
> - `rich-presence/` — arquivos de localização do Rich Presence (inglês e português)
> - `store-art/` — **rascunhos** das artes da loja nos tamanhos exigidos (gerados por `scripts/make_store_art.py`)
> - `steampipe/` + `scripts/` — configuração e scripts de upload (SteamPipe / steamcmd)

---

## 1. Conta e app (só você)

1. Crie a conta de desenvolvedor em <https://partner.steamgames.com> (Steamworks), preencha os dados fiscais/bancários e pague a taxa do **Steam Direct (US$ 100 por jogo)**.
2. Em **App Admin**, anote o **App ID** do jogo.
3. Coloque o App ID em `SystemPurge-Desktop/steam.config.json` (`"appId": 1234560`).
   - Com `0` o jogo roda normalmente sem Steam (útil para itch.io etc.).
   - Para testar com Steam antes de configurar o arquivo: `set SteamAppId=480` (Spacewar, app de testes da Valve) e `npm run dev` com o cliente Steam aberto.
4. Em produção o app chama `restartAppIfNecessary`: se for aberto fora da Steam, ele reabre pela Steam.

## 2. Conquistas (Stats & Achievements)

Cadastre em **Steamworks > Edit Steamworks Settings > Stats & Achievements > Achievements**. O **API Name precisa ser idêntico** ao da tabela.
Ícones prontos em `achievements/icons/<API_NAME>.jpg` (desbloqueado) e `<API_NAME>_locked.jpg` (bloqueado). Nomes/descrições em inglês e português estão em `achievements/achievements.csv`.

| API Name | Nome (PT / EN) | Descrição |
|---|---|---|
| `ACH_FIRST_KILL` | Primeira Varredura / First Sweep | Neutralize seu primeiro processo malicioso. |
| `ACH_MINIBOSS` | Sem Privilégios / Privileges Revoked | Derrote um admin.exe. |
| `ACH_FIRST_BOSS` | Rootkit Removido / Rootkit Removed | Derrote o rootkit.exe pela primeira vez. |
| `ACH_FLOOR_10` | Diretório 10 / Directory 10 | Chegue ao andar 10. |
| `ACH_FLOOR_20` | Diretório 20 / Directory 20 | Chegue ao andar 20. |
| `ACH_FLOOR_30` | Diretório 30 / Directory 30 | Chegue ao andar 30. |
| `ACH_FLOOR_50` | Kernel Profundo / Deep Kernel | Chegue ao andar 50. |
| `ACH_UNLOCK_PING` | Ping Sniper Online / Ping Sniper Online | Desbloqueie a classe Ping Sniper. |
| `ACH_UNLOCK_MURALHA` | Muralha Erguida / Wall Raised | Desbloqueie a classe Muralha de Dados. |
| `ACH_UNLOCK_DAEMON` | Daemon Invocado / Daemon Summoned | Desbloqueie a classe Daemon. |
| `ACH_LEVEL_15` | Sistema Atualizado / System Updated | Chegue ao nível 15 em uma partida. |
| `ACH_ELITES_10` | Caçador de Elites / Elite Hunter | Abata 10 inimigos elite. |
| `ACH_KILLS_500` | Antivírus Implacável / Relentless Antivirus | Neutralize 500 processos maliciosos. |
| `ACH_DEFUSE` | Resgate Negado / Ransom Denied | Destrua um ransomware.exe armado antes que ele exploda. |
| `ACH_OVERCLOCK` | Overclock Máximo / Max Overclock | Chegue a 1,6× de velocidade em uma partida. |
| `ACH_ALL_ABILITIES` | Arsenal Completo / Full Arsenal | Compre todas as habilidades universais. |
| `ACH_MAX_META` | Hardware no Limite / Maxed-Out Hardware | Leve todas as melhorias permanentes ao nível máximo. |

Como funciona no jogo: as conquistas ficam salvas localmente também (`achievements.json`) e são reenviadas para a Steam ao abrir o jogo — quem jogou antes de ligar a Steam não perde nada. Sem Steam, o jogo mostra um toast "CONQUISTA: …".

Depois de cadastrar tudo, clique em **Publish** (as mudanças do Steamworks só valem após publicar).

## 3. Steam Cloud (saves)

Os saves são arquivos JSON separados (um por tipo: meta, run, checkpoint, controles, áudio, movimento, idioma, conquistas), gravados de forma atômica em:

| Sistema | Pasta |
|---|---|
| Windows | `%APPDATA%\System Knights\saves\` |
| Linux / Steam Deck | `~/.config/System Knights/saves/` |
| Demo | mesma coisa, com `System Knights Demo` no lugar |

Em **Steam Cloud** use o **Auto-Cloud** (não precisa de código):

- Byte quota: `10485760` (10 MB) · Number of files: `50`
- Root path 1: **Root** `WinAppDataRoaming` · **Subdirectory** `System Knights/saves` · **Pattern** `*.json` · **OS** Windows
- Root path 2: **Root** `LinuxHome` · **Subdirectory** `.config/System Knights/saves` · **Pattern** `*.json` · **OS** Linux
  (ou, se lançar só para Windows e o Deck rodar via Proton, use o *Root Override* do Windows para Linux)

No jogo: **Config > Abrir pasta de saves** abre essa pasta.

## 4. Rich Presence

Em **Steamworks > Community > Rich Presence Localization**, envie `rich-presence/english.vdf` e `rich-presence/brazilian.vdf`.
O jogo envia `steam_display` = `#InMenu` ou `#InRun` (com `%floor%` e `%playerclass%`), aparecendo na lista de amigos como "Andar 7 · Ping Sniper".

## 5. Depots, builds e opções de lançamento

1. **SteamPipe > Depots**: crie um depot Windows e um Linux (se for lançar Linux nativo). Anote os IDs em `steam/steampipe/steampipe.json`.
2. **Installation > General**, Launch Options:
   - Windows: Executable `System Knights.exe`, OS Windows
   - Linux: Executable `system-knights`, Arguments `--no-sandbox`, OS Linux (o sandbox do Chromium conflita com o container do Steam Linux Runtime; o jogo só carrega arquivos locais)
3. Gere os builds:
   - Windows (rodar **no Windows**, para o `.exe` ficar com ícone e versão): `npm run dist:win`
   - Linux: `npm run dist:linux`
4. Envie: `.\steam\scripts\upload.ps1 -User seu_login` (Windows) ou `./steam/scripts/upload.sh seu_login` (Linux/macOS).
   O script gera os VDFs (`node steam/scripts/make-vdf.mjs`) apontando para `release/win-unpacked` e `release/linux-unpacked`.
   Precisa do [steamcmd](https://developer.valvesoftware.com/wiki/SteamCMD) e do Steam Guard.
5. Em **SteamPipe > Builds**, coloque o build no branch `default` (ou use `"setLiveBranch": "beta"` no JSON para subir direto num branch de testes).

## 6. Steam Deck

Já feito no jogo:
- Controle em tudo (menus, gameplay, inventário, pause), glifos Xbox/PlayStation/Steam detectados automaticamente e tela **Config > Controles** com o mapa do controle quando o último input foi o controle.
- Fontes com no mínimo 9 px na resolução base (≈11 px no Deck a 1280×800) — há um teste automatizado que impede regressão.
- Pausa automática ao perder o foco (botão Steam/overlay).
- Saves em arquivo + Cloud.

Para pedir a verificação: **Steamworks > Steam Deck Compatibility**. Recomendo enviar o build Windows e deixar o Deck rodar via Proton (é o caminho mais testado para jogos Electron); o build Linux nativo é opcional.

## 7. Demo (opcional, recomendado para o Next Fest)

- A demo é um **app separado** (App Admin > *Create Demo*). Coloque o App ID dela em `steam.demo.config.json` e em `steampipe.json` (`demo`).
- Conteúdo: andares 1 a 10, só a classe Limpador, loja de melhorias funcionando, tela "FIM DA DEMO" com convite para a lista de desejos.
- Builds: `npm run dist:demo:win` / `npm run dist:demo:linux` (saem em `release-demo/`). Upload: `upload.ps1 -User seu_login -Edition demo`.

## 8. Página da loja (só você)

Rascunhos prontos em `store-art/` (tamanhos exatos; vale refinar com um artista):

| Arquivo | Uso no Steamworks |
|---|---|
| `header_capsule_920x430.png` | Header Capsule |
| `small_capsule_462x174.png` | Small Capsule |
| `main_capsule_1232x706.png` | Main Capsule |
| `vertical_capsule_748x896.png` | Vertical Capsule |
| `page_background_1438x810.png` | Page Background |
| `library_capsule_600x900.png` | Library Capsule |
| `library_header_920x430.png` | Library Header |
| `library_hero_3840x1240.png` | Library Hero (sem texto/logo) |
| `library_logo_1280x720.png` | Library Logo (PNG transparente) |
| `community_icon_184x184.png` | Community Icon |
| `client_icon.ico` | Client Icon / atalho |

Ainda faltam (precisam de você):
- **Screenshots**: no mínimo 5, 1920×1080 (no jogo: tela cheia com F11 e Print Screen).
- **Trailer**: 30–90 s mostrando gameplay nos primeiros 5 segundos.
- **Descrição** curta (até 300 caracteres) e longa, em inglês e português; tags (Roguelike, Turn-Based, Pixel Graphics, Cyberpunk, Dungeon Crawler…).
- **Classificação etária**: questionário IARC no Steamworks (gratuito).
- **Divulgação de IA** (Content Survey): se arte, música ou código foram gerados com ajuda de IA, declare na seção *AI Generated Content*.
- **Preço** e data; a página precisa ficar "Coming Soon" por pelo menos 2 semanas antes do lançamento.
- Revisões da Valve: página da loja e build passam por revisão (alguns dias cada).

## 9. Checklist final antes de lançar

- [ ] App ID em `steam.config.json` e build gerado depois disso
- [ ] Conquistas cadastradas e publicadas (17)
- [ ] Auto-Cloud configurado (e testado em 2 PCs)
- [ ] Rich Presence enviado
- [ ] Launch options e depots configurados; build no branch `default`
- [ ] Testado pela Steam: overlay (Shift+Tab), conquista desbloqueando, Cloud sincronizando
- [ ] Steam Deck: pedido de verificação enviado
- [ ] Página da loja, trailer e screenshots aprovados
- [ ] `THIRD_PARTY_NOTICES.txt` presente ao lado do executável (já é copiado automaticamente)
