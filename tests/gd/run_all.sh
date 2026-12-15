#!/bin/bash
# Full GameDistribution QC run. Logs: dist/qc/gd/logs/, summary: dist/qc/gd/logs/summary.txt
#   bash tests/gd/run_all.sh
R=/home/claude/cozyplay
L=$R/dist/qc/gd/logs
mkdir -p $L
cd $R
: > $L/summary.txt
step(){ name=$1; shift; timeout 3600 "$@" > $L/$name.log 2>&1; rc=$?; echo "$name exit $rc $(grep -h '^{' $L/$name.log | tail -1)" >> $L/summary.txt; }

# 1. the build refuses an empty game ID; --allow-missing-id is a local-test escape hatch only
echo '{"camo-critter": ""}' > /tmp/gd_ids_empty.json
CZ_GD_IDS=/tmp/gd_ids_empty.json timeout 600 python3 tools/portal/build_portal.py gd --games camo-critter > $L/missing_id.log 2>&1
echo "missing_id_without_flag exit $? (must be non-zero) $(grep -h ERROR $L/missing_id.log)" >> $L/summary.txt
CZ_GD_IDS=/tmp/gd_ids_empty.json timeout 600 python3 tools/portal/build_portal.py gd --games camo-critter --allow-missing-id > $L/missing_id_allowed.log 2>&1
echo "missing_id_with_flag exit $? (must be 0) $(grep -h WARNING $L/missing_id_allowed.log)" >> $L/summary.txt
echo '{"camo-critter": "not-an-id"}' > /tmp/gd_ids_bad.json
CZ_GD_IDS=/tmp/gd_ids_bad.json timeout 600 python3 tools/portal/build_portal.py gd --games camo-critter > $L/bad_id.log 2>&1
echo "malformed_id exit $? (must be non-zero) $(grep -h ERROR $L/bad_id.log)" >> $L/summary.txt

# 2. the real gd build (real IDs from tools/portal/gd_ids.json) + static scan of every zip
step build_gd python3 tools/portal/build_portal.py gd
python3 tools/portal/gd_scan.py dist/gd-*.zip > $R/dist/qc/gd/static_scan.json 2> $L/static_scan.err
echo "static_scan exit $? $(python3 -c "import json;d=json.load(open('$R/dist/qc/gd/static_scan.json'));print(sum(v['ok'] for v in d.values()),'/',len(d),'zips clean')")" >> $L/summary.txt
step gd_meta python3 tools/portal/gd_meta.py

# 3. Playwright
cd $R/tests/gd
step gd_smoke python3 gd_smoke.py
step gd_preroll python3 gd_preroll.py
step gd_ads python3 gd_ads.py
step gd_iframe python3 gd_iframe.py
step gd_late_sdk python3 gd_late_sdk.py
step gd_e2e_camo python3 gd_e2e_camo.py
step gd_e2e_oyd python3 gd_e2e_oyd.py
cd $R

# 4. existing unit tests
step unit_daily node tests/shared/daily.test.mjs
step unit_metrics node tests/shared/metrics.test.mjs

# 5. other targets unchanged + jam freeze
step targets_unchanged python3 tests/gd/targets_unchanged.py
step jam_freeze python3 tests/v2.1/jam_freeze.py
echo DONE >> $L/summary.txt
