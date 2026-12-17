"""Voz das Historinhas: sintetiza cada fala, escolhe o melhor take e mede os tempos por palavra.

Quem chama é scripts/voz.mjs, com o Python de ~/.po-para-todos/voz/mlx (README, "Voz das Historinhas").
Entrada (stdin, JSON): { "saida": dir, "takes": 3, "falas": [{ "id", "texto", "dito", "voz": {...} }], "chave_gemini": "…" }
Saída: <saida>/<id>.wav e, na última linha do stdout, JSON com { id: { duracao, palavras, boca, acerto, ouvido } }.

Motores (voz.motor):
  qwen    Qwen3-TTS, local, em dois passos: --ancoras desenha a voz de cada pessoa a partir da "descricao" e guarda
          um trecho (design-system/audio/vozes/<quem>.wav); cada fala nova parte dessa âncora, e o timbre não muda.
  voxcpm  VoxCPM2, local: parte de uma voz de referência sintética ("referencia") e de um "estilo".
  gemini  Gemini TTS, pela internet: voz pronta ("nome", ex. Charon) e "estilo". Só com chave SEM faturamento.
"""
import base64, difflib, io, json, os, re, sys, time, unicodedata, urllib.error, urllib.request
import numpy as np
import soundfile as sf

SR = 24000
WHISPER = "mlx-community/whisper-large-v3-turbo"
ALVO_DB = -19.0        # nível médio de cada fala; a mixagem final vai a -14 LUFS


def aviso(*a): print(*a, file=sys.stderr, flush=True)

def plano(s):
    if any(c.isdigit() for c in s):      # o Whisper escreve "10"; o roteiro diz "dez"
        from num2words import num2words
        s = re.sub(r"\d+", lambda m: num2words(int(m.group()), lang="pt_BR"), s)
    s = unicodedata.normalize("NFD", s)
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn").lower())

# ---------- síntese ----------
_modelos = {}
def modelo(nome):
    if nome not in _modelos:
        from mlx_audio.tts.utils import load_model
        _modelos.clear(); _modelos[nome] = load_model(nome)
    return _modelos[nome]

def juntar(m, gerados):
    y = np.concatenate([np.array(r.audio).reshape(-1) for r in gerados]).astype(np.float32)
    return y, int(m.sample_rate)

def qwen(texto, v, semente):
    import mlx.core as mx
    # 12,5 tokens = 1 s de áudio: o teto corta o take que dispara e fala sem parar
    m = modelo("mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit"); mx.random.seed(semente)
    return juntar(m, m.generate(text=texto, lang_code="Portuguese", ref_audio=v["ancora"], ref_text=v["ancora_texto"], max_tokens=int(12.5 * (len(texto) / 6 + 3)), temperature=v.get("temperatura", 0.9)))

def desenhar_voz(texto, v, semente):
    import mlx.core as mx
    m = modelo("mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16"); mx.random.seed(semente)
    return juntar(m, m.generate(text=texto, lang_code="Portuguese", instruct=v["descricao"], temperature=0.9))

def voxcpm(texto, v, semente):
    import mlx.core as mx
    m = modelo("mlx-community/VoxCPM2-8bit"); mx.random.seed(semente)
    extra = {}
    if v.get("referencia"): extra["ref_audio"] = os.path.expanduser(v["referencia"])
    pref = f"({v['estilo']})" if v.get("estilo") else ""
    return juntar(m, m.generate(text=pref + texto, **extra))

def cota(msg):
    """Da resposta 429: (descrição do limite diário ou None, segundos a esperar)."""
    try: det = json.loads(msg)["error"].get("details", [])
    except (ValueError, KeyError): return None, 25
    diaria = next((f"{v.get('quotaValue', '?')} pedidos por dia, {v.get('quotaDimensions', {}).get('model', '')}".rstrip(", ") for d in det for v in d.get("violations", []) if "PerDay" in v.get("quotaId", "")), None)
    seg = next((float(d["retryDelay"].rstrip("s")) for d in det if d.get("retryDelay")), 25)
    return diaria, int(min(90, seg + 2))

