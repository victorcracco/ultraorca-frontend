# Skills instaladas para o redesign

Instaladas em 15/12/2026, no escopo do projeto (`.claude/skills/`), só para o Claude Code. Antes de instalar:

- **Node:** v22.17.0. O CLI `skills` pede ≥ 22.20, mas funcionou.
- **`.claude/`:** tinha só `launch.json` e `settings.local.json`.
- **Skills globais:** nenhuma de design.
- **frontend-design:** estava só no cache do marketplace de plugins, **não** instalado nem ativo. Não houve duplicação.

`.claude/`, `.agents/` e `skills-lock.json` estão em `.git/info/exclude`: **nada disso vai para o repositório**. Para reinstalar em outra máquina, rode os comandos abaixo.

Telemetria desligada em todas as instalações (`DISABLE_TELEMETRY=1 DO_NOT_TRACK=1`).

| Skill | Versão | Comando usado | Onde ficou |
|---|---|---|---|
| **Impeccable** (Paul Bakaus) | 4.13.16 (engine 0.1.51) | `npx impeccable@latest install --providers=claude --scope=project --yes` | `.claude/skills/impeccable/` + 5 agentes em `.claude/agents/impeccable-*.md` + hooks em `.claude/settings.local.json` |
| **frontend-design** (Anthropic) | `anthropics/skills` (main) | `npx skills@latest add anthropics/skills --skill frontend-design -a claude-code --copy -y` | `.claude/skills/frontend-design/` |
| **emil-design-eng** (Emil Kowalski) | `emilkowalski/skills` (main) | `npx skills@latest add emilkowalski/skills --skill emil-design-eng animate find-animation-opportunities improve-animations review-animations apple-design -a claude-code --copy -y` | `.claude/skills/emil-design-eng/` |
| **animate** (Emil) | idem | idem | `.claude/skills/animate/` |
| **find-animation-opportunities** (Emil) | idem | idem | `.claude/skills/find-animation-opportunities/` |
| **improve-animations** (Emil) | idem | idem | `.claude/skills/improve-animations/` |
| **review-animations** (Emil) | idem | idem | `.claude/skills/review-animations/` |
| **apple-design** (Emil, opcional) | idem | idem | `.claude/skills/apple-design/` |
| **design-taste-frontend** (Taste Skill, Leonxlnx) | tasteskill 2.5.1 | `npx skills@latest add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend -a claude-code --copy -y` | `.claude/skills/design-taste-frontend/` |

**Não instaladas, como pedido:** `animate-expo` e `write-swift` (Emil).

**Comandos atualizados em relação ao pedido:**
- **Emil:** o formato `@<nome>` deu lugar a `--skill <nomes...>`, que instala várias skills numa chamada.
- **Taste Skill:** o repositório agora instala pela URL completa + `--skill design-taste-frontend`.
- **Em todas:** usei `--copy` porque o Windows não cria symlink sem o modo de desenvolvedor.

## O que cada instalador mudou em configuração

### Impeccable
Acrescentou um bloco `hooks` ao `.claude/settings.local.json`, que **já existia**. As permissões anteriores ficaram intactas (conferido com `diff`). São três ganchos, todos chamando `.claude/skills/impeccable/scripts/impeccable hook`:

| Evento | Quando dispara | Limite |
|---|---|---|
| `SessionStart` | início da sessão | 5 s |
| `PostToolUse` (`Edit\|Write`) | depois de cada edição | 5 s |
| `Stop` | no fim de cada resposta, com a "verificação completa" | 30 s |

O gancho aplica as 63 regras do detector **só em arquivos de interface**. Isso é desejado no redesign inteiro, por isso ficou ligado.

O motor do Impeccable é um binário baixado de `github.com/pbakaus/impeccable/releases`, com checksum fixado em `scripts/engine-checksums.txt`, e fica em `~/.impeccable/bin/`.

**Para desligar:** apague o bloco `"hooks"` de `.claude/settings.local.json`, ou reinstale com `--no-hooks`.

### Taste Skill
**Não mudou nenhum arquivo de configuração.** Conferi com `diff` o `.claude/settings.local.json` e o `~/.claude/settings.json` antes e depois.

O gancho `Stop` dela fica no *frontmatter* do próprio `SKILL.md`. Por isso, o Claude Code só o ativa **enquanto a skill está em uso** naquela sessão.

Além disso, o `gate.mjs` sai na hora com código 0 quando não existe uma "build" armada (`.taste-skill/build.json`, criada por `scripts/start.mjs deal`). Na prática, ele **não interfere** no resto do redesign.

**Regra adotada:** a Taste Skill e as "regras da casa" dela valem **só para `/` e `/comecar`** (etapa 13). Lá, a verificação no navegador (`consistency.mjs`) roda contra o `dist/index.html` pré-renderizado.

Três partes da skill vão contra as restrições do projeto:
- ela sorteia fontes do Google Fonts, e o projeto usa fontes auto-hospedadas;
- ela traz fotos de banco;
- ela traz paleta própria.

Nessa hora, a identidade escolhida tem prioridade e a divergência fica registrada no relatório. Ao terminar, rodo `gate.mjs --done` para desarmar.

**Atenção para sessões futuras:** a descrição da Taste Skill é ampla ("redesign, restyle, polish… landing page… site"). Um agente pode carregá-la sozinho em trabalho fora da landing. Se isso acontecer, o gancho continua inofensivo sem build armada, mas as regras dela não valem para o app.

## Como cada uma entra no trabalho

| Etapa | Skills |
|---|---|
| 3. Direção de arte | Impeccable `init` (PRODUCT.md), `document` (DESIGN.md do estado atual), `shape`; frontend-design como referência de direção |
| 4. Reconstrução | Impeccable `extract`, `typeset`, `colorize`, `layout`, `clarify`, `onboard`, `harden`, `adapt`; emil-design-eng nos detalhes de interface |
| 4.13 Landings | Taste Skill (só `/` e `/comecar`) + Impeccable `critique` |
| 5. Movimento | Emil `animate`, `find-animation-opportunities`, `improve-animations`, `review-animations`; Impeccable `animate` |
| 7. Fechamento | Impeccable `optimize`, `audit` e, por último, `polish` |

Esta sessão do Claude Code começou antes da instalação. Se as skills não aparecerem como comandos aqui, sigo os `SKILL.md` e as referências de cada uma diretamente (o próprio Impeccable prevê isso).
