# System Knights: The Dungeon Protocol

> Antes chamado **System Purge** (renomeado em dezembro de 2026 para evitar confusão com outros jogos de nome parecido).

**Versão 0.5.0**

Roguelike de terminal onde você elimina ameaças do sistema operacional e purga o kernel de rootkits.

---

## Tecnologias

Phaser 3 · rot-js · TypeScript · Vite

---

## Como executar

```bash
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # build de produção (saída em dist/)
npm run preview   # preview do build
npm test          # testes (Vitest)
npm run atlas     # regenera o atlas de sprites
```

---

## Classes (4)

| Classe | Habilidade | Efeito | CD |
|--------|-----------|--------|----|
| **Limpador de Registro** | Varredura | Ataca todos inimigos adjacentes, inclusive na diagonal (usa ATQ) | 5 |
| **Ping Sniper** (200 bits) | Rajada de Pacotes | 3 projéteis em leque com 1.5× dano | 6 |
| **Muralha de Dados** (350 bits) | Criptografia Total | Reduz dano recebido em 50% por 3 turnos | 8 |
| **Daemon** (500 bits) | Overflow de Pilha | 8 dano em área + sangra 2 por 6 turnos | 5 |
| | Vazamento de Memória | 10 dano ao inimigo mais próximo | 4 |

---

## Habilidades Compartilhadas (6) — 800 bits cada

| Habilidade | Tipo | Efeito | CD |
|-----------|------|--------|----|
| Injeção de Vírus | Dot | 6 dano + sangra 3 por 4 turnos | 25 |
| Pulso de Emergência | Knockback | Empurra todos inimigos adjacentes | 30 |
| Sobrecarga de Kernel | Self Buff | +5 ATQ por 4 turnos | 35 |
| Barreira de Protocolo | Shield | Absorve completamente o próximo ataque | 35 |
| Restauração de Sistema | Heal | Cura 50% da vida perdida | 40 |
| Espelhamento | Reflect Buff | 100% chance de refletir dano por 2 turnos | 40 |

> Limite: até 2 ativas por classe (1 para Daemon).

---

## Itens (5)

| Item | Efeito |
|------|--------|
| Patch de Saúde | Cura 25% do HP máximo |
| Pulso de Rede | 6 dano a todos inimigos no FOV |
| Packet Sniffer | Revela o andar inteiro e todas as armadilhas |
| Overclock Inject | ATQ +5 por 5 ataques |
| Defrag Shield | DEF +5 por 5 ataques |

---

## Melhorias Permanentes (6)

| Melhoria | Efeito por nível | Nv máx | Custo base |
|----------|-----------------|--------|-----------|
| Núcleo Expandido | HP Máx +5 | 10 | 50 bits |
| Compilador Ofensivo | ATQ +2 | 10 | 50 bits |
| Barreira Persistente | DEF +1 | 10 | 50 bits |
| Scanner Aprimorado | Visão +1 | 5 | 80 bits |
| Mochila Extra | +1 slot inventário | 4 | 400 bits |
| Boot Acelerado | +15% XP bônus | 5 | 100 bits |

---

## Regras de combate e inimigos

- **Contato em 8 direções**: você e os inimigos atacam também na diagonal.
- **Mover OU atacar**: cada inimigo, a cada ação, ou se move ou ataca. Quem acabou de chegar perto só ataca no turno seguinte.
- **Perseguição inteligente**: inimigos contornam paredes e continuam te caçando por alguns turnos depois de perderem você de vista. A até 2 tiles eles te "ouvem" mesmo sem visão.
- **Inimigos à distância** se aproximam até ter alcance e linha de tiro; não atiram através de paredes.
- **ransomware.exe** avisa antes de explodir: ao encostar em você ele fica vermelho, com uma aura vermelha pulsando rápido; a explosão (área 3×3) vem na ação seguinte.
- **Elites** (15% dos inimigos de sala): aura dourada pulsando, sufixo `[ELITE]`, mais fortes, XP em dobro e +5 bits no Game Over.
- **Velocidade**: acima de 1× gera ações extras (1,2× = 1 a cada 5 ações) em que os inimigos não reagem.
- **Armadilhas** são ocultas, mas podem ser detectadas quando você está ao lado delas (35% por turno, +15% por nível de Blindagem de Trilha). Armadilhas detectadas aparecem em vermelho.
- **XP**: o custo de nível cresce ×1,5 até o nível 6 e ×1,2 depois disso.