def gemini(texto, v, semente, chave):
    mod = v.get("modelo", "gemini-3.8-flash-tts")
    parte = {"text": texto}
    if v.get("estilo"): parte["speech_metadata"] = {"style": v["estilo"]}
    corpo = {"contents": [{"parts": [parte]}], "generationConfig": {"responseModalities": ["AUDIO"], "seed": semente,
             "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v["nome"]}}}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{mod}:generateContent",
                                 data=json.dumps(corpo).encode(), headers={"content-type": "application/json", "x-goog-api-key": chave})
    for tentativa in range(6):
        try:
            r = json.load(urllib.request.urlopen(req, timeout=120)); break
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")
            if e.code == 429:
                diaria, espera = cota(msg)
                if diaria: raise SystemExit(f"a cota diária gratuita da voz acabou ({diaria}) — o que já foi gravado está guardado; rode o mesmo comando depois que ela renovar (meia-noite na Califórnia)")
                if tentativa < 5: aviso(f"  cota do minuto cheia; esperando {espera} s…"); time.sleep(espera); continue
            raise SystemExit(f"Gemini respondeu {e.code}: {msg[:300]}")
    d = r["candidates"][0]["content"]["parts"][0]["inlineData"]; bruto = base64.b64decode(d["data"])
    if bruto[:4] == b"RIFF":
        y, sr = sf.read(io.BytesIO(bruto), dtype="float32"); return (y if y.ndim == 1 else y.mean(1)), sr
    return np.frombuffer(bruto, dtype="<i2").astype(np.float32) / 32768, 24000

# ---------- tratamento ----------
def reamostrar(y, sr, para=SR):
    if sr == para: return y
    from scipy.signal import resample_poly
    from math import gcd
    g = gcd(sr, para); return resample_poly(y, para // g, sr // g).astype(np.float32)

def envelope(y, sr, janela=0.02):
    n = int(sr * janela); k = max(1, len(y) // n); return np.sqrt(np.mean(y[:k * n].reshape(k, n) ** 2, axis=1) + 1e-12)

def aparar(y, sr, folga=0.05):
    e = envelope(y, sr); lim = max(e.max() * 10 ** (-38 / 20), 1e-4); i = np.where(e > lim)[0]
    if not len(i): return y
    a = max(0, int((i[0] * 0.02 - folga) * sr)); b = min(len(y), int(((i[-1] + 1) * 0.02 + folga + 0.04) * sr)); y = y[a:b].copy()
    f = int(0.008 * sr); y[:f] *= np.linspace(0, 1, f); y[-f * 3:] *= np.linspace(1, 0, f * 3); return y

def encurtar_silencios(y, sr, maximo=0.32):
    """Silêncio interno maior que `maximo` vira `maximo`: mantém o ritmo de vídeo curto."""
    e = envelope(y, sr); mudo = e < max(e.max() * 10 ** (-36 / 20), 1e-4); n = int(sr * 0.02); manter, corrida = [], 0
    for i, m in enumerate(mudo):
        corrida = corrida + 1 if m else 0
        if corrida * 0.02 <= maximo: manter.append(y[i * n:(i + 1) * n])
    manter.append(y[len(mudo) * n:]); return np.concatenate(manter)

def nivelar(y, sr):
    e = envelope(y, sr, 0.05); ativo = e[e > e.max() * 0.1]; db = 20 * np.log10(np.sqrt(np.mean(ativo ** 2)) + 1e-9)
    y = y * 10 ** ((ALVO_DB - db) / 20); p = np.abs(y).max(); return y * (0.89 / p) if p > 0.89 else y

def acelerar(y, sr, fator):
    if abs(fator - 1) < 0.03: return y
    import subprocess
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", f"atempo={fator:.3f}", "-f", "f32le", "-"], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()

def tom(y, sr):
    """Tom médio (Hz) e variação (semitons): a variação é o que separa voz animada de voz lida."""
    import librosa
    f, _, _ = librosa.pyin(reamostrar(y, sr, 16000), fmin=65, fmax=500, sr=16000); f = f[~np.isnan(f)]
    return (float(np.median(f)), float(np.std(12 * np.log2(f / np.median(f))))) if len(f) > 5 else (0.0, 0.0)

# ---------- escuta e alinhamento ----------
def ouvir(y, dica):
    import mlx_whisper
    r = mlx_whisper.transcribe(reamostrar(y, SR, 16000), path_or_hf_repo=WHISPER, language="pt", word_timestamps=True, condition_on_previous_text=False)
    return [{"texto": w["word"].strip(), "t0": float(w["start"]), "t1": float(w["end"])} for s in r["segments"] for w in s.get("words", [])]

def acerto(texto, ouvidas):
    return difflib.SequenceMatcher(None, "".join(plano(p) for p in texto.split()), "".join(plano(w["texto"]) for w in ouvidas), autojunk=False).ratio()

def capricho(texto, ouvidas):
    """Desempate: pergunta que soa pergunta, exclamação viva e acento no lugar ("ônibus", não "onibus")."""
    dito = " ".join(w["texto"] for w in ouvidas); pal = lambda t: re.findall(r"\w+", t.lower()); a, b = pal(texto), set(pal(dito))
    n = 0.06 * sum(p in b for p in a) / max(1, len(a))
    if texto.rstrip().endswith("?"): n += 0.06 if dito.rstrip().endswith("?") else 0
    elif texto.rstrip().endswith("!"): n += 0.03 if dito.rstrip().endswith("!") else 0
    elif dito.rstrip().endswith("?"): n -= 0.06
    return n

def alinhar(texto, ouvidas, dur):
    """Tempos das palavras escritas, casando letra a letra com o que o Whisper ouviu."""
    palavras = [p for p in texto.split() if plano(p)]
    letras_o, t_o = "", []
    for w in ouvidas:
        s = plano(w["texto"])
        for i in range(len(s)): t_o.append(w["t0"] + (w["t1"] - w["t0"]) * i / len(s))
        letras_o += s
    letras_e = "".join(plano(p) for p in palavras); pontos = [(0, 0.0)]
    for b in difflib.SequenceMatcher(None, letras_e, letras_o, autojunk=False).get_matching_blocks():
        for k in range(b.size): pontos.append((b.a + k, t_o[b.b + k]))
    pontos.append((len(letras_e), ouvidas[-1]["t1"] if ouvidas else dur)); pontos.sort()
    xs = np.array([p[0] for p in pontos], float); ts = np.maximum.accumulate(np.array([p[1] for p in pontos])); saida, n = [], 0
    for p in palavras:
        a = float(np.interp(n, xs, ts)); n += len(plano(p)); saida.append([p, a, float(np.interp(n, xs, ts))])
    for i, s in enumerate(saida):
        if i + 1 < len(saida): s[2] = min(max(s[2], s[1] + 0.06), max(saida[i + 1][1], s[1] + 0.06))
        else: s[2] = max(min(s[2], dur), s[1] + 0.06)
    return [{"texto": a, "t0": round(b, 3), "t1": round(c, 3)} for a, b, c in saida]

def boca(y, sr):
    e = envelope(y, sr, 1 / 30); e = e / (np.percentile(e, 95) + 1e-9); return [round(float(x), 2) for x in np.clip((e - 0.08) * 1.1, 0, 1)]

def ancoras(ped):
    """Desenha candidatos de voz para cada pessoa e fica com o que acerta o texto, o tom pedido e tem mais entonação."""
    for a in ped["ancoras"]:
        cands = []
        for k in range(ped["candidatos"]):
            y, sr = desenhar_voz(a["ancora_texto"], a, a.get("semente", 7) + 13 * k)
            cands.append(nivelar(encurtar_silencios(aparar(reamostrar(y, sr), SR), SR), SR))
        melhor = None
        for k, y in enumerate(cands):
            ws = ouvir(y, ""); ac = acerto(a["ancora_texto"], ws); f0, var = tom(y, SR); cps = len(a["ancora_texto"]) / (len(y) / SR)
            nota = 3 * ac - 2.2 * abs(np.log2(max(f0, 1) / a["tom"])) + 0.09 * min(var, 7) + 0.05 * min(cps, 17)
            aviso(f"  {a['quem']} candidato {k + 1}: {f0:.0f} Hz (pedido {a['tom']}), variação {var:.1f} st, {cps:.1f} letras/s, acerto {ac:.0%}, nota {nota:.2f}")
            sf.write(os.path.join(ped["provas"], f"{a['quem']}-{k + 1}.wav"), y, SR)
            if melhor is None or nota > melhor[0]: melhor = (nota, y, k + 1)
        sf.write(a["ancora"], melhor[1], SR, subtype="PCM_16"); aviso(f"→ {a['quem']}: candidato {melhor[2]}")
    print("{}")

def tratar(y, v, texto):
    y = encurtar_silencios(aparar(y, SR), SR); cps = len(texto) / (len(y) / SR)
    return nivelar(acelerar(y, SR, min(1.15, max(1.0, v.get("ritmo", 15) / cps))), SR)

def repartir(y, textos):
    """Corta uma gravação com várias falas seguidas: acha as palavras com o Whisper e corta no meio do silêncio entre elas."""
    ws = ouvir(y, ""); dur = len(y) / SR; ps = alinhar(" ".join(textos), ws, dur); e = envelope(y, SR, 0.01); cortes, n = [0.0], 0
    for t in textos[:-1]:
        n += len([p for p in t.split() if plano(p)]); a, b = ps[n - 1]["t0"], ps[n]["t1"]
        i, j = int(a / 0.01), max(int(a / 0.01) + 2, int(b / 0.01)); mudo = e[i:j] < max(e.max() * 10 ** (-34 / 20), 1e-4)
        melhor, ini = (0, i + (j - i) // 2), None        # o maior silêncio entre o fim de uma fala e o começo da outra
        for k in range(len(mudo) + 1):
            if k < len(mudo) and mudo[k]: ini = k if ini is None else ini
            elif ini is not None: melhor = max(melhor, (k - ini, i + (k + ini) // 2)); ini = None
        cortes.append(melhor[1] * 0.01)
    cortes.append(dur); return [y[int(a * SR):int(b * SR)] for a, b in zip(cortes, cortes[1:])]

def gemini_em_bloco(falas, chave, sintetizar=None, pronta=lambda f, r: None):
    """Um pedido por pessoa, com todas as falas dela: gasta pouca cota e a voz sai igual do começo ao fim."""
    sintetizar = sintetizar or gemini; saida, grupos = {}, {}
    for f in falas: grupos.setdefault(json.dumps(f["voz"], sort_keys=True), []).append(f)
    for g in grupos.values():
        v = g[0]["voz"]; pendentes = g
        for k in range(2):                               # 2ª rodada só com o que saiu errado
            y, sr = sintetizar("\n\n".join(f["dito"] for f in pendentes), v, v.get("semente", 7) + 101 * k, chave); y = reamostrar(y, sr); ruins = []
            for f, p in zip(pendentes, repartir(y, [f["dito"] for f in pendentes]) if len(pendentes) > 1 else [y]):
                p = tratar(p, v, f["dito"]); ws = ouvir(p, ""); ac = max(acerto(f["dito"], ws), acerto(f["texto"], ws))
                aviso(f"  {f['id']} rodada {k + 1}: {len(p) / SR:.1f} s, acerto {ac:.0%} — «{' '.join(w['texto'] for w in ws)}»")
                if f["id"] not in saida or ac > saida[f["id"]][2]: saida[f["id"]] = (p, ws, ac)
                if ac < 0.9: ruins.append(f)
            if not ruins: break
            pendentes = ruins
            for f in g: pronta(f, saida[f["id"]])        # guarda já: se a cota acabar na 2ª rodada, a 1ª não se perde
        for f in g: pronta(f, saida[f["id"]])
    return saida

def main():
    ped = json.load(sys.stdin)
    if "ancoras" in ped: os.makedirs(ped["provas"], exist_ok=True); return ancoras(ped)
    os.makedirs(ped["saida"], exist_ok=True); fim = {}
    def guardar(f, y, ws, ac):
        """Um WAV e um JSON por fala, na hora: se a síntese parar no meio, voz.mjs aproveita o que saiu."""
        sf.write(os.path.join(ped["saida"], f["id"] + ".wav"), y, SR, subtype="PCM_16")
        fim[f["id"]] = {"duracao": round(len(y) / SR, 3), "palavras": alinhar(f["texto"], ws, len(y) / SR), "boca": boca(y, SR), "acerto": round(ac, 3), "ouvido": " ".join(w["texto"] for w in ws)}
        with open(os.path.join(ped["saida"], f["id"] + ".json"), "w") as arq: json.dump(fim[f["id"]], arq, ensure_ascii=False)
    nuvem = [f for f in ped["falas"] if f["voz"]["motor"] == "gemini"]
    if nuvem:
        gemini_em_bloco(nuvem, ped["chave_gemini"], pronta=lambda f, r: guardar(f, *r))
    for f in sorted([f for f in ped["falas"] if f["voz"]["motor"] != "gemini"], key=lambda f: f["voz"]["motor"]):
        v, melhor = f["voz"], None
        for k in range(ped.get("takes", 3)):
            semente = v.get("semente", 7) + k * 101
            y, sr = {"qwen": qwen, "voxcpm": voxcpm}[v["motor"]](f["dito"], v, semente)
            y = encurtar_silencios(aparar(reamostrar(y, sr), SR), SR)
            # ritmo: aproxima do alvo da pessoa (letras por segundo), sem passar de 1,28×
            y = nivelar(acelerar(y, SR, min(1.28, max(1.0, v.get("ritmo", 15) / (len(f["dito"]) / (len(y) / SR))))), SR)
            ws = ouvir(y, f["dito"]); d = len(y) / SR; ac = max(acerto(f["dito"], ws), acerto(f["texto"], ws)); esperado = len(f["dito"]) / v.get("ritmo", 15) + 0.15; f0, var = tom(y, SR)
            nota = ac + capricho(f["texto"], ws) - 0.12 * max(0, d / esperado - 1.25) - 0.12 * max(0, 0.7 - d / esperado) + 0.012 * min(var, 6) - (0.25 * max(0, abs(np.log2(max(f0, 1) / v["tom"])) - 0.3) if v.get("tom") else 0)
            aviso(f"  {f['id']} take {k + 1}: {d:.1f} s (esperado {esperado:.1f}), {f0:.0f} Hz ±{var:.1f} st, acerto {ac:.0%} — «{' '.join(w['texto'] for w in ws)}»")
            if melhor is None or nota > melhor[0]: melhor = (nota, y, ws, ac)
        guardar(f, *melhor[1:])
    print(json.dumps(fim, ensure_ascii=False))

if __name__ == "__main__": main()
