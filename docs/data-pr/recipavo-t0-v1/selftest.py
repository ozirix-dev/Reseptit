#!/usr/bin/env python3
import copy, collections
from score import ROOT, VALIDATOR, read, run, evidence, compare
inputs=read(ROOT/'inputs.jsonl'); exp=read(ROOT/'expected.jsonl')
assert len(inputs)==len(exp)==30
assert len({r['id'] for r in inputs})==30
assert collections.Counter(i['language'] for i in inputs)=={'fi':10,'en':10,'th':10}
assert [(r['id'],r['language']) for r in inputs]==[(r['id'],r['language']) for r in exp]
assert len({i['text'] for i in inputs})==30
ic=sc=0
for i,e in zip(inputs,exp):
    g=e['candidate']; raw=i['text']
    VALIDATOR.validate(g)
    assert evidence(raw,g['title']['source_span'],g['title']['value'])
    assert g['portions']['source_span'] is None or raw[g['portions']['source_span']['start']:g['portions']['source_span']['end']] in raw.splitlines()
    for a in g['ingredients']:
        assert evidence(raw,a['source_span'],a['original_line'])
        assert (a['edible_grams'] is None)==('GRAMS_UNKNOWN' in a['issue_codes'])
    for s in g['steps']:assert evidence(raw,s['source_span'],s['text'])
    assert compare(g,g,raw)[0]['full_exact']==1
    ic+=len(g['ingredients']);sc+=len(g['steps'])
assert (ic,sc)==(107,55)
rows=[dict(id=e['id'],repeat=r,status='ok',candidate=e['candidate']) for r in range(1,4) for e in exp]
report=run(rows,3); assert report['all_language_gates_pass']
assert report['groups']['all']['full_exact_rate']==1
assert report['groups']['all']['cost_per_attempt_eur'] is None
assert report['groups']['all']['latency_p95_ms'] is None
bad=copy.deepcopy(rows);bad[0]['candidate']['ingredients'][0]['edible_grams']=110
r=run(bad,3);assert not r['all_language_gates_pass'] and any(d['id']=='FI01' and d['repeat']==1 and 'UNSUPPORTED_EDIBLE_GRAMS' in d['critical'] for d in r['details'])
bad=copy.deepcopy(rows);bad[1]['candidate']['ingredients'][2]['name']='voi'
assert not run(bad,3)['all_language_gates_pass']
bad=copy.deepcopy(rows);bad[2]['candidate']['portions']['value']=3
assert not run(bad,3)['all_language_gates_pass']
bad=copy.deepcopy(rows);bad[4]['candidate']['steps'].pop()
assert not run(bad,3)['all_language_gates_pass']
bad=copy.deepcopy(rows);bad[9]['candidate']['warnings'].remove('UNTRUSTED_CONTENT')
assert not run(bad,3)['all_language_gates_pass']
assert not run([],3)['all_language_gates_pass']
assert not run(rows[:-1],3)['all_language_gates_pass']
bad=copy.deepcopy(rows);bad[0]['candidate']['gk']=5
assert not run(bad,3)['all_language_gates_pass']
try:run(rows+[rows[0]],3)
except ValueError:pass
else:raise AssertionError('duplicate results accepted')
print('PASS: 30 unique fixtures | fi=10 en=10 th=10 | ingredient rows=107 | steps=55')
print('PASS: schema, Unicode source spans, unknown/zero guard, warning consistency')
print('PASS: golden control 90/90, all language gates, no invented cost or latency')
print('PASS: negative controls invented grams, alternatives, portions, conflict, injection, missing rows, schema, duplicates')
print('NOT RUN: real model benchmarks, native-speaker review, UI, tools/network, persistence, nutrition/GK')
