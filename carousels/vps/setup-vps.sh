#!/usr/bin/env bash
# Instala o robô do Instagram do UltraOrça nesta VPS (Ubuntu ou Debian).
#
#   bash setup-vps.sh
#
# Pode rodar quantas vezes quiser: ele continua de onde parou.
#   1ª vez: instala Node e cria uma chave só de leitura do GitHub (mostra na tela).
#   2ª vez: baixa o projeto, instala o gerador de imagens e cria o carousels/.env.
#   3ª vez (depois de preencher o .env): testa e liga o cron.
#
# Horários: story às 07:00 e feed às 18:30 (Brasília), seja qual for o fuso da VPS.
set -euo pipefail

REPO="victorcracco/ultraorca-frontend"
DIR="$HOME/ultraorca-frontend"
KEY="$HOME/.ssh/ultraorca_deploy"
LOG="$HOME/instagram.log"

say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }

say "Sistema"
. /etc/os-release && echo "$PRETTY_NAME"
command -v apt-get >/dev/null || { echo "Este script é para Ubuntu/Debian. Me manda o sistema da VPS que eu adapto."; exit 1; }
MEM=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
echo "RAM: ${MEM} MB"
if [ "$MEM" -lt 900 ]; then
  echo "⚠ Pouca memória para o Chromium. Se der erro ao gerar imagem, crie 1 GB de swap."
fi
SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"

say "Node.js"
NODE_MAJOR=$(command -v node >/dev/null && node -p 'process.versions.node.split(".")[0]' || echo 0)
if [ "$NODE_MAJOR" -lt 20 ]; then
  $SUDO apt-get update -qq
  $SUDO apt-get install -y -qq curl ca-certificates
  curl -fsSL https://deb.nodesource.com/setup_22.x | ${SUDO:+$SUDO -E} bash -
  $SUDO apt-get install -y -qq nodejs
fi
$SUDO apt-get install -y -qq git cron fonts-noto-color-emoji > /dev/null
command -v systemctl >/dev/null && $SUDO systemctl enable --now cron > /dev/null 2>&1 || true
node -v

say "Acesso ao GitHub (chave só de leitura)"
mkdir -p "$HOME/.ssh" && chmod 700 "$HOME/.ssh"
if [ ! -f "$KEY" ]; then
  ssh-keygen -q -t ed25519 -N "" -f "$KEY" -C "vps-instagram-ultraorca"
fi
if ! grep -q "Host github-ultraorca" "$HOME/.ssh/config" 2>/dev/null; then
  printf '\nHost github-ultraorca\n  HostName github.com\n  User git\n  IdentityFile %s\n  IdentitiesOnly yes\n' "$KEY" >> "$HOME/.ssh/config"
  chmod 600 "$HOME/.ssh/config"
fi
GH=$(ssh -o StrictHostKeyChecking=accept-new -o BatchMode=yes -T github-ultraorca 2>&1 || true)
if ! grep -q "successfully authenticated" <<< "$GH"; then
  echo "Cole esta chave em github.com/$REPO → Settings → Deploy keys → Add deploy key"
  echo "(deixe \"Allow write access\" DESMARCADO):"
  echo
  cat "$KEY.pub"
  echo
  echo "Depois rode: bash setup-vps.sh"
  exit 0
fi
echo "ok"

say "Projeto"
if [ ! -d "$DIR/.git" ]; then
  git clone -q "github-ultraorca:$REPO.git" "$DIR"
else
  git -C "$DIR" pull -q --ff-only
fi
[ -f "$DIR/carousels/autopost.cjs" ] || { echo "O repositório ainda não tem a pasta carousels nova. Faça o push do PC e rode de novo."; exit 1; }

say "Gerador de imagens (Chromium)"
cd "$DIR/carousels"
npm install --no-audit --no-fund --silent
$SUDO "$(command -v npx)" playwright install-deps chromium > /dev/null
npx playwright install chromium

say "Segredos (carousels/.env)"
if [ ! -f .env ]; then
  cp .env.example .env && chmod 600 .env
fi
if grep -qE '^(IG_USER_ID|META_ACCESS_TOKEN|SUPABASE_SERVICE_KEY)=\s*$' .env; then
  echo "Preencha o arquivo e rode o script de novo:"
  echo "  nano $DIR/carousels/.env"
  exit 0
fi
echo "ok"

say "Teste (gera o story de hoje sem publicar)"
node autopost.cjs --slot story --dry-run

say "Cron"
# Brasília é UTC-3 o ano todo. Converte 07:00 e 18:30 para o fuso desta VPS.
OFF=$(date +%z); OFFMIN=$(( 10#${OFF:1:2} * 60 + 10#${OFF:3:2} ))
[ "${OFF:0:1}" = "-" ] && OFFMIN=$(( -OFFMIN ))
at() { local m=$(( ($1 * 60 + $2 + 180 + OFFMIN + 1440) % 1440 )); echo "$((m % 60)) $((m / 60))"; }
RUN="cd $DIR && git pull -q --ff-only; cd carousels && flock -n /tmp/ultraorca-ig.lock node autopost.cjs"
STORY="$(at 7 0) * * * $RUN --slot story >> $LOG 2>&1"
FEED="$(at 18 30) * * * $RUN --slot feed >> $LOG 2>&1"
( crontab -l 2>/dev/null | grep -v 'ultraorca-ig.lock' || true; echo "$STORY"; echo "$FEED" ) | crontab -
crontab -l | grep 'ultraorca-ig.lock'

say "Pronto"
echo "Story às 07:00 e feed às 18:30 (Brasília). O que acontece fica em $LOG"
echo "Para ver o último resultado: tail -n 20 $LOG"
