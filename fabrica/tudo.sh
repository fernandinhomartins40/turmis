#!/bin/sh
# uso: sh tudo.sh 001-Tico   monta, gera o visualizador e tira as fotos de conferência
node montar.mjs $1 && node visor-gera.mjs $1 || exit 1
node foto.mjs saida/ret.png 1254x1254 "-18:Estilo:.1:7.6" & node foto.mjs saida/a.png 1800x700 "0:Repouso,90:Repouso,180:Repouso" & node foto.mjs saida/b.png 2000x640 "-24:Repouso:.1:5,-10:Aceno:1.1,20:Pulo:.72,60:Andar:.25,0:Skate:.5" & wait
python compara.py ../Turmi3D/*/$1/05_retrato.png saida/ret.png
