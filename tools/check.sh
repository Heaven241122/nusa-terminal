#!/usr/bin/env bash
# Pemeriksaan wajib sebelum commit (PLAN.md §0.5). Tanpa dependensi selain bash + grep.
# Pemakaian: bash tools/check.sh
set -u
cd "$(dirname "$0")/.."
SRC=(index.html css js)
fail=0
say(){ printf '%s\n' "$*"; }

# 1. kode yang menjalankan teks sebagai skrip
if grep -rnE 'eval\(|new Function\(|document\.write' "${SRC[@]}" ; then say "✗ ditemukan eval/new Function/document.write"; fail=1; else say "✓ tanpa eval/new Function/document.write"; fi

# 2. domain eksternal harus ada di daftar yang disetujui
allowed=$(grep -vE '^\s*(#|$)' tools/allowed-domains.txt | sort -u)
found=$(grep -rhoE '(https?|wss)://[a-zA-Z0-9.-]+' "${SRC[@]}" | sed -E 's#^[a-z]+://##' | sort -u)
new=$(comm -13 <(printf '%s\n' "$allowed") <(printf '%s\n' "$found"))
if [ -n "$new" ]; then say "✗ domain belum disetujui (catat di PLAN.md lalu tools/allowed-domains.txt):"; printf '   %s\n' $new; fail=1; else say "✓ semua domain ($(printf '%s\n' "$found" | wc -l)) ada di daftar"; fi

# 3. kunci API / token / email / kunci privat (token publik resmi wajib diberi komentar 'token-publik-resmi')
if grep -rnEi '(api[_-]?key|apikey|secret|password|passwd|bearer |authorization:|sk-[a-z0-9]{16}|-----BEGIN|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|eyJ[a-zA-Z0-9_-]{20,})' "${SRC[@]}" | grep -v 'token-publik-resmi' ; then say "✗ kemungkinan rahasia/data pribadi di kode"; fail=1; else say "✓ tanpa kunci API/token/email"; fi

# 4. teks bernada ajakan beli/jual atau janji keuntungan
if grep -rnE '\bcuan\b|[Bb][Ee][Ll][Ii] [Ss][Ee][Kk][Aa][Rr][Aa][Nn][Gg]|[Pp]asti (naik|untung)|[Jj]aminan (untung|profit)|[Uu]ntung pasti|[Gg]uaranteed' "${SRC[@]}" ; then say "✗ teks bernada ajakan/janji keuntungan"; fail=1; else say "✓ tanpa teks ajakan/janji keuntungan"; fi

[ $fail = 0 ] && say "LULUS" || say "GAGAL"
exit $fail
