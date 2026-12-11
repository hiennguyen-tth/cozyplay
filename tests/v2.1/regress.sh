#!/bin/bash
cd /home/claude/cozyplay/tests
L=/home/claude/cozyplay/dist/qc/v2.1/logs/regress
mkdir -p $L
run(){ name=$1; shift; timeout 1500 python3 "$@" > $L/$name.log 2>&1; echo "$name exit $? $(grep -h '"slug"' $L/$name.log | tail -1)" >> $L/summary.txt; }
: > $L/summary.txt
for m in desk mob; do
 run v21_camo_$m v2.1/e2e_camo.py $m
 run v21_wash_$m v2.1/e2e_wash.py $m
 run v21_cat_$m v2.1/e2e_cat.py $m
done
for g in snow_globe cat_cafe postcard_planet camo_critter; do for m in desk mob; do
 run shared_${g}_$m shared/e2e_daily_$g.py $m /home/claude/cozyplay/dist/qc/v2.1/regress-shared/$g
done; done
run shared_wash3d_desk shared/e2e_wash3d.py desk /home/claude/cozyplay/dist/qc/v2.1/regress-shared/wash-3d
run shared_wash3d_mob shared/e2e_wash3d.py mob /home/claude/cozyplay/dist/qc/v2.1/regress-shared/wash-3d
run v21_snail_idle_mob v2.1/e2e_snail_idle.py mob 240 idle
echo DONE >> $L/summary.txt
