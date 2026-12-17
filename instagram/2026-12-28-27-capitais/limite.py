# O "limite" do vídeo: quanto roda, no mínimo, qualquer volta que ligue Rio Branco direto a Salvador (o salto do guloso).
# Só relaxação linear (trechos podem ser fracionados) com eliminação de subrotas: é um piso, sem testar volta nenhuma.
# uv run --with highspy limite.py
import json, math, itertools, time, highspy
P = json.load(open("dados/capitais.json")); n = len(P); uf = [p["uf"] for p in P]
L = open("dados/distancias_mm.txt").read().split("\n")[1:]; D = [[int(x) / 1e6 for x in l.split()] for l in L if l]
E = list(itertools.combinations(range(n), 2)); ix = {e: k for k, e in enumerate(E)}
def corte_min(x):   # Stoer-Wagner: o corte mais fraco; abaixo de 2, é subrota
    w = [[0.0] * n for _ in range(n)]
    for (i, j), v in zip(E, x): w[i][j] = w[j][i] = v
    grupos = [[i] for i in range(n)]; vivos = list(range(n)); melhor = (9, [])
    while len(vivos) > 1:
        peso = {v: 0.0 for v in vivos}; ordem = []
        while peso:
            u = max(peso, key=peso.get); ordem.append((u, peso.pop(u)))
            for v in peso: peso[v] += w[u][v]
        t, pt = ordem[-1]; s = ordem[-2][0]
        if pt < melhor[0]: melhor = (pt, list(grupos[t]))
        grupos[s] += grupos[t]; vivos.remove(t)
        for v in vivos: w[s][v] += w[t][v]; w[v][s] = w[s][v]
    return melhor
def limite(fixa=None, inteiro=False):
    h = highspy.Highs(); h.setOptionValue("output_flag", False); h.setOptionValue("mip_rel_gap", 0.0)
    for e in E:
        h.addVar(1 if e == fixa else 0, 1); h.changeColCost(ix[e], D[e[0]][e[1]])
        if inteiro: h.changeColIntegrality(ix[e], highspy.HighsVarType.kInteger)
    for v in range(n): ks = [ix[e] for e in E if v in e]; h.addRow(2, 2, len(ks), ks, [1.0] * len(ks))
    c = 0
    while True:
        h.run(); x = h.getSolution().col_value; v, S = corte_min(x)
        if v > 2 - 1e-7: return h.getInfo().objective_function_value, c, [(uf[E[k][0]], uf[E[k][1]], round(q, 3)) for k, q in enumerate(x) if q > 1e-6]
        ks = [ix[e] for e in E if (e[0] in S) != (e[1] in S)]; h.addRow(2, highspy.kHighsInf, len(ks), ks, [1.0] * len(ks)); c += 1
ac, ba = sorted((uf.index("AC"), uf.index("BA")))
t = time.perf_counter(); o = limite(inteiro=True); t = time.perf_counter() - t
print(f"ótimo {o[0]:.2f} km em {t:.3f} s ({o[1]} cortes)")
z = limite(); print("piso geral (relaxação):", z[0], z[1], "cortes")
p = limite((ac, ba)); print("AC-BA em linha reta:", D[ac][ba]); print("piso com AC-BA:", p[0], p[1], "cortes", p[2])
i = limite((ac, ba), True); print("melhor volta com AC-BA:", i[0])
f = math.factorial(25); print("voltas com AC-BA:", f, "=", f / (math.factorial(26) / 2), "do total")
json.dump(dict(segundos=t, piso_geral=z[0], piso_acba=p[0], melhor_acba=i[0], acba_km=D[ac][ba], trechos_acba=[q[:2] for q in i[2]]), open("dados/limite.json", "w"), indent=1)
for a,b in zip(["RJ","MG","ES","SP","PR","SC","RS","MS","MT","GO","DF","TO","PI","MA","PA","AP","AM","RR","RO","AC","BA","SE","AL","PE","PB","RN","CE"],["MG","ES","SP","PR","SC","RS","MS","MT","GO","DF","TO","PI","MA","PA","AP","AM","RR","RO","AC","BA","SE","AL","PE","PB","RN","CE","RJ"]): print(a,b,round(D[uf.index(a)][uf.index(b)]),end=" | ")
