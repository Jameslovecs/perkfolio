"""Read public US issuer pages. Only structured data goes into the public feed."""
import concurrent.futures
import datetime as dt
import html
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit

RULES = json.loads(Path('rules.json').read_text())
OUT = Path('dist/feed.json')


def clean(raw):
    plain = re.sub(r'<(script|style)\b.*?</\1>', ' ', raw, flags=re.S | re.I)
    return ' '.join(html.unescape(re.sub('<[^>]+>', ' ', plain)).split())


def norm(value):
    return ' '.join(re.sub(r'\s*[-‐‑–—]\s*', '', re.sub('[®™℠*]', '', value)).casefold().split())


def extract(key, text, today):
    offers = []
    if key == 'chase':
        section = text.partition('Featured Chase Offers')[2].partition('See Eligible Chase Offers')[0]
        section = section.split('check back often. ')[-1]
        for name, amount in re.findall(r'(.{1,65}?) Up to (\$[\d,.]+|[\d.]+%) cash back', section[:1500]):
            offers.append(dict(name=name.strip(), amount=amount))
    if key == 'amex':
        section = text.partition('Log In to See More Offers ')[2].partition('Not an Amex')[0]
        for part in section[:12000].split('See terms. Learn More'):
            m = re.fullmatch(r"(.{1,90}?) Spend (\$[\d,]+) or more, earn (\$[\d,]+) back(?:, up to (\d+) times \(total of \$[\d,]+\))?\* (.{1,700})", part.strip())
            if not m:
                continue
            name, spend, amount, times, detail = m.groups()
            date = re.search(r' by (\d+/\d+/\d{4})\.', detail)
            if not date or f'{amount} statement credit' not in detail or f'minimum of {spend} ' not in detail:
                continue
            end = dt.datetime.strptime(date[1], '%m/%d/%Y').date()
            if end >= today:
                offers.append(dict(name=name, amount=amount, minimum=spend,
                                   limit=int(times or 1), end=end.isoformat()))
    body = norm(text)
    matched = [name+key for name, phrase in RULES[key]['checks'].items() if norm(phrase) in body]
    if not RULES[key]['checks'] and not offers:
        raise ValueError('No supported public offer format')
    return dict(matched=matched, offers=offers,
                status='ok' if len(matched) == len(RULES[key]['checks']) else 'changed')


def fetch(key):
    url = RULES[key]['url']
    data = subprocess.check_output(['curl','-fsSL','--proto','=https','--retry','2',
                                    '--max-time','35','--max-filesize','12000000',
                                    '-w','\n%{url_effective}',url],timeout=95)
    raw, final = data.rsplit(b'\n',1)
    if urlsplit(final.decode()).hostname != urlsplit(url).hostname:
        raise ValueError('Unexpected issuer redirect')
    return clean(raw.decode('utf-8', 'replace'))


def attempt(key):
    try:
        text = fetch(key)
        now = dt.datetime.now(dt.timezone.utc)
        return dict(extract(key,text,now.date()), checked=now.isoformat(timespec='seconds'))
    except Exception as e:
        print(key, type(e).__name__, file=sys.stderr)
        return dict(status='unavailable', matched=[], offers=[])


def check(key):
    result = attempt(key)
    if result['status'] != 'ok':
        print(key, 'rechecking', result['status'], file=sys.stderr)
        result = attempt(key)
    return result


def main():
    if '--check' in sys.argv:
        sources = json.loads(OUT.read_text())['sources']
        raise SystemExit(int(any(s['status']!='ok' for s in sources.values())))
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        sources = dict(zip(RULES, pool.map(check, RULES)))
    for k,s in sources.items():
        print(k,s['status'],len(s['matched']),len(s['offers']))
    stamp = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    tmp = OUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(updated=stamp,sources=sources),ensure_ascii=False,indent=2)+'\n')
    tmp.replace(OUT)


if __name__ == '__main__':
    main()
