import requests, json, os
from datetime import datetime, date, timezone
from statistics import median

API_KEY = os.environ['TANKERKOENIG_API_KEY']
LAT, LNG, RAD = 52.3759, 9.7320, 10

def price_check(prices):
    """Return a test that rejects typos such as 1.186 instead of 1.861.

    The limits are relative to the median of the same query, so a market-wide
    drop passes. In a week of Hannover data real prices stayed between 0.85
    (just after the noon increase) and 1.34 times the median.
    Keep in sync with priceLimits() in index.html.
    """
    prices = [p for p in prices if p and p > 0]
    if len(prices) < 3:
        return lambda p: True
    mid = median(prices)
    return lambda p: mid * 0.7 <= p <= mid * 1.5

def clean_quotes(quotes):
    ok = price_check(quotes.values())
    return {k: p for k, p in quotes.items() if ok(p)}

def load_history():
    """Read prices.json. A damaged file stops the job, so a week of history is never overwritten."""
    try:
        with open('prices.json', encoding='utf-8') as f:
            result = json.load(f)
    except FileNotFoundError:
        print("prices.json fehlt, neue Historie beginnt")
        return {'region': 'Hannover', 'days': [], 'samples': []}
    except ValueError as e:
        raise SystemExit(f"prices.json ist beschädigt, nichts geschrieben: {e}")
    if not (isinstance(result, dict) and isinstance(result.get('days'), list)
            and isinstance(result.get('samples'), list)):
        raise SystemExit("prices.json hat ein unerwartetes Format, nichts geschrieben")
    return result

def main():
    result = load_history()
    url = (f"https://creativecommons.tankerkoenig.de/json/list.php"
           f"?lat={LAT}&lng={LNG}&rad={RAD}&sort=dist&type=all&apikey={API_KEY}")
    data = requests.get(url, timeout=30).json()
    if not data.get('ok'):
        raise Exception(f"API-Fehler: {data.get('message')}")

    stations = data.get('stations', [])
    open_e10 = [s['e10'] for s in stations if s.get('isOpen') and (s.get('e10') or 0) > 0]
    all_e10  = [s['e10'] for s in stations if (s.get('e10') or 0) > 0]
    ok = price_check(open_e10 or all_e10)
    open_e10 = [p for p in open_e10 if ok(p)]
    all_e10  = [p for p in all_e10 if ok(p)]

    if not all_e10:
        raise Exception("Keine E10-Preise gefunden")

    today_str = date.today().isoformat()

    current_min = round(min(open_e10 if open_e10 else all_e10), 3)
    current_max = round(max(all_e10), 3)

    existing = next((d for d in result.get('days', []) if d['date'] == today_str), None)
    days = [d for d in result.get('days', []) if d['date'] != today_str]
    days.append({
        'date':    today_str,
        # accumulate: keep lower min and higher max seen today
        'e10_min': min(current_min, existing['e10_min']) if existing else current_min,
        'e10_max': max(current_max, existing['e10_max']) if existing else current_max,
    })
    days.sort(key=lambda x: x['date'])
    days = days[-7:]

    # Optional background samples for the existing Hannover feed.
    # Record prices only; never publish the API key or user location.
    now = int(datetime.now(timezone.utc).timestamp() * 1000)
    samples = [[s[0], clean_quotes(s[1])] for s in result.get('samples', []) if s[0] >= now - 7 * 86400000]
    quotes = {s['id']: round(s['e10'] * 1000) for s in stations
              if s.get('id') and s.get('isOpen') and (s.get('e10') or 0) > 0 and ok(s['e10'])}
    if quotes:
        samples.append([now, quotes])

    # Repair daily lows recorded before the price check existed.
    for d in days:
        lows = [min(q.values()) for t, q in samples
                if q and datetime.fromtimestamp(t / 1000, timezone.utc).date().isoformat() == d['date']]
        if lows and d['e10_min'] < min(lows) / 1000 * 0.75:
            d['e10_min'] = min(lows) / 1000

    out = {
        'samples': samples,
        'updated': datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'),
        'region':  'Hannover',
        'days':    days,
        # Keep the one-off Niedersachsen baseline until own samples replace it.
        **({'state': result['state']} if result.get('state') else {}),
    }
    # Replace in one step, so an aborted run cannot leave half a file.
    with open('prices.json.tmp', 'w', encoding='utf-8') as f:
        json.dump(out, f, indent=2)
    os.replace('prices.json.tmp', 'prices.json')

    e = days[-1]
    print(f"OK: {e['date']} · min={e['e10_min']} · max={e['e10_max']}")

if __name__ == '__main__':
    main()