### Inimigos

| Inimigo | Tipo | A partir do andar |
|---------|------|-------------------|
| trojan.exe, worm.dll, spyware.sys | Corpo a corpo | 1 |
| malware.bat | À distância | 4 |
| ransomware.exe | Suicida (avisa antes) | 6 |
| overflow.dll | Divide-se em fragmentos | 8 |
| backdoor.bin | À distância (alcance 7) | 15 |
| keylogger.sys | Corpo a corpo, rápido (3 ações a cada 2 turnos) | 18 |
| firmware.rom | Corpo a corpo, blindado e lento (age em turnos alternados) | 22 |
| admin.exe | Mini-chefe | a cada 3 andares |
| rootkit.exe | Chefe | a cada 10 andares |

---

## Controles

| Tecla | Ação |
|-------|------|
| Setas | Mover |
| W/A/S/D | Atirar |
| Q / E / R | Habilidades |
| 1–6 | Itens |
| Espaço | Aguardar turno |
| ESC | Pausar / Menu |

**Controle** (Xbox, PlayStation, Steam Deck): analógico esquerdo/D-pad move, analógico direito atira, A aguarda,
X/Y/B usam habilidades, LB + A/B/X/Y/←/→ usa itens, Start pausa. Funciona em todos os menus; os textos de ajuda
mostram os botões do controle assim que ele é usado. O layout aparece em Configurações → Controles.

---

## Idiomas

Português e inglês. O idioma segue o do sistema na primeira vez e pode ser trocado em Configurações (menu principal).
Os textos usam `tr\`...\`` (`src/i18n`); a chave é o texto em português e a tradução fica em `src/i18n/en.ts`.
Um teste garante que todo texto tenha tradução.

---

## Versão de desktop / Steam

A pasta `SystemPurge-Desktop/` empacota o jogo com Electron (saves em arquivo + Steam Cloud, conquistas, overlay,
Rich Presence, controle/Steam Deck, demo). Veja `SystemPurge-Desktop/README.md` e o guia `SystemPurge-Desktop/steam/STEAM.md`.

| Comando (na raiz) | O que faz |
|---|---|
| `npm run build:desktop` | build do jogo para o app de desktop |
| `npm run build:demo` | build da demo (andares 1–10, só o Limpador) |
| `npm run notices` | regera `public/THIRD_PARTY_NOTICES.txt` (licenças) |

---

## Movimento suave

O jogo continua por tiles e turnos; só o visual é interpolado:

- a câmera segue o personagem com atraso, em vez de saltar um tile no fim de cada passo;
- segurando a seta, o passo é contínuo (a animação dura o mesmo que o intervalo entre passos);
- toques feitos durante a animação ficam guardados e viram o próximo passo;
- inimigos deslizam até o novo tile, com barra de vida, aura e rótulo acompanhando.

Em **Configurações → Movimento** dá para ajustar a suavidade da câmera (0 = sem atraso, 10 = bem suave; padrão 7) e ligar/desligar o "pulo" de 2 px a cada passo.

---

## Sprites e atlas

Os sprites pequenos (tiles, entidades, efeitos e ícones) ficam em `assets/sprites/` e são empacotados num único atlas em `public/atlas/`. As imagens grandes de interface ficam em `public/ui/` (WebP).

Depois de adicionar ou alterar um sprite:

1. Coloque o PNG em `assets/sprites/<pasta>/`.
2. Registre a chave em `assets/atlas-manifest.json` (`"chave": "pasta/arquivo.png"`).
3. Rode `npm run atlas` e faça commit de `public/atlas/atlas.png`, `atlas.json` e `src/generated/atlasVersion.ts` (a versão do atlas, que impede o navegador de usar sprites antigos do cache).

No código use as chaves normalmente com os helpers de `src/assets.ts` (`addImage`, `setTex`, `hasTex`).

---

## Cheat Codes

Cheats serão liberados em breve de forma escondida no menu SOBRE.

---

## Créditos

Victor Oliveira  
Participação especial de Helena Oliveira
