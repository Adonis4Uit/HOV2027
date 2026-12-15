"""Download Higgsfield results whose file name time-stamp is unknown, by probing seconds near a guess."""
import sys, subprocess, concurrent.futures as cf, datetime as dt, os
B = "https://d8j0ntlcm91z4.cloudfront.net/user_3HVmAU1eEvf24zQzw9xAybCkpbq/"
out = sys.argv[1]
jobs = [l.split() for l in open(sys.argv[2]) if l.strip()]
def probe(idx, jid, guess):
    dest = f"{out}/{idx}.png"
    if os.path.exists(dest) and os.path.getsize(dest) > 10000: return idx, "have"
    g = dt.datetime.strptime(guess, "%H%M%S")
    offsets = [0] + [s for k in range(1, 900) for s in (k, -k)]
    def head(o):
        t = (g + dt.timedelta(seconds=o)).strftime("%H%M%S")
        url = f"{B}hf_20261215_{t}_{jid}.png"
        r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-I", url], capture_output=True, text=True)
        return url if r.stdout == "200" else None
    with cf.ThreadPoolExecutor(48) as ex:
        for i in range(0, len(offsets), 96):
            for u in ex.map(head, offsets[i:i+96]):
                if u:
                    subprocess.run(["curl", "-sf", "-o", dest, u]); return idx, "ok"
    return idx, "MISS"
with cf.ThreadPoolExecutor(3) as ex:
    for r in ex.map(lambda j: probe(*j), jobs): print(*r, flush=True)
