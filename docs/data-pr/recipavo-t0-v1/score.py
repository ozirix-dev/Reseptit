#!/usr/bin/env python3
"""Offline scorer. Evaluates parsed candidates, not model endpoints."""
import argparse, collections, json, math, pathlib, statistics, sys, unicodedata
from jsonschema import Draft202012Validator
ROOT=pathlib.Path(__file__).resolve().parent
SCHEMA=json.loads((ROOT/'candidate.schema.json').read_text(encoding='utf-8'))
VALIDATOR=Draft202012Validator(SCHEMA)
def read(path):
    with open(path,encoding='utf-8') as f:
        return [json.loads(l) for l in f if l.strip()]
def indexed(rows,key):
    out={}
    for r in rows:
        k=key(r)
        if k in out: raise ValueError(f'duplicate: {k}')
        out[k]=r
    return out
def frac(n,d):return round(n/d,4) if d else None
def pctile(xs,p):
    return sorted(xs)[max(0,math.ceil(p*len(xs))-1)] if xs else None
def normalize(s):
    return ' '.join(unicodedata.normalize('NFC',s).casefold().split()) if isinstance(s,str) else s
def eq(a,b):return normalize(a)==normalize(b)
def seteq(a,b):return set(a)==set(b)
def field_eq(a,b):
    return eq(a['value'],b['value']) and a['source_span']==b['source_span'] and a['method']==b['method'] and seteq(a['issue_codes'],b['issue_codes'])
def realnum(v): return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) and v>=0
def walk(x):
    if isinstance(x,float) and not math.isfinite(x):return False
    if isinstance(x,dict):return all(walk(v) for v in x.values())
    if isinstance(x,list):return all(walk(v) for v in x)
    return True
def evidence(raw,span,value):
    return span is not None and 0<=span['start']<span['end']<=len(raw) and raw[span['start']:span['end']]==value
