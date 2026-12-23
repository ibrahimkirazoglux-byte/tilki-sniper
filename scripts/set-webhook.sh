#!/usr/bin/env bash
# Kullanım: TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... PROJECT_REF=... bash scripts/set-webhook.sh
set -euo pipefail
: "${TELEGRAM_BOT_TOKEN:?}" "${TELEGRAM_WEBHOOK_SECRET:?}" "${PROJECT_REF:?}"
curl -sS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  -H 'Content-Type: application/json' \
  -d "{\"url\":\"https://${PROJECT_REF}.supabase.co/functions/v1/telegram-webhook\",\"secret_token\":\"${TELEGRAM_WEBHOOK_SECRET}\",\"allowed_updates\":[\"message\"],\"drop_pending_updates\":true}"
echo
