# Monta as texturas do mapa (só para refazer; os resultados já estão em mapa/). Argumento: pasta com os arquivos baixados.
# Luzes: NASA Earth Observatory / GIBS, VIIRS Black Marble 2016 (domínio público). Relevo: Terrain Tiles (AWS/Mapzen: SRTM, GMTED2010, ETOPO1).
# Contornos: Natural Earth 1:10m (domínio público). uv run --with pillow --with numpy --with scipy --with shapely preparar_mapa.py <pasta>
import sys, json, math, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
from shapely.geometry import shape, mapping
from shapely.ops import unary_union, linemerge
Image.MAX_IMAGE_PIXELS = None
S = sys.argv[1]; O0, O1, S0, S1 = -76, -32, -36, 8
so_luz = lambda a: np.clip((a[..., 0].astype(float) - 52) / 190, 0, 1) ** .9
L = np.zeros((8192, 8192))
for x in (0, 1):
    for y in (0, 1):
        L[(1 - y) * 4096:(2 - y) * 4096, x * 4096:(x + 1) * 4096] = so_luz(np.array(Image.open(f"{S}/bm_{x}_{y}.png").convert("RGB")))
Image.fromarray((L * 255).astype("uint8")).save("mapa/luzes.jpg", quality=84)
g = np.array(Image.open(f"{S}/bm_globo.png").convert("RGB")); terra = np.clip(gaussian_filter(g.astype(float).sum(2), .6) / 110, 0, 1)
Image.fromarray(np.dstack([so_luz(g) * 255, terra * 255, 0 * terra]).astype("uint8")).save("mapa/globo.jpg", quality=88)
# relevo
T = np.zeros((10 * 256, 9 * 256))
for x in range(18, 27):
    for y in range(30, 40):
        a = np.array(Image.open(f"{S}/ter/{x}_{y}.png").convert("RGB")).astype(float); T[(y - 30) * 256:(y - 29) * 256, (x - 18) * 256:(x - 17) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
N = 2560; lon = np.linspace(O0, O1, N, endpoint=False) + 22 / N; lat = np.linspace(S1, S0, N, endpoint=False) - 22 / N
X = (lon + 180) / 360 * 64 * 256 - 18 * 256 - .5; r = np.radians(lat); Y = (1 - np.arcsinh(np.tan(r)) / math.pi) / 2 * 64 * 256 - 30 * 256 - .5
H = map_coordinates(T, np.meshgrid(Y, X, indexing="ij"), order=1, mode="nearest"); H = gaussian_filter(np.maximum(H, 0), .7)
km = 111.2 * 44 / N; gy, gx = np.gradient(H / 1000, km); gx = gx / np.cos(r)[:, None]; k = 26
Image.fromarray(np.clip(np.dstack([128 - gx * k * 90 / 10, 128 + gy * k * 90 / 10, 255 * np.sqrt(np.clip(H / 5200, 0, 1))]), 0, 255).astype("uint8")).save("mapa/relevo.jpg", quality=90, subsampling=0)
# contornos
F = [f for f in json.load(open(f"{S}/ne_10m_admin_1_states_provinces.json"))["features"] if f["properties"]["admin"] == "Brazil"]
G = [shape(f["geometry"]) for f in F]; print(len(G), "unidades")
# estados com fronteira compartilhada: simplifica a rede de linhas, não cada polígono
br = unary_union([q.buffer(.004) for q in G]); br = br.simplify(.012); div = linemerge(unary_union([q.boundary for q in G])).intersection(br.buffer(-.05)); div = linemerge(div).simplify(.012)
partes = lambda z: list(z.geoms) if hasattr(z, "geoms") else [z]
c = lambda q: [[round(a, 3), round(b, 3)] for a, b in q.coords]
json.dump(dict(brasil=[c(p.exterior) for p in partes(br) if p.area > .02 and p.bounds[0] > -76 and p.bounds[2] < -33.5], divisas=[c(l) for l in partes(div) if l.length > .05]), open("mapa/contornos.json", "w"), separators=(",", ":"))