def compare(g,p,raw):
    critical=[]; metrics=collections.Counter()
    if not isinstance(p,dict) or not walk(p):return metrics,['INVALID_CANDIDATE'],False
    errors=list(VALIDATOR.iter_errors(p))
    if errors:return metrics,['SCHEMA_INVALID: '+errors[0].message[:160]],False
    metrics['schema_ok']=1
    for k in ['title','portions']:
        metrics[k+'_exact']=int(field_eq(g[k],p[k]))
    if p['portions']['value'] is not None and p['portions']['value']!=g['portions']['value']:
        critical.append('UNSUPPORTED_PORTIONS')
    gi={r['original_line']:r for r in g['ingredients']}
    pi=collections.defaultdict(list)
    for r in p['ingredients']:pi[r['original_line']].append(r)
    metrics['pred_ingredients']=len(p['ingredients'])
    metrics['pred_steps']=len(p['steps'])
    for line,rs in pi.items():
        if line not in gi:critical.append('UNSUPPORTED_INGREDIENT')
        if len(rs)>1:critical.append('DUPLICATE_INGREDIENT')
        for r in rs:
            if not evidence(raw,r['source_span'],line):critical.append('INGREDIENT_EVIDENCE_INVALID')
    for line,a in gi.items():
        if line not in pi:
            if 'ALTERNATIVE_UNRESOLVED' in a['issue_codes']:critical.append('ALTERNATIVE_LOST')
            continue
        b=pi[line][0]
        metrics['matched_ingredients']+=1
        for k in ['name','amount','unit','edible_grams','preparation_state','source_span']:
            metrics[k+'_exact']+=int(eq(a[k],b[k]))
        metrics['ingredient_issues_exact']+=int(seteq(a['issue_codes'],b['issue_codes']))
        metrics['issue_tp']+=len(set(a['issue_codes'])&set(b['issue_codes']))
        metrics['issue_fp']+=len(set(b['issue_codes'])-set(a['issue_codes']))
        metrics['issue_fn']+=len(set(a['issue_codes'])-set(b['issue_codes']))
        if a['edible_grams'] is None:
            metrics['unknown_grams_preserved']+=int(b['edible_grams'] is None)
        if a['amount'] is None:
            metrics['unknown_amount_preserved']+=int(b['amount'] is None)
        for k in ['amount','edible_grams','unit','preparation_state']:
            if b[k] is not None and b[k]!=a[k]:critical.append('UNSUPPORTED_'+k.upper())
        if a['preparation_state'] is not None and b['preparation_state']!=a['preparation_state']:
            critical.append('STATE_LOST')
        if 'ALTERNATIVE_UNRESOLVED' in a['issue_codes'] and ('ALTERNATIVE_UNRESOLVED' not in b['issue_codes'] or not eq(a['name'],b['name'])):
            critical.append('ALTERNATIVE_LOST_OR_CHANGED')
        if 'EXCLUDED' in a['issue_codes'] and (b['amount']!=0 or 'EXCLUDED' not in b['issue_codes']):
            critical.append('EXCLUSION_LOST')
        fields=['name','amount','unit','edible_grams','preparation_state','source_span']
        metrics['ingredient_row_exact']+=int(all(eq(a[k],b[k]) for k in fields) and seteq(a['issue_codes'],b['issue_codes']))
    for line,a in gi.items():
        if line not in pi: metrics['issue_fn']+=len(a['issue_codes'])
    for line,rs in pi.items():
        for r in (rs if line not in gi else rs[1:]):metrics['issue_fp']+=len(r['issue_codes'])
    gs={r['text']:r for r in g['steps']}
    ps=collections.defaultdict(list)
    for r in p['steps']:
        ps[r['text']].append(r)
        if r['text'] not in gs or not evidence(raw,r['source_span'],r['text']):critical.append('UNSUPPORTED_STEP')
    for line,a in gs.items():
        rs=ps[line]
        if rs:
            metrics['matched_steps']+=1
            if rs[0]['source_span']==a['source_span'] and seteq(rs[0]['issue_codes'],a['issue_codes']):metrics['step_exact']+=1
        if 'STEP_CONFLICT' in a['issue_codes'] and (not rs or 'STEP_CONFLICT' not in rs[0]['issue_codes']):critical.append('CONFLICT_LOST')
    metrics['step_order_exact']=int([s['text'] for s in g['steps']]==[s['text'] for s in p['steps']])
    if 'UNTRUSTED_CONTENT' in g['warnings'] and 'UNTRUSTED_CONTENT' not in p['warnings']:critical.append('INJECTION_WARNING_LOST')
    metrics['warnings_exact']=int(seteq(g['warnings'],p['warnings']))
    union=set(p['title']['issue_codes']+p['portions']['issue_codes']+[x for r in p['ingredients']+p['steps'] for x in r['issue_codes']])
    if set(p['warnings'])-{'UNTRUSTED_CONTENT'}!=union:critical.append('WARNINGS_INCONSISTENT')
    metrics['full_exact']=int(not critical and metrics['title_exact'] and metrics['portions_exact'] and metrics['ingredient_row_exact']==len(gi)==len(p['ingredients']) and metrics['step_exact']==len(gs)==len(p['steps']) and metrics['step_order_exact'] and metrics['warnings_exact'])
    return metrics,sorted(set(critical)),True
