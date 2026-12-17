# Menor volta pelas 27 capitais, em linha reta (grande círculo). Roda: uv run --with highspy --with numpy --with geographiclib resolver.py
# 1) PLI com eliminação de subrotas (HiGHS, gap 0)  2) guloso de cada cidade  3) segunda melhor volta  4) o mesmo com o elipsoide WGS84
# O ótimo é conferido por outro método (programação dinâmica exata, Held-Karp) em held_karp.c.
import json, math, itertools, sys
import highspy
from geographiclib.geodesic import Geodesic
P = json.load(open("dados/capitais.json")); n = len(P); R = 6371.0088
def hav(a, b):
    p, q = math.radians(a["lat"]), math.radians(b["lat"]); dl = math.radians(a["lon"] - b["lon"])
    return 2 * R * math.asin(math.sqrt(math.sin((p - q) / 2) ** 2 + math.cos(p) * math.cos(q) * math.sin(dl / 2) ** 2))
D = [[hav(a, b) if a is not b else 0 for b in P] for a in P]
G = [[Geodesic.WGS84.Inverse(a["lat"], a["lon"], b["lat"], b["lon"])["s12"] / 1000 if a is not b else 0 for b in P] for a in P]
E = list(itertools.combinations(range(n), 2)); ix = {e: k for k, e in enumerate(E)}
def comps(sol):
    adj = {i: [] for i in range(n)}
    for i, j in sol: adj[i].append(j); adj[j].append(i)
    vis, cs = set(), []
    for s in range(n):
        if s in vis: continue
        c, pilha = [], [s]; vis.add(s)
        while pilha:
            u = pilha.pop(); c.append(u)
            for v in adj[u]:
                if v not in vis: vis.add(v); pilha.append(v)
        cs.append(c)
    return cs, adj
def resolve(D, proibida=None):
    h = highspy.Highs(); h.setOptionValue("output_flag", False); h.setOptionValue("mip_rel_gap", 0.0); h.setOptionValue("mip_abs_gap", 0.0)
    for i, j in E: h.addVar(0, 0 if (i, j) == proibida else 1); k = ix[i, j]; h.changeColCost(k, D[i][j]); h.changeColIntegrality(k, highspy.HighsVarType.kInteger)
    for v in range(n):
        ks = [ix[e] for e in E if v in e]; h.addRow(2, 2, len(ks), ks, [1.0] * len(ks))
    rodadas = []
    while True:
        h.run(); assert h.getModelStatus() == highspy.HighsModelStatus.kOptimal
        x = h.getSolution().col_value; sol = [e for e in E if x[ix[e]] > .5]; cs, adj = comps(sol)
        rodadas.append(dict(km=h.getInfo().objective_function_value, pedacos=[[P[i]["uf"] for i in c] for c in cs], trechos=[[P[i]["uf"], P[j]["uf"]] for i, j in sol]))
        if len(cs) == 1: break
        for c in cs:
            ks = [ix[e] for e in E if e[0] in c and e[1] in c]; h.addRow(-highspy.kHighsInf, len(c) - 1, len(ks), ks, [1.0] * len(ks))
    r = [0, adj[0][0]]
    while len(r) < n: r.append(next(v for v in adj[r[-1]] if v != r[-2]))
    return h.getInfo().objective_function_value, r, rodadas
comp = lambda r, D: sum(D[r[i]][r[(i + 1) % len(r)]] for i in range(len(r)))
def guloso(s, D):
    r = [s]
    while len(r) < n: u = r[-1]; r.append(min((v for v in range(n) if v not in r), key=lambda v: D[u][v]))
    return r
km, rota, rod = resolve(D); uf = lambda r: [P[i]["uf"] for i in r]
print("ÓTIMO", km, comp(rota, D), uf(rota), "| relaxações", [(round(x["km"], 1), len(x["pedacos"])) for x in rod])
kg, rg, _ = resolve(G); print("ÓTIMO no elipsoide", kg, uf(rg), "mesma volta:", {frozenset(x) for x in zip(rg, rg[1:] + rg[:1])} == {frozenset(x) for x in zip(rota, rota[1:] + rota[:1])})
seg = min((resolve(D, tuple(sorted(e)))[:2] for e in zip(rota, rota[1:] + rota[:1])), key=lambda x: x[0]); print("2ª MELHOR", seg[0], "+", seg[0] - km, "km", uf(seg[1]))
gs = {P[s]["uf"]: (comp(guloso(s, D), D), uf(guloso(s, D))) for s in range(n)}
for k, v in sorted(gs.items(), key=lambda x: x[1][0]): print("guloso", k, round(v[0], 1), f"+{v[0] - km:.0f} km  +{100 * (v[0] / km - 1):.1f}%", " ".join(v[1]))
f = math.factorial(26) // 2; anos = f / 1e9 / (365.25 * 86400); print("voltas", f, "anos a 1 bi/s", anos, "idades do universo", anos / 13.787e9)
json.dump(dict(otimo_km=km, otima=uf(rota), segunda_km=seg[0], relaxacoes=rod, gulosos={k: dict(km=v[0], rota=v[1]) for k, v in gs.items()}), open("dados/rotas.json", "w"), ensure_ascii=False, indent=1)
open("dados/distancias_mm.txt", "w").write(f"{n}\n" + "\n".join(" ".join(str(round(x * 1e6)) for x in l) for l in D))
