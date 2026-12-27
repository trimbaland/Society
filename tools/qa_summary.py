"""Attach the measured, human-readable QA result to every GitHub Actions run."""
import json,os,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
report=root/'evidence/browser-report.json'
if not os.environ.get('GITHUB_STEP_SUMMARY'):raise SystemExit(0)
with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as summary:
    summary.write('## Society browser QA\n\n')
    if not report.exists():
        summary.write('No browser report generated. Inspect the preceding step logs.\n')
        raise SystemExit(0)
    data=json.loads(report.read_text())
    total=len(data.get('checks',[]));passed=sum(c['passed'] for c in data.get('checks',[]))
    summary.write(f'**{passed}/{total} collected browser assertions passed.** Physical Quest: {data.get("physical_quest","NOT RUN")}.\n\n')
    summary.write('| Check | Result |\n|---|---|\n')
    for c in data.get('checks',[]):summary.write(f'| {c["name"]} | {"PASS" if c["passed"] else "FAIL"} |\n')
    summary.write('\n### Desktop proxy geometry (not Quest timing)\n\n| View | Calls | Triangles | Programs |\n|---|---:|---:|---:|\n')
    for key,label in [('doorway_metrics','Doorway'),('desk_metrics','Desk')]:
        v=data.get(key)
        if v:summary.write(f'| {label} | {v["calls"]} | {v["triangles"]} | {v["programs"]} |\n')
    for key,v in data.get('qa_view_metrics',{}).items():
        if v:summary.write(f'| QA: {key} | {v["calls"]} | {v["triangles"]} | {v["programs"]} |\n')
    summary.write('\nDownload the workflow artifact for the actual renders, browser report and portable review ZIP. The ZIP is not a native Quest or production-hosted build.\n')