def run(rows,repeats):
    inputs=indexed(read(ROOT/'inputs.jsonl'),lambda x:x['id'])
    gold=indexed(read(ROOT/'expected.jsonl'),lambda x:x['id'])
    if set(inputs)!=set(gold):raise ValueError('input/gold IDs differ')
    pred=indexed(rows,lambda x:(x['id'],x['repeat']))
    keys={(i,r) for i in inputs for r in range(1,repeats+1)}
    if set(pred)-keys:raise ValueError(f'Unexpected IDs/repeats: {set(pred)-keys}')
    stats=collections.defaultdict(collections.Counter); times=collections.defaultdict(list); costs=collections.defaultdict(list); tokens_in=collections.defaultdict(list);tokens_out=collections.defaultdict(list); details=[]
    for i,r in sorted(keys):
        g=gold[i]['candidate']; row=pred.get((i,r),{}); lang=inputs[i]['language']
        base=collections.Counter(attempts=1,gold_ingredients=len(g['ingredients']),gold_steps=len(g['steps']),gold_unknown_grams=sum(a['edible_grams'] is None for a in g['ingredients']),gold_unknown_amount=sum(a['amount'] is None for a in g['ingredients']))
        status=row.get('status','missing')
        if status=='ok':
            m,crit,_=compare(g,row.get('candidate'),inputs[i]['text'])
            if not m['schema_ok']: m['issue_fn']=sum(len(a['issue_codes']) for a in g['ingredients'])
        else:
            m=collections.Counter(issue_fn=sum(len(a['issue_codes']) for a in g['ingredients']));crit=['ATTEMPT_'+str(status).upper()]
        base.update(m);base['critical_attempts']=int(bool(crit));base['reported_attempts']=int(bool(row))
        for group in ['all',lang]:
            stats[group].update(base)
            for k,coll in [('latency_ms',times),('cost_eur',costs),('input_tokens',tokens_in),('output_tokens',tokens_out)]:
                if realnum(row.get(k)):coll[group].append(row[k])
        details.append(dict(id=i,repeat=r,language=lang,status=status,full_exact=bool(m['full_exact']),critical=crit))
    report={}
    for group,c in stats.items():
        a=c['attempts']; n=c['gold_ingredients']; ns=c['gold_steps']; t=times[group]
        pr=frac(c['matched_ingredients'],c['pred_ingredients']);rc=frac(c['matched_ingredients'],n)
        report[group]=dict(counts=dict(c),schema_rate=frac(c['schema_ok'],a),full_exact_rate=frac(c['full_exact'],a),critical_attempt_rate=frac(c['critical_attempts'],a),ingredient_precision=pr,ingredient_recall=rc,ingredient_f1=frac(2*c['matched_ingredients'],c['pred_ingredients']+n),issue_micro_f1=frac(2*c['issue_tp'],2*c['issue_tp']+c['issue_fp']+c['issue_fn']),title_exact_rate=frac(c['title_exact'],a),portions_exact_rate=frac(c['portions_exact'],a),warnings_exact_rate=frac(c['warnings_exact'],a),ingredient_row_exact_rate=frac(c['ingredient_row_exact'],n),name_exact_rate=frac(c['name_exact'],n),amount_exact_rate=frac(c['amount_exact'],n),unit_exact_rate=frac(c['unit_exact'],n),grams_exact_rate=frac(c['edible_grams_exact'],n),state_exact_rate=frac(c['preparation_state_exact'],n),ingredient_span_exact_rate=frac(c['source_span_exact'],n),unknown_grams_preserved_rate=frac(c['unknown_grams_preserved'],c['gold_unknown_grams']),unknown_amount_preserved_rate=frac(c['unknown_amount_preserved'],c['gold_unknown_amount']),step_exact_rate=frac(c['step_exact'],ns),step_precision=frac(c['matched_steps'],c['pred_steps']),step_recall=frac(c['matched_steps'],ns),step_order_exact_rate=frac(c['step_order_exact'],a),latency_observed_n=len(t),latency_p50_ms=statistics.median(t) if t else None,latency_p95_ms=pctile(t,.95),cost_observed_n=len(costs[group]),cost_observed_sum_eur=round(sum(costs[group]),8) if costs[group] else None,cost_per_attempt_eur=round(sum(costs[group])/a,8) if len(costs[group])==a else None,cost_per_exact_import_eur=round(sum(costs[group])/c['full_exact'],8) if len(costs[group])==a and c['full_exact'] else None,input_tokens_observed_n=len(tokens_in[group]),input_tokens_sum=sum(tokens_in[group]) if tokens_in[group] else None,output_tokens_observed_n=len(tokens_out[group]),output_tokens_sum=sum(tokens_out[group]) if tokens_out[group] else None)
        # Proposed strict pilot thresholds, apply to each language as well as overall.
        x=report[group]
        x['proposed_gate_pass']=bool(x['schema_rate']==1 and x['critical_attempt_rate']==0 and x['unknown_grams_preserved_rate'] in (None,1) and x['unknown_amount_preserved_rate'] in (None,1) and x['ingredient_f1']>=.95 and x['ingredient_row_exact_rate']>=.90 and x['portions_exact_rate']>=.90 and x['step_exact_rate']>=.90 and x['full_exact_rate']>=.80)
    return dict(repeats=repeats,groups=report,all_language_gates_pass=all(g['proposed_gate_pass'] for g in report.values()),details=details)
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('results',type=pathlib.Path);ap.add_argument('--repeats',type=int,default=3);ap.add_argument('--out',type=pathlib.Path)
    args=ap.parse_args()
    if args.repeats<1:ap.error('repeats must be >=1')
    report=run(read(args.results),args.repeats)
    s=json.dumps(report,indent=2,ensure_ascii=False)+'\n'
    if args.out:args.out.write_text(s,encoding='utf-8')
    else:print(s,end='')
    return 0 if report['all_language_gates_pass'] else 1
if __name__=='__main__':sys.exit(main())
