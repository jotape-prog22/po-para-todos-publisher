# Laranjas de Kepler: gera os quadros 3D do reel (Blender 5.3).
#
#   blender -b -P laranjas.py -- <trecho|todos> [--ver 1,40,90] [--escala 50] [--amostras 16] [--saida pasta] [--rapido]
#
# Cada trecho sai em quadros/<trecho>/0001.jpg… e quadros já prontos são pulados (apague a pasta para refazer).
# Os instantes que o cena.mjs usa para casar imagem e fala ficam em marcos.json (gravado por este script).
import bpy, bmesh, sys, os, json, math, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils import noise as mnoise

AQUI = os.path.dirname(os.path.abspath(__file__))
FPS = 30
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["todos"]
def opcao(nome, padrao=None):
    return args[args.index(nome) + 1] if nome in args else padrao
VER = [int(x) for x in opcao("--ver", "").split(",") if x]
ESCALA = int(opcao("--escala", 67))
AMOSTRAS = int(opcao("--amostras", 20))
SAIDA = opcao("--saida", os.path.join(AQUI, "quadros"))
RAPIDO = "--rapido" in args     # amostras no mínimo, só para conferir enquadramento e tempo

VERDE, MARINHO = "#51AA04", "#0E2841"
def cor(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
sua = lambda x: max(0, min(1, x)) ** 2 * (3 - 2 * max(0, min(1, x)))
def prog(x, a, b): return max(0.0, min(1.0, (x - a) / (b - a)))
def sai3(x): return 1 - (1 - x) ** 3
def ent3(x): return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def mola(t, f=2.2, a=.45):
    return 0 if t <= 0 else 1 - math.exp(-a * math.tau * f * t) * math.cos(math.tau * f * math.sqrt(1 - a * a) * t)
def mistura(a, b, k): return a + (b - a) * k

# ---------- nós ----------
class Nos:
    """Açúcar para montar materiais: n.m('MULTIPLY', a, b) devolve o soquete de saída."""
    def __init__(s, nome):
        s.mat = bpy.data.materials.new(nome); s.mat.use_nodes = True
        s.t = s.mat.node_tree; s.t.nodes.clear()
        s.saida = s.t.nodes.new("ShaderNodeOutputMaterial")
    def liga(s, soq, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, soq)
        elif v is not None: soq.default_value = v
    def no(s, tipo, ent=None, **props):
        n = s.t.nodes.new(tipo)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (ent or {}).items(): s.liga(n.inputs[k], v)
        return n
    def m(s, op, a, b=None, c=None, limita=False):
        n = s.t.nodes.new("ShaderNodeMath"); n.operation = op; n.use_clamp = limita
        for i, v in enumerate((a, b, c)):
            if v is not None: s.liga(n.inputs[i], v)
        return n.outputs[0]
    def passo(s, v, a, b):   # smoothstep
        return s.no("ShaderNodeMapRange", {"Value": v, "From Min": a, "From Max": b}, interpolation_type="SMOOTHSTEP").outputs[0]
    def mix(s, f, a, b):
        n = s.no("ShaderNodeMix", data_type="RGBA"); s.liga(n.inputs[0], f); s.liga(n.inputs[6], a); s.liga(n.inputs[7], b); return n.outputs[2]
    def ruido(s, vet, escala, det=2, rug=.5):
        return s.no("ShaderNodeTexNoise", {"Vector": vet, "Scale": escala, "Detail": det, "Roughness": rug}).outputs[0]
    def fim(s, sh): s.t.links.new(sh, s.saida.inputs[0]); return s.mat

def mat_casca(nome="casca", base=None, simples=False, cabo=True):
    n = Nos(nome)
    p = n.no("ShaderNodeTexCoord").outputs["Object"]
    sorte = n.no("ShaderNodeObjectInfo").outputs["Random"]
    pos = n.no("ShaderNodeVectorMath", {0: p, 1: None}, operation="ADD")
    comb = n.no("ShaderNodeCombineXYZ", {"X": n.m("MULTIPLY", sorte, 37.0), "Y": n.m("MULTIPLY", sorte, 91.0), "Z": 0.0})
    n.t.links.new(comb.outputs[0], pos.inputs[1]); q = pos.outputs[0]
    c1, c2, c3 = base or (cor("#FF6C00"), cor("#EE4600"), cor("#FF8E08"))
    manchas = n.ruido(q, 1.3, 3)
    c = n.mix(n.passo(manchas, .35, .7), c1, c2)
    c = n.mix(n.m("MULTIPLY", sorte, .55), c, c3)
    if simples:
        b = n.no("ShaderNodeBsdfPrincipled", {"Base Color": c, "Roughness": .42})
        return n.fim(b.outputs[0])
    z = n.no("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    if cabo: c = n.mix(n.m("MULTIPLY", n.passo(z, .9, .995), .55), c, cor("#B9A52A"))   # perto do cabinho, esverdeia
    poro = n.no("ShaderNodeTexVoronoi", {"Vector": q, "Scale": 21.0, "Smoothness": .35, "Randomness": .9}, feature="SMOOTH_F1").outputs["Distance"]
    furo = n.m("SUBTRACT", 1.0, n.passo(poro, .05, .42))
    onda = n.ruido(q, 5.0, 3)
    alt = n.m("ADD", n.m("MULTIPLY", furo, -.011), n.m("MULTIPLY", onda, .03))
    bump = n.no("ShaderNodeBump", {"Height": alt, "Strength": .55, "Distance": 1.0}).outputs[0]
    c = n.mix(n.m("MULTIPLY", furo, .22), c, cor("#D94A00"))
    b = n.no("ShaderNodeBsdfPrincipled", {
        "Base Color": c, "Roughness": n.m("ADD", .30, n.m("MULTIPLY", onda, .18)), "Normal": bump, "IOR": 1.45,
        "Subsurface Weight": .18, "Subsurface Radius": (.22, .07, .02), "Subsurface Scale": .35,
        "Coat Weight": .25, "Coat Roughness": .16})
    return n.fim(b.outputs[0])

def mat_polpa(nome="polpa"):
    """Textura sólida do miolo: qualquer corte mostra o que haveria ali (gomos, películas, parte branca, casca)."""
    n = Nos(nome)
    p = n.no("ShaderNodeTexCoord").outputs["Object"]
    sorte = n.no("ShaderNodeObjectInfo").outputs["Random"]
    x, y, z = n.no("ShaderNodeSeparateXYZ", {0: p}).outputs
    rho = n.m("SQRT", n.m("ADD", n.m("MULTIPLY", x, x), n.m("MULTIPLY", y, y)))
    r = n.no("ShaderNodeVectorMath", {0: p}, operation="LENGTH").outputs["Value"]
    ond = n.m("MULTIPLY", n.m("SUBTRACT", n.ruido(p, 2.2, 2), .5), .09)
    G = 10
    ang = n.m("ADD", n.m("DIVIDE", n.m("ARCTAN2", y, x), math.tau / G), n.m("ADD", ond, 50.0))
    fr = n.m("ABSOLUTE", n.m("SUBTRACT", n.m("FRACT", ang), .5))            # .5 na película, 0 no meio do gomo
    dm = n.m("MULTIPLY", n.m("MULTIPLY", n.m("SUBTRACT", .5, fr), math.tau / G), rho)   # distância à película
    db = n.m("SUBTRACT", .885, r)                                           # distância à parte branca
    dc = n.m("SUBTRACT", rho, .085)                                         # distância ao miolo
    d = n.m("SMOOTH_MIN", n.m("SMOOTH_MIN", dm, db, .07), dc, .07)
    gomo = n.passo(d, .004, .024)
    est = n.no("ShaderNodeCombineXYZ", {"X": n.m("MULTIPLY", ang, 7.0), "Y": n.m("MULTIPLY", rho, 3.2), "Z": n.m("MULTIPLY", z, 4.0)}).outputs[0]
    ves = n.no("ShaderNodeTexVoronoi", {"Vector": est, "Scale": 2.6}, feature="F1").outputs["Distance"]
    fib = n.ruido(est, 4.0, 4, .6)
    tom = n.m("ADD", n.m("MULTIPLY", ves, .7), n.m("MULTIPLY", fib, .5), limita=True)
    polpa = n.mix(tom, cor("#FF8A00"), cor("#F04E00"))
    polpa = n.mix(n.m("MULTIPLY", n.passo(d, .10, .0), .5), polpa, cor("#FFB23A"))
    branco = cor("#FFE9C4")
    c = n.mix(gomo, branco, polpa)
    c = n.mix(n.passo(r, .945, .965), c, cor("#FF7A00"))
    alt = n.m("ADD", n.m("MULTIPLY", gomo, .02), n.m("MULTIPLY", tom, .03))
    bump = n.no("ShaderNodeBump", {"Height": alt, "Strength": .55, "Distance": 1.0}).outputs[0]
    rug = n.m("SUBTRACT", .55, n.m("MULTIPLY", gomo, .33))
    b = n.no("ShaderNodeBsdfPrincipled", {"Base Color": c, "Roughness": rug, "Normal": bump,
        "Subsurface Weight": .22, "Subsurface Radius": (.25, .09, .03), "Subsurface Scale": .3, "Coat Weight": n.m("MULTIPLY", gomo, .4), "Coat Roughness": .12})
    return n.fim(b.outputs[0])

def mat_liso(nome, c, rug=.5, metal=0, transm=0, emis=0, coat=0, alfa=1, ior=1.45):
    n = Nos(nome)
    b = n.no("ShaderNodeBsdfPrincipled", {"Base Color": c, "Roughness": rug, "Metallic": metal, "Transmission Weight": transm, "Coat Weight": coat, "Alpha": alfa, "IOR": ior})
    if emis: n.liga(b.inputs["Emission Color"], c); n.liga(b.inputs["Emission Strength"], emis)
    return n.fim(b.outputs[0])

# ---------- malhas ----------
def malha_esfera(nome, sub=5, r=1.0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:   # a depressão do cabinho
        d = math.hypot(v.co.x, v.co.y)
        if v.co.z > 0 and d < .3: v.co.z -= .035 * (1 - sua(d / .3)) * r
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return me

def malha_cabinho():
    bm = bmesh.new()
    N = 10
    c = bm.verts.new((0, 0, .985))
    anel = []
    for i in range(N):
        a = i * math.tau / N; r = .085 if i % 2 else .05
        anel.append(bm.verts.new((r * math.cos(a), r * math.sin(a), .972)))
    for i in range(N): bm.faces.new((c, anel[i], anel[(i + 1) % N]))
    me = bpy.data.meshes.new("cabinho"); bm.to_mesh(me); bm.free(); return me

def objeto(nome, me, mat=None, col=None):
    o = bpy.data.objects.new(nome, me); (col or bpy.context.scene.collection).objects.link(o)
    if mat: 
        if not me.materials: me.materials.append(mat)
    return o

class Estudio:
    """Cena limpa, com materiais, luz e câmera. Uma por trecho."""
    def __init__(s, fundo="#06264E", chao=True, f_stop=2.8, lente=50, chave=1.0):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s.cena = bpy.context.scene; c = s.cena
        s.casca, s.polpa = mat_casca(), mat_polpa()
        s.verde_cabo = mat_liso("cabo", cor("#5C6B22"), .7)
        s.esfera = malha_esfera("laranja", 5); s.esfera.materials.append(s.casca)
        s.cabinho = malha_cabinho(); s.cabinho.materials.append(s.verde_cabo)
        c.render.fps = FPS
        c.render.resolution_x, c.render.resolution_y, c.render.resolution_percentage = 1080, 1920, ESCALA
        c.render.image_settings.file_format = "JPEG"; c.render.image_settings.quality = 93
        c.render.use_motion_blur = True; c.render.motion_blur_shutter = .45
        c.render.engine = "BLENDER_EEVEE"; ev = c.eevee
        ev.taa_render_samples = 8 if RAPIDO else AMOSTRAS; c.render.use_motion_blur = not RAPIDO
        ev.use_raytracing = False
        ev.use_fast_gi = False
        ev.shadow_ray_count = 1; ev.shadow_step_count = 6; ev.use_shadow_jitter_viewport = False
        ev.use_bokeh_jittered = False; ev.bokeh_max_size = 100; ev.motion_blur_steps = 1
        c.render.use_persistent_data = True
        c.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in [i.identifier for i in type(c.view_settings).bl_rna.properties["view_transform"].enum_items] else "AgX"
        w = bpy.data.worlds.new("mundo"); c.world = w; w.use_nodes = True
        s.mundo = w.node_tree.nodes["Background"]; s.mundo.inputs[1].default_value = .42
        # ambiente: azul em cima e quente embaixo, como se uma laranja rebatesse luz na outra
        t = w.node_tree; z = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(t.nodes.new("ShaderNodeTexCoord").outputs["Generated"], z.inputs[0])
        f = t.nodes.new("ShaderNodeMapRange"); f.inputs[1].default_value = -.7; f.inputs[2].default_value = .6; t.links.new(z.outputs[2], f.inputs[0])
        mx = t.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = cor("#D0520A"); mx.inputs[7].default_value = cor("#2A5C90"); t.links.new(f.outputs[0], mx.inputs[0]); t.links.new(mx.outputs[2], s.mundo.inputs[0])
        c.view_settings.exposure = .1
        cam = bpy.data.cameras.new("cam"); s.cam = objeto("cam", cam); c.camera = s.cam
        cam.lens = lente; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36
        cam.dof.use_dof = True; cam.dof.aperture_fstop = f_stop; cam.clip_end = 4000
        s.luzes = []
        s.forca = chave
        if chao:
            s.fundo_infinito(fundo)

    def fundo_infinito(s, c, z=0, rug=.68, perto=16, longe=62):
        """Chão sem fim: some na cor do fundo com a distância do centro, sem linha de horizonte."""
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=2000); me = bpy.data.meshes.new("fundo"); bm.to_mesh(me); bm.free()
        n = Nos("fundo"); ar = cor("#081B33")
        raio = n.no("ShaderNodeVectorMath", {0: n.no("ShaderNodeTexCoord").outputs["Object"]}, operation="LENGTH").outputs["Value"]
        b = n.no("ShaderNodeBsdfPrincipled", {"Base Color": cor(c), "Roughness": rug}).outputs[0]
        s.mat_fundo = n.fim(n.no("ShaderNodeMixShader", {0: n.passo(raio, perto, longe), 1: b, 2: n.no("ShaderNodeEmission", {"Color": ar}).outputs[0]}).outputs[0])
        s.fundo = objeto("fundo", me, s.mat_fundo); s.fundo.location.z = z; s.fundo.visible_shadow = False   # chão gigante fazendo sombra nele mesmo dá manchas no EEVEE
        w = s.cena.world.node_tree; lp = w.nodes.new("ShaderNodeLightPath"); bg2 = w.nodes.new("ShaderNodeBackground"); bg2.inputs[0].default_value = ar
        mx = w.nodes.new("ShaderNodeMixShader"); out = next(x for x in w.nodes if x.type == "OUTPUT_WORLD")
        w.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); w.links.new(s.mundo.outputs[0], mx.inputs[1]); w.links.new(bg2.outputs[0], mx.inputs[2]); w.links.new(mx.outputs[0], out.inputs[0])
        return s.fundo

    def luz(s, pos, alvo, tam, w, c="#FFFFFF", tam_y=None):
        l = bpy.data.lights.new("luz", "AREA"); l.shape = "RECTANGLE"; l.size = tam; l.size_y = tam_y or tam
        l.energy = w * s.forca; l.color = cor(c)[:3]
        o = objeto("luz", l); o.location = pos; o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); s.luzes.append(o); return o

    def luzes_estudio(s, e=1.0, alvo=(0, 0, 2)):
        a = Vector(alvo)
        s.luz(a + Vector((-7, -5, 11)) * e, alvo, 8 * e, 2300 * e * e, "#FFF1DC")            # principal, quente
        s.luz(a + Vector((9, 5, 6)) * e, alvo, 3 * e, 1500 * e * e, "#BFE0FF", 9 * e)        # contraluz fria
        s.luz(a + Vector((-8, 8, 4)) * e, alvo, 3 * e, 900 * e * e, "#FFC48A", 8 * e)        # recorte quente
        s.luz(a + Vector((5, -12, 3)) * e, alvo, 7 * e, 260 * e * e, "#DDEBFF")              # preenchimento

    def laranja(s, pos=(0, 0, 0), r=1.0, rot=None, cabinho=True, nome="laranja"):
        o = objeto(nome, s.esfera); o.location = pos; o.scale = (r,) * 3
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = rot or giro(len(bpy.data.objects))
        if cabinho:
            k = objeto("cabinho", s.cabinho); k.parent = o
        return o

    def camera(s, pos, alvo, foco=None, lente=None, giro_z=0.0, cima=(0, 0, 1)):
        s.cam.location = pos
        zc = (Vector(pos) - Vector(alvo)).normalized(); xc = Vector(cima).cross(zc).normalized(); yc = zc.cross(xc)
        q = Matrix((xc, yc, zc)).transposed().to_quaternion()
        s.cam.rotation_mode = "QUATERNION"; s.cam.rotation_quaternion = q @ Quaternion((0, 0, 1), giro_z)
        s.cam.data.dof.focus_distance = foco if foco is not None else (Vector(alvo) - Vector(pos)).length
        if lente: s.cam.data.lens = lente

def giro(semente):
    g = np.random.default_rng(semente + 11); q = g.normal(size=4); q /= np.linalg.norm(q); return Quaternion(q)

def chave_camera(est, f, *a, **k):
    est.camera(*a, **k); c = est.cam
    q = c.rotation_quaternion.copy()
    if getattr(est, "_q", None) and est._q.dot(q) < 0: c.rotation_quaternion = -q
    est._q = c.rotation_quaternion.copy()
    for p in ("location", "rotation_quaternion"): c.keyframe_insert(p, frame=f)
    c.data.dof.keyframe_insert("focus_distance", frame=f); c.data.keyframe_insert("lens", frame=f)

def chave(o, f, pos=None, rot=None, esc=None):
    if pos is not None: o.location = pos; o.keyframe_insert("location", frame=f)
    if rot is not None: o.rotation_quaternion = rot; o.keyframe_insert("rotation_quaternion", frame=f)
    if esc is not None: o.scale = (esc,) * 3; o.keyframe_insert("scale", frame=f)

TRECHOS, MARCOS = {}, {}
def trecho(nome, quadros, **marcos):
    """Registra um trecho. marcos: nome → quadro em que a ação acontece (o cena.mjs casa com a palavra)."""
    def d(f): TRECHOS[nome] = (f, quadros); MARCOS[nome] = {"quadros": quadros, **marcos}; return f
    return d

# ---------- peças comuns ----------
R2 = math.sqrt(2)
def piramide(base=5):
    return [((2 * i - (n - 1)), (2 * j - (n - 1)), 1 + k * R2, k) for k in range(base) for n in [base - k] for i in range(n) for j in range(n)]

def lente_tapada(e, f0, f1, entrando):
    """Laranja colada na lente: cobre a tela no começo (entrando=False: sai) ou no fim do trecho (entrando=True: chega)."""
    o = e.laranja((0, 0, 0), rot=giro(7), nome="lente", cabinho=False); o.parent = e.cam
    for q in range(f0, f1 + 1):
        k = (q - f0) / max(1, f1 - f0); k = k * k
        x = mistura(2.9, 0, k) if entrando else mistura(0, -2.9, k)
        chave(o, q, (x, .25 * x, -2.35), Euler((0, x * 1.1, .4)).to_quaternion())
    if entrando: o.hide_render = True; o.keyframe_insert("hide_render", frame=1); o.hide_render = False; o.keyframe_insert("hide_render", frame=f0)
    else: o.hide_render = False; o.keyframe_insert("hide_render", frame=1); o.hide_render = True; o.keyframe_insert("hide_render", frame=f1 + 1)
    return o

class Corte:
    """Tomografia: fatia as laranjas num plano horizontal z = zc e mostra o miolo de verdade."""
    def __init__(s, e, objs):
        s.e, s.objs = e, objs
        s.bm = bmesh.new(); bmesh.ops.create_icosphere(s.bm, subdivisions=5, radius=1)
        s.inteira = e.esfera; s.malhas = {}; s.z = None
    def em(s, zc):
        zc = float(zc)
        if zc == s.z: return
        s.z = zc
        for i, o in enumerate(s.objs):
            z = o.matrix_world.translation.z
            fora, dentro = bool(z - 1 >= zc), bool(z + 1 <= zc)
            o.hide_render = fora
            for k in o.children: k.hide_render = fora or not dentro
            if fora: continue
            if dentro: o.data = s.inteira; continue
            mi = o.matrix_world.inverted(); co = mi @ Vector((o.matrix_world.translation.x, o.matrix_world.translation.y, zc)); no = (o.matrix_world.to_3x3().transposed() @ Vector((0, 0, 1))).normalized()
            me = fatia(s.bm, [(co, no)], s.e)
            velha = s.malhas.get(i); o.data = me; s.malhas[i] = me
            if velha: bpy.data.meshes.remove(velha)

def fatia(bm0, planos, e, fora=False):
    """Copia a esfera e corta por planos (co, no): fica o lado de dentro; a face do corte recebe a polpa."""
    bm = bm0.copy()
    for (co, no) in planos:
        g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=not fora, clear_inner=fora, dist=1e-5)
        ar = [x for x in g["geom_cut"] if isinstance(x, bmesh.types.BMEdge)]
        if not ar: continue
        for a in ar: a.smooth = False
        n0 = len(bm.faces)
        for f in bmesh.ops.contextual_create(bm, geom=ar)["faces"]: f.material_index = 1; f.smooth = False
    me = bpy.data.meshes.new("fatia"); bm.to_mesh(me); bm.free()
    me.materials.append(e.casca); me.materials.append(e.polpa)
    liso = [p.material_index == 0 for p in me.polygons]; me.polygons.foreach_set("use_smooth", liso)
    return me

def fisica(e, objs, passivos, f0, f1, g=-60, atrito=.45, quica=.18, solta=None, sub=12):
    """Simula no Bullet e grava o resultado como chaves (sem depender do cache na hora do render)."""
    c = e.cena; bpy.ops.rigidbody.world_add(); w = c.rigidbody_world
    w.collection = bpy.data.collections.new("rb"); c.gravity = (0, 0, g)
    w.substeps_per_frame = sub; w.solver_iterations = 30
    w.point_cache.frame_start, w.point_cache.frame_end = f0, f1; c.frame_start, c.frame_end = min(f0, 0), f1
    for o in objs + passivos: w.collection.objects.link(o)
    for o in objs:
        b = o.rigid_body; b.type = "ACTIVE"; b.collision_shape = "SPHERE"; b.friction, b.restitution = atrito, quica; b.mass = 1; b.linear_damping, b.angular_damping = .04, .25; b.use_margin = True; b.collision_margin = 0
        if solta and o in solta:
            b.kinematic = True; b.keyframe_insert("kinematic", frame=f0); b.keyframe_insert("kinematic", frame=solta[o] - 1)
            b.kinematic = False; b.keyframe_insert("kinematic", frame=solta[o])
    for o in passivos:
        b = o.rigid_body; b.type = "PASSIVE"; b.collision_shape = "BOX"; b.friction, b.restitution = .5, .15; b.kinematic = True; b.use_margin = True; b.collision_margin = 0
    tr = {o: [] for o in objs}; dg = bpy.context.evaluated_depsgraph_get()
    for q in range(f0, f1 + 1):
        c.frame_set(q); dg = bpy.context.evaluated_depsgraph_get()
        for o in objs: m = o.evaluated_get(dg).matrix_world; tr[o].append((m.translation.copy(), m.to_quaternion()))
    bpy.ops.rigidbody.world_remove()
    for o in objs:
        o.animation_data_clear(); ant = None
        for i, (p, r) in enumerate(tr[o]):
            parado = i and i < len(tr[o]) - 1 and (p - tr[o][i - 1][0]).length < 1e-3 and (tr[o][i + 1][0] - p).length < 1e-3
            if parado: continue
            if ant and ant.dot(r) < 0: r = -r
            ant = r; chave(o, f0 + i, p, r)
        linear(o)
    return tr

def linear(o):
    for fc in curvas(o):
        for k in fc.keyframe_points: k.interpolation = "LINEAR"
def curvas(o):
    a = o.animation_data.action
    if hasattr(a, "fcurves") and len(getattr(a, "fcurves", [])): return list(a.fcurves)
    return [fc for l in a.layers for s in l.strips for cb in s.channelbags for fc in cb.fcurves]

CX, CY, CH = 12.5, 20.5, 8.2   # caixote: largura, comprimento e altura por dentro
def caixote(e, colisao=False):
    mat = mat_liso("plastico", cor("#3F9400"), .34, coat=.35)
    passivos = []
    def peca(nome, c, d, ch=.09):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(ch, min(d) * .4), segments=3, affect="EDGES")
        me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        o = objeto(nome, me, mat); o.location = c; return o
    esp = .5
    peca("fundo_c", (0, 0, -.25), (CX + 1, CY + 1, .5))
    for s in (-1, 1):
        for k in range(4):
            z = 1 + k * 2.05
            peca("ripa", (s * (CX / 2 + esp / 2), 0, z), (esp, CY + 2 * esp, 1.5)); peca("ripa", (0, s * (CY / 2 + esp / 2), z), (CX + 2 * esp, esp, 1.5))
        for t in (-1, 1): peca("canto", (s * (CX / 2 + .3), t * (CY / 2 + .3), CH / 2), (1.0, 1.0, CH + .7))
        peca("aba", (s * (CX / 2 + .45), 0, CH), (1.0, CY + 1.9, .5)); peca("aba", (0, s * (CY / 2 + .45), CH), (CX + 1.9, 1.0, .5))
    if colisao:
        for (c, d) in [((0, 0, -1), (40, 40, 2))] + [((s * (CX / 2 + 2), 0, 15), (4, 40, 34)) for s in (-1, 1)] + [((0, s * (CY / 2 + 2), 15), (40, 4, 34)) for s in (-1, 1)]:
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new("col")
            for v in bm.verts: v.co = Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
            bm.to_mesh(me); bm.free(); o = objeto("col", me); o.location = c; o.hide_render = True; passivos.append(o)
    return passivos

def leite(e):
    me = bpy.data.meshes.new("leite"); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5); 
    for v in bm.verts: v.co.x *= CX; v.co.y *= CY
    bm.to_mesh(me); bm.free()
    n = Nos("leite"); p = n.no("ShaderNodeTexCoord").outputs["Object"]
    b = n.no("ShaderNodeBump", {"Height": n.ruido(p, .5, 2), "Strength": .06, "Distance": 1.0}).outputs[0]
    m = n.fim(n.no("ShaderNodeBsdfPrincipled", {"Base Color": cor("#FFF4E0"), "Roughness": .16, "Normal": b, "Coat Weight": .4, "Emission Color": cor("#FFF4E0"), "Emission Strength": .22}).outputs[0])
    o = objeto("leite", me, m); return o

def luz_de_cima(e, z=34):
    e.luz((-26, 16, 62), (0, 0, 3), 18, 30000, "#FFF1DC"); e.luz((24, -8, 34), (0, 0, 3), 8, 5200, "#CFE4FF", 22); e.luz((0, -30, 30), (0, 0, 3), 9, 3000, "#FFE0BD", 14)

def area_cheia(ps, z, jx, jy):
    """Fração laranja do corte z numa janela [-jx, jx]×[-jy, jy] (conferida ponto a ponto)."""
    X, Y = np.meshgrid(np.linspace(-jx, jx, 400), np.linspace(-jy, jy, 700)); M = np.zeros(X.shape, bool)
    for p in ps:
        h = 1 - (p[2] - z) ** 2
        if h > 0: M |= (X - p[0]) ** 2 + (Y - p[1]) ** 2 < h
    return float(M.mean())

# ---------- 1. a pilha da feira ----------
@trecho("pilha", 200, inicio=6, toque=16, assim=52, quase=108, provar=160)
def pilha():
    e = Estudio(f_stop=.35, lente=60); e.luzes_estudio(1.25, (0, 0, 4))
    ps = piramide()
    for i, (x, y, z, k) in enumerate(ps[:-1]): e.laranja((x, y, z), rot=giro(i))
    topo = e.laranja((0, 0, 0), rot=giro(99)); alvo = ps[-1][2]
    g, v0, h0 = 26.0, 2.0, 4.6
    tq = (-v0 + math.sqrt(v0 * v0 + 2 * g * h0)) / g   # instante do toque
    for q in range(-1, 70):
        t = q / 30; u = t - tq
        z = alvo + (h0 - v0 * t - g * t * t / 2 if u < 0 else .34 * abs(math.sin(math.pi * min(u, .62) / .31)) * math.exp(-5.5 * u))
        chave(topo, q, (0, 0, z), giro(99) @ Euler((min(0, u) * 2.4, min(0, u) * 1.1, 0)).to_quaternion())
    linear(topo)
    for q in range(-1, 202):
        k = sai3(prog(q, 6, 78)); a = math.radians(-66 + 22 * k + q * .30)
        d = mistura(8.5, 40, k) - 4.5 * sua(prog(q, 70, 160)); cz = mistura(alvo + 1.9, 4.6, k); alt = mistura(-.9, 6.5, k)
        p = Vector((d * math.cos(a), d * math.sin(a), cz + alt)); al = Vector((0, 0, cz)); foco = (p - Vector((0, 0, alvo + (2 if q < 8 else 0)))).length - .8 if k < .5 else d - 3.6
        m = prog(q, 160, 200); m = m ** 2.6                                           # mergulho na laranja de cima
        fim = Vector((.0, -.06, alvo + 2.75)); fa = Vector((0, 0, alvo))
        chave_camera(e, q, p.lerp(fim, m), al.lerp(fa, min(1, m * 1.6)), foco=max(1.4, mistura(foco, 1.9, m)))
    return e

# ---------- 2. jogadas na caixa: cerca de 64% ----------
NIVEL = 1 + 2 * R2 + .24     # altura do corte na pilha arrumada (nela, o plano corta 74% de laranja)
def corte_em(q, a, b, topo, fim): return mistura(topo, fim, ent3(prog(q, a, b)))

@trecho("solta", 150, enchem=57, sessenta=78)
def solta():
    e = Estudio(f_stop=.6, lente=60, fundo="#06264E"); luz_de_cima(e)
    pas = caixote(e, True); r = np.random.default_rng(1611); objs = []
    for c in range(6):
        for i in range(5):
            for j in range(9):
                p = ((i - 2) * 2.35 + r.uniform(-.3, .3), (j - 4) * 2.2 + r.uniform(-.25, .25), 2 + c * 5.6 + r.uniform(-.9, .9))
                objs.append(e.laranja(p, rot=giro(int(r.integers(1e6)))))
    lente = e.laranja((0, 0, 44 - 2.6), rot=giro(99)); objs.append(lente)
    for o in pas[1:]:   # a chacoalhada
        x0 = o.location.x
        for q in range(-4, 66): o.location.x = x0 + (.55 * math.sin((q - 24) * .9) * math.exp(-((q - 44) / 8) ** 2)); o.keyframe_insert("location", frame=q)
    fisica(e, objs, pas, -4, 66, g=-78, solta={lente: 1})
    e.cena.frame_set(66); ps = [tuple(o.matrix_world.translation) for o in objs]
    op = [(abs(area_cheia(ps, z, 5, 8.5) - .64), z) for z in np.linspace(3.2, 4.8, 33)]; zc = min(op)[1]
    print("corte solto em z =", round(zc, 3), "laranja na janela =", round(area_cheia(ps, zc, 5, 8.5), 4), "volume médio", round(float(np.mean([area_cheia(ps, z, 5, 8.5) for z in np.linspace(1.5, 4.5, 40)])), 4), flush=True)
    mk = leite(e); ct = Corte(e, objs)
    topo = max(p[2] for p in ps) + 1.05
    def pq(q):
        if q >= 66: ct.em(corte_em(q, 63, 93, topo, zc))
        mk.location.z = mistura(-.2, zc - .012, ent3(prog(q, 76, 104))); mk.hide_render = q < 76
        sacode = .55 * math.sin((q - 24) * .9) * math.exp(-((q - 44) / 8) ** 2)
        for o in e.cena.objects:
            if o.name.startswith(("ripa", "canto", "aba", "fundo_c")):
                if "x0" not in o: o["x0"] = o.location.x
                o.location.x = o["x0"] + sacode
    e.por_quadro = pq
    for q in range(-1, 153, 2):
        k = ent3(prog(q, 40, 108)); h = mistura(44, 35, k) - .07 * max(0, q - 96)
        chave_camera(e, q, (0, -.01, h), (0, 0, 0), foco=max(2.2, mistura(h - 4, h - zc, prog(q, 30, 60))) if q > 12 else mistura(3, h - 5, prog(q, 0, 12)), giro_z=math.radians(mistura(-5, 1.5, k) + max(0, q - 90) * .09), cima=(0, 1, 0))
    lente_tapada(e, 137, 150, True)
    return e

# ---------- 3. uma no vão das outras: cerca de 74% ----------
@trecho("vao", 160, senta=60, outras=94, setenta=120)
def vao():
    e = Estudio(f_stop=.5, lente=60, fundo="#06264E"); luz_de_cima(e); caixote(e); objs = []
    heroi = (2, 4)
    def cai(o, f, p, alt=13, dur=13):
        for q in range(f - dur, f + 14):
            u = (q - f) / 30
            z = p[2] + (alt * (1 - ((q - f + dur) / dur) ** 2) if q < f else .22 * abs(math.sin(math.pi * u / .2)) * math.exp(-9 * u))
            chave(o, q, (p[0], p[1], z))
        chave(o, f - dur - 1, (p[0], p[1], 400)); linear(o)
    for c in range(4):
        nx, ny = (6, 10) if c % 2 == 0 else (5, 9)
        for i in range(nx):
            for j in range(ny):
                p = (2 * i - (nx - 1), 2 * j - (ny - 1), 1 + c * R2); o = e.laranja(p, rot=giro(1000 * c + 37 * i + j)); objs.append(o)
                onda = int((ny - 1 - j) * 2.6 + abs(i - 2) * 1.3 + (i * 7 + j * 3) % 4)
                if c == 1 and (i, j) == heroi:
                    for q in range(30, 100):
                        u = (q - 80) / 30
                        z = p[2] + (7 * (1 - ent3(prog(q, 40, 80))) if q < 80 else .10 * abs(math.sin(math.pi * u / .16)) * math.exp(-9 * u))
                        chave(o, q, (p[0], p[1], z), giro(5) @ Euler((0, 0, (80 - min(q, 80)) * .03)).to_quaternion())
                    linear(o)
                elif c == 1: cai(o, 14 + onda, p)
                elif c == 2: cai(o, 92 + onda // 2, p)
                elif c == 3: cai(o, 100 + onda // 2, p)
    mk = leite(e); ct = Corte(e, objs); topo = 1 + 3 * R2 + 1.05
    print("corte arrumado: laranja =", round(area_cheia([(2 * i - 5, 2 * j - 9, 1 + 2 * R2) for i in range(6) for j in range(10)], NIVEL, 5, 9), 4), flush=True)
    def pq(q):
        if q >= 118: ct.em(corte_em(q, 118, 134, topo, NIVEL))
        mk.location.z = mistura(-.2, NIVEL - .012, ent3(prog(q, 122, 140))); mk.hide_render = q < 122
    e.por_quadro = pq
    hp = Vector((0, 0, 1 + R2))
    for q in range(-1, 163):
        a = math.radians(-100 + q * .28); k = ent3(prog(q, 84, 118)); d = mistura(15, 9.5, ent3(prog(q, 8, 70)))
        p = hp + Vector((d * math.cos(a) * .66, d * math.sin(a) * .66, d * .75)); h = 35 - .07 * max(0, q - 120)
        # sobe num arco até a vista de cima, sem girar a tela de repente
        topo_c = Vector((0, -.6 + .59 * prog(q, 84, 118), h))
        chave_camera(e, q, p.lerp(topo_c, k), hp.lerp(Vector((0, 0, 0)), k) + Vector((0, 0, .6 * (1 - k))), foco=mistura((p - hp).length - .5, h - NIVEL, k), cima=(0, k, 1 - k))
    lente_tapada(e, 1, 11, False)
    return e

# ---------- 4 e 5. infinitos jeitos → milhares de casos ----------
def cacho(semente, n=13):
    """n laranjas encostadas umas nas outras, num arranjo sorteado (semente 0: o da feira)."""
    if semente == 0: return [Vector((0, 0, 0))] + [Vector(v) * R2 for v in [(a, b, 0) for a in (1, -1) for b in (1, -1)] + [(a, 0, b) for a in (1, -1) for b in (1, -1)] + [(0, a, b) for a in (1, -1) for b in (1, -1)]]
    r = np.random.default_rng(semente); ps = [Vector((0, 0, 0))]
    while len(ps) < n:
        melhor = None
        for _ in range(14):
            b = ps[r.integers(len(ps))]; d = Vector(r.normal(size=3)).normalized() * 2; p = b + d
            if all((p - x).length > 1.96 for x in ps):
                nota = p.length + r.uniform(0, 2.2)
                if melhor is None or nota < melhor[0]: melhor = (nota, p)
        if melhor: ps.append(melhor[1])
    c = sum(ps, Vector()) / n; return [p - c for p in ps]

def com_neblina(e, dist):
    """Some na cor do fundo com a distância: profundidade sem custo de volume."""
    fundo = cor("#0B2440")
    e.neblinas, e.comecos = [], []
    for m in bpy.data.materials:
        t = m.node_tree; out = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL"); ant = out.inputs[0].links[0].from_socket
        cam = t.nodes.new("ShaderNodeCameraData"); dv = t.nodes.new("ShaderNodeMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = dist; e.neblinas.append(dv.inputs[1])
        sb = t.nodes.new("ShaderNodeMath"); sb.operation = "SUBTRACT"; sb.use_clamp = False; t.links.new(cam.outputs["View Distance"], sb.inputs[0]); sb.inputs[1].default_value = 0; e.comecos.append(sb.inputs[1])
        mxx = t.nodes.new("ShaderNodeMath"); mxx.operation = "MAXIMUM"; t.links.new(sb.outputs[0], mxx.inputs[0]); mxx.inputs[1].default_value = 0; t.links.new(mxx.outputs[0], dv.inputs[0])
        ne = t.nodes.new("ShaderNodeMath"); ne.operation = "POWER"; ne.inputs[0].default_value = math.exp(-1); t.links.new(dv.outputs[0], ne.inputs[1])
        em = t.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = fundo
        mx = t.nodes.new("ShaderNodeMixShader"); t.links.new(ne.outputs[0], mx.inputs[0]); t.links.new(em.outputs[0], mx.inputs[1]); t.links.new(ant, mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])
    w = e.cena.world.node_tree; lp = w.nodes.new("ShaderNodeLightPath"); bg2 = w.nodes.new("ShaderNodeBackground"); bg2.inputs[0].default_value = fundo
    mx = w.nodes.new("ShaderNodeMixShader"); out = next(n for n in w.nodes if n.type == "OUTPUT_WORLD")
    w.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); w.links.new(e.mundo.outputs[0], mx.inputs[1]); w.links.new(bg2.outputs[0], mx.inputs[2]); w.links.new(mx.outputs[0], out.inputs[0])

VARIANTES = 24
def malha_cacho(e, semente, sub=3):
    bm = bmesh.new()
    for p in cacho(semente): bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1, matrix=Matrix.Translation(p))
    me = bpy.data.meshes.new("cacho"); bm.to_mesh(me); bm.free(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(e.casca_cacho); return me

NX, NY = 48, 108   # 5184 casos na folha (Hales: "around 5000")
def enxame(e):
    """Instancia os cachos nos vértices de malhas: 5184 posições, 24 arranjos."""
    r = np.random.default_rng(13); L = 11.0
    g = np.stack(np.meshgrid(np.arange(12) - 5.5, np.arange(24) - 7.5, np.arange(18) - 8.5, indexing="ij"), -1).reshape(-1, 3) * L
    g[:, 2] *= 1.05; g += r.uniform(-2.6, 2.6, g.shape); n = np.linalg.norm(g, axis=1, keepdims=True); g = np.where(n < 15, g / n * (13 + n * .3), g)   # folga em volta do cacho principal
    a, b = np.array([0, 0, 0.]), np.array(CAM_FIM); u = b - a; t = np.clip(((g - a) @ u) / (u @ u), -.1, 1.3)   # caminho livre para a câmera
    d = g - (a + t[:, None] * u); n = np.linalg.norm(d, axis=1, keepdims=True); g = np.where(n < 7.5, a + t[:, None] * u + d / np.maximum(n, .1) * 8.5, g)
    f = np.stack(np.meshgrid(np.arange(NX) - (NX - 1) / 2, np.arange(NY) - (NY - 1) / 2, indexing="ij"), -1).reshape(-1, 2) * 6.6
    # cada cacho desce para a vaga mais próxima na ordem de x, depois de y: caminhos curtos, sem cruzar demais
    og = np.lexsort((g[:, 1], g[:, 0])); folha = np.zeros_like(g); ordem = np.lexsort((f[:, 1], f[:, 0])); folha[og, :2] = f[ordem]; folha[:, 2] = -118
    v = np.arange(len(g)) % VARIANTES; r.shuffle(v); grupos = []
    e.casca_cacho = mat_casca("casca_cacho", cabo=False)
    for k in range(VARIANTES):
        m = malha_cacho(e, k + 1); pai = objeto("pai", bpy.data.meshes.new("pts")); idx = np.where(v == k)[0]
        pai.data.vertices.add(len(idx)); pai.instance_type = "VERTS"; f_ = objeto("cacho", m); f_.parent = pai; f_.rotation_mode = "QUATERNION"; grupos.append((pai, f_, idx))
    def pos(P):
        for (pai, _, idx) in grupos: pai.data.vertices.foreach_set("co", P[idx].ravel()); pai.data.update()
    pos(g); return g, folha, grupos, pos

CAM_FIM = (9.0, -74.0, 16.0)
def luz_espaco(e, sombra=True):
    for (w, a, tom, rot, som) in [(3.0, .2, "#FFF0DA", (48, -28), False), (1.6, .1, "#FFE2B8", (48, -28), sombra), (1.5, .4, "#8FC4FF", (-70, 40), False)]:
        s = bpy.data.lights.new("sol", "SUN"); s.energy = w; s.angle = a; s.color = cor(tom)[:3]; s.use_shadow = som
        o = objeto("sol", s); o.rotation_euler = Euler((math.radians(rot[0]), math.radians(rot[1]), 0)); e.luzes.append(o)

def camera_infinito(e, q):
    k = ent3(prog(q, 62, 150)); k = k ** 1.25
    ini = Vector((4.5, -16.5, 4.2)); p = ini.lerp(Vector(CAM_FIM), k); a = q * .0022
    chave_camera(e, q, Euler((0, 0, a)).to_matrix() @ p, Vector((0, 0, mistura(-1.2, 0, k))), foco=p.length - 2, lente=mistura(55, 38, k))

@trecho("infinito", 156, maximo=45, infinitos=82)
def infinito():
    e = Estudio(f_stop=.6, chao=False); luz_espaco(e, False); enxame(e)
    e.luz((-7, -9, 9), (0, 0, 0), 5, 900, "#FFF1DC"); e.luz((9, 4, 5), (0, 0, 0), 3, 700, "#BFE0FF", 8)
    h = objeto("heroi", None); h.rotation_mode = "QUATERNION"
    for i, p in enumerate(cacho(0)): o = e.laranja(p, rot=giro(i)); o.parent = h
    for q in range(-1, 158): chave(h, q, (0, 0, 0), Euler((.35 + .12 * math.sin(q / 50), .2, q * .012 + .5 * sai3(prog(q, 0, 40)))).to_quaternion(), mistura(.55, 1, mola(q / 30, 1.5, .42)) if q < 60 else 1)
    com_neblina(e, 62)
    def pq(q):   # primeiro só o arranjo da feira; a neblina abre e aparecem os outros
        k = ent3(prog(q, 60, 112))
        for s in e.neblinas: s.default_value = math.exp(mistura(math.log(5), math.log(62), k))
        for s in e.comecos: s.default_value = 20 * (1 - k)
    e.por_quadro = pq
    for q in range(-1, 158): camera_infinito(e, q)
    return e

@trecho("casos", 160, reduziu=66, milhares=112)
def casos():
    e = Estudio(f_stop=.6, chao=False); luz_espaco(e); g, folha, grupos, pos = enxame(e)
    ch = bpy.data.meshes.new("chao"); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3000); bm.to_mesh(ch); bm.free()
    chao = objeto("chao", ch, mat_liso("chao", cor("#06264E"), .45)); chao.location.z = -121; chao.visible_shadow = False
    com_neblina(e, 62)
    atraso = (np.abs(folha[:, 0]) / 160 * .25 + (folha[:, 1] + 356) / 712 * .75) * 26 + np.random.default_rng(3).uniform(0, 6, len(g))
    def pq(q):
        t = np.clip((q - 58 - atraso) / 34, 0, 1); k = np.where(t < .5, 4 * t ** 3, 1 - (-2 * t + 2) ** 3 / 2)[:, None]
        P = g * (1 - k) + folha * k
        P += np.array([0, 0, 1.0]) * (np.sin(np.clip((q - 92 - atraso) / 14, 0, 1) * math.pi) * 2.2)[:, None]    # assenta com um quique
        pos(P)
        for s in e.neblinas: s.default_value = math.exp(mistura(math.log(62), math.log(2600), ent3(prog(q, 48, 112))))
    e.por_quadro = pq
    a = Vector(CAM_FIM)
    for q in range(-1, 162):
        k = ent3(prog(q, 40, 124)); lat = 156 * .0022
        p0 = Euler((0, 0, lat + q * .0022)).to_matrix() @ a - Vector((0, 1, 0)) * q * .05
        p1 = Vector((46 - q * .4, -680 + q * .9, 440 - q * .4)); al = Vector((0, 0, 0)).lerp(Vector((0, -28, -118)), k)
        chave_camera(e, q, p0.lerp(p1, k), al, foco=mistura(a.length - 2, (p1 - al).length, k), lente=mistura(38, 47, k))
    return e

# ---------- 6. programação linear: o ponto mais alto que respeita todos os limites ----------
def normal(incl, az): i, a = math.radians(incl), math.radians(az); return Vector((math.sin(i) * math.cos(a), math.sin(i) * math.sin(a), math.cos(i)))
LIMITES = [(normal(46, 205), .60), (normal(60, 320), .62), (normal(44, 80), .66), (normal(86, 265), .70), (normal(82, 20), .72), (normal(84, 150), .74)]
def vertices_lp():
    """Todos os vértices viáveis (três limites ativos, dentro da laranja). O mais alto é o ótimo."""
    from itertools import combinations
    vs = []
    for tri in combinations(range(len(LIMITES)), 3):
        A = np.array([LIMITES[i][0][:] for i in tri]); b = np.array([LIMITES[i][1] for i in tri])
        if abs(np.linalg.det(A)) < 1e-3: continue
        x = np.linalg.solve(A, b)
        if np.linalg.norm(x) < 1 and all(np.dot(n, x) <= d + 1e-6 for n, d in LIMITES): vs.append((tri, Vector(x)))
    return sorted(vs, key=lambda v: v[1].z)
def caminho_lp():
    """Simplex de verdade: de um vértice baixo, anda pela aresta que sobe até não dar mais."""
    vs = vertices_lp(); cam = [vs[0]]
    while True:
        viz = [v for v in vs if len(set(v[0]) & set(cam[-1][0])) == 2 and v[1].z > cam[-1][1].z + 1e-6]
        if not viz: break
        cam.append(min(viz, key=lambda v: v[1].z))
    assert cam[-1][0] == vs[-1][0], "o caminho não chegou ao ótimo"
    return [v[1] for v in cam]

@trecho("limites", 200, programacao=11, achar=56, maximo=74, furar=92, quase=138)
def limites():
    e = Estudio(f_stop=.3, lente=70, fundo="#06264E"); e.fundo.hide_render = True
    ch = bpy.data.meshes.new("chao"); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3000); bm.to_mesh(ch); bm.free()
    objeto("chao", ch, mat_liso("chao", cor("#06264E"), .3)).visible_shadow = False
    s = bpy.data.lights.new("sol", "SUN"); s.energy = 2.6; s.angle = .25; s.color = cor("#FFEFD6")[:3]; o = objeto("sol", s); o.rotation_euler = Euler((math.radians(38), math.radians(-34), 0))
    e.luz((4, 3, 3.2), (0, 0, 1), 1.6, 150, "#BFE0FF", 5); e.luz((-4.5, -3, 5), (0, 0, 1), 3.5, 170, "#FFE7C4")
    base = bmesh.new(); bmesh.ops.create_icosphere(base, subdivisions=6, radius=1)
    Q = Euler((.5, .35, .2)).to_quaternion(); Qi = Q.inverted(); C = Vector((0, 0, 1))
    o = e.laranja(C, rot=Q); cab = list(o.children)
    for q in range(-1, 14): u = (q - 5) / 30; chave(o, q, (0, 0, 1 + (3.2 * (1 - prog(q, -3, 5) ** 2) if q < 5 else .16 * abs(math.sin(math.pi * min(u, .2) / .2)))))
    linear(o)
    chega = [12, 20, 28, 36, 43, 50]
    planos = [(Qi @ (n * d), Qi @ n) for n, d in LIMITES]
    etapas = [e.esfera] + [fatia(base, planos[:i + 1], e) for i in range(len(LIMITES))]
    # o pedaço que sobra de cada corte sai voando
    for i, (n, d) in enumerate(LIMITES):
        b2 = base.copy()
        for j in range(i): bmesh.ops.bisect_plane(b2, geom=b2.verts[:] + b2.edges[:] + b2.faces[:], plane_co=planos[j][0], plane_no=planos[j][1], clear_outer=True)
        me = fatia(b2, [planos[i]], e, fora=True); ped = objeto("pedaco", me); ped.rotation_mode = "QUATERNION"
        f = chega[i]; v = n * 4.2 + Vector((0, 0, 1.8))
        for q in range(f - 1, f + 40):
            t = max(0, q - f) / 30; chave(ped, q, C + v * t + Vector((0, 0, -11 * t * t)), Q @ Euler((t * 5, t * 3, 0)).to_quaternion())
        linear(ped); ped.hide_render = True; ped.keyframe_insert("hide_render", frame=-2); ped.hide_render = False; ped.keyframe_insert("hide_render", frame=f); ped.hide_render = True; ped.keyframe_insert("hide_render", frame=f + 34)
    # placas de vidro: os limites
    placas = []
    for i, (n, d) in enumerate(LIMITES):
        N = Nos(f"vidro{i}"); uv = N.no("ShaderNodeTexCoord").outputs["Object"]; x, y, _ = N.no("ShaderNodeSeparateXYZ", {0: uv}).outputs
        borda = N.passo(N.m("MAXIMUM", N.m("ABSOLUTE", x), N.m("ABSOLUTE", y)), .955, .965)
        brilho = N.no("ShaderNodeValue"); brilho.outputs[0].default_value = .1
        em = N.no("ShaderNodeEmission", {"Color": cor("#7BE01E"), "Strength": 1.5}).outputs[0]; tr = N.no("ShaderNodeBsdfTransparent").outputs[0]
        gl = N.no("ShaderNodeBsdfGlossy", {"Color": (1, 1, 1, 1), "Roughness": .05}).outputs[0]
        corpo = N.no("ShaderNodeMixShader", {0: brilho.outputs[0], 1: tr, 2: em}).outputs[0]
        corpo = N.no("ShaderNodeMixShader", {0: .05, 1: corpo, 2: gl}).outputs[0]
        N.fim(N.no("ShaderNodeMixShader", {0: N.m("MULTIPLY", borda, N.m("ADD", N.m("MULTIPLY", brilho.outputs[0], 9.0), 0.0, limita=True)), 1: corpo, 2: em}).outputs[0])
        N.mat.surface_render_method = "BLENDED"
        me = bpy.data.meshes.new("placa"); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1); bm.to_mesh(me); bm.free()
        p = objeto("placa", me, N.mat); p.rotation_mode = "QUATERNION"; p.rotation_quaternion = n.to_track_quat("Z", "Y"); p.scale = (.92,) * 3; p.visible_shadow = False
        for q in range(-2, chega[i] + 24):
            u = q - chega[i]; k = 4.6 * (1 - prog(u, -11, 0) ** 2.2) if u < 0 else -.05 * math.sin(u * .7) * math.exp(-u * .18)
            chave(p, q, C + n * (d + .004 + k))
        linear(p); placas.append((p, brilho.outputs[0], chega[i]))
    # a bolinha que procura o máximo
    cam = [C + v for v in caminho_lp()]; print("vértices do caminho (altura):", [round(v.z, 3) for v in cam], flush=True)
    bola = objeto("bola", malha_esfera("bola", 4, .062), mat_liso("bola", cor("#8CFF1F"), .25, emis=1.3, coat=1)); bola.rotation_mode = "QUATERNION"
    for q in range(48, 202):
        s = ent3(prog(q, 54, 75)) * (len(cam) - 1); i = min(int(s), len(cam) - 2); p = cam[i].lerp(cam[i + 1], s - i)
        p = p + Vector((0, 0, .05)); u = (q - 90) / 30
        if 0 < u < 1.3: p.z += .05 * abs(math.sin(u * math.pi * 2.3)) * math.exp(-1.2 * u)
        chave(bola, q, p, esc=mola((q - 49) / 30, 2.4, .5))
    linear(bola); bola.hide_render = True; bola.keyframe_insert("hide_render", frame=0); bola.hide_render = False; bola.keyframe_insert("hide_render", frame=49)
    # quase cem mil contas: 316 × 316 = 99 856 peças iguais, cada uma girada de um jeito
    L = 2.75; gx, gy = np.meshgrid(np.arange(316) - 157, np.arange(316) - 20, indexing="ij"); P = np.stack([gx.ravel() * L, gy.ravel() * L, np.full(gx.size, 1.0)], 1); P = P[~((gx.ravel() == 0) & (gy.ravel() == 0))]
    print("peças no campo:", len(P) + 1, flush=True)
    b3 = bmesh.new(); bmesh.ops.create_icosphere(b3, subdivisions=3, radius=1); gema = fatia(b3, planos, e); rr = np.random.default_rng(5); v = rr.integers(0, 10, len(P)); campo = []
    for k in range(10):
        pai = objeto("campo", bpy.data.meshes.new("pts")); idx = np.where(v == k)[0]; pai.data.vertices.add(len(idx)); pai.data.vertices.foreach_set("co", P[idx].ravel()); pai.data.update(); pai.instance_type = "VERTS"
        f_ = objeto("gema", gema); f_.parent = pai; f_.rotation_mode = "QUATERNION"; f_.rotation_quaternion = Euler((0, 0, k * math.tau / 10)).to_quaternion() @ Q; campo.append((pai, f_))
    com_neblina(e, 1500)
    e.pistas = {"bola": lambda: bola.matrix_world.translation, "placa": lambda: placas[0][0].matrix_world @ Vector((1, -1, 0))}
    def pq(q):
        i = sum(q >= f for f in chega); o.data = etapas[i]
        for c in cab: c.hide_render = i > 0
        for (p, b, f) in placas:
            u = (q - f) / 30; x = .022 + .3 * math.exp(-8 * u) if u >= 0 else .12
            x += .075 * (prog(q, 88, 94) - prog(q, 108, 128)) * (.75 + .25 * math.sin(q * .5)); b.default_value = x * (1 - prog(q, 124, 136)); p.hide_render = q > 136
        for k_, (pai, f_) in enumerate(campo): pai.hide_render = f_.hide_render = q < 112; f_.scale = (max(.001, mola((q - 112 - k_) / 30, 2.6, .5)),) * 3
    e.por_quadro = pq
    for q in range(-1, 202):
        k = ent3(prog(q, 124, 198)); z = math.exp(mistura(math.log(8.0 - 1.1 * ent3(prog(q, 50, 84))), math.log(400), k))
        a = math.radians(mistura(-78 + q * .16, -90, k)); el = math.radians(mistura(24, 27, k)); al = C + Vector((0, 0, .12 * (1 - k))) + Vector((-math.cos(a), -math.sin(a), 0)) * (150 * k ** 3)
        p = al + Vector((z * math.cos(el) * math.cos(a), z * math.cos(el) * math.sin(a), z * math.sin(el)))
        chave_camera(e, q, p, al, foco=z - .5, lente=mistura(70, 45, k))
    return e

# ---------- 7. 99% de certeza ----------
@trecho("certeza", 216, noventa=38, certeza=88, computador=138, passo=186)
def certeza():
    e = Estudio(f_stop=.7, lente=60, fundo="#06264E"); e.fundo.hide_render = True
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=300); me = bpy.data.meshes.new("chao"); bm.to_mesh(me); bm.free(); objeto("chao", me, mat_liso("chao", cor("#06264E"), .62)).visible_shadow = False
    e.luz((-15, 9, 20), (0, 0, 0), 8, 7600, "#FFF0D8"); e.luz((16, 10, 9), (0, 0, 0), 4, 2100, "#BFE0FF", 16); e.luz((0, -22, 12), (0, 0, 0), 8, 900, "#FFDDB5")
    s = bpy.data.lights.new("sol", "SUN"); s.energy = 1.1; s.angle = .3; s.use_shadow = False; s.color = cor("#FFF0D8")[:3]; o = objeto("sol", s); o.rotation_euler = Euler((math.radians(-20), math.radians(-30), 0))
    vaga = (6, 3); L = 2.12
    pos = lambda i, j: Vector(((i - 4.5) * L, (j - 4.5) * L, 1))
    varre = lambda j: mistura(138, 180, (9 - j) / 9)       # a luz verde confere fileira por fileira
    for i in range(10):
        for j in range(10):
            p = pos(i, j); o = e.laranja(p, rot=giro(i * 10 + j))
            if (i, j) == vaga:
                for q in range(150, 218):
                    u = (q - 186) / 30; z = p.z + (30 * u * u * 1.35 if u < 0 else .95 * abs(math.sin(math.pi * min(u, .63) / .315)) * math.exp(-5 * u))
                    chave(o, q, (p.x, p.y, z), giro(42) @ Euler((min(u, 0) * 4, 0, 0)).to_quaternion())
                linear(o); o.hide_render = True; o.keyframe_insert("hide_render", frame=0); o.hide_render = False; o.keyframe_insert("hide_render", frame=150); continue
            f0 = 4 + (j + i) * .9
            for q in range(-1, 216):
                u = (q - varre(j)) / 30; z = p.z + (.55 * math.sin(math.pi * prog(u, 0, .3)) if 0 < u < .3 else 0)
                if q > 186: d = (p - pos(*vaga)).length; w = (q - 186) / 30 - d * .012; z += .22 * math.exp(-d * .22) * abs(math.sin(math.pi * min(max(w, 0), .25) / .25))
                if q < 45: w = (q - f0) / 30; z += 9 * (1 - prog(w, -.45, 0) ** 2) if w < 0 else .5 * abs(math.sin(math.pi * min(w, .25) / .25))
                chave(o, q, (p.x, p.y, z))
            linear(o)
    # anel verde na vaga que falta
    bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=96, radius=.93); ar = bm.edges[:]
    ex = bmesh.ops.extrude_edge_only(bm, edges=ar)["geom"]; 
    for v in ex:
        if isinstance(v, bmesh.types.BMVert): v.co *= .9
    me = bpy.data.meshes.new("anel"); bm.to_mesh(me); bm.free(); pv = pos(*vaga)
    an = objeto("anel", me, mat_liso("anel", cor("#7BE01E"), .5, emis=2.2)); an.location = (pv.x, pv.y, .02); an.rotation_mode = "QUATERNION"
    for q in range(40, 218, 1): chave(an, q, esc=(mola((q - 80) / 30, 2, .4) * (1 + .07 * math.sin(q * .35)) if q < 184 else max(.001, 1 - prog(q, 184, 188))) + .001)
    an.hide_render = True; an.keyframe_insert("hide_render", frame=0); an.hide_render = False; an.keyframe_insert("hide_render", frame=80)
    e.pistas = {"vaga": lambda: pv}
    # barra de luz
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new("barra"); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co = Vector((v.co.x * 23.5, v.co.y * .12, v.co.z * .12))
    barra = objeto("barra", me, mat_liso("barra", cor("#9BFF3A"), .5, emis=7)); barra.rotation_mode = "QUATERNION"; lu = e.luz((0, 0, 2.9), (0, 0, 0), 23, 1, "#7BFF1E", .4)
    for q in range(-1, 218):
        y = mistura(pos(0, 9).y + 2.6, pos(0, 0).y - 2.6, prog(q, 130, 188)); barra.location = lu.location = (0, y, 2.75); barra.keyframe_insert("location", frame=q); lu.keyframe_insert("location", frame=q)
        lu.data.energy = 900 * min(prog(q, 128, 134), 1 - prog(q, 184, 190)); lu.data.keyframe_insert("energy", frame=q)
    barra.hide_render = True; barra.keyframe_insert("hide_render", frame=0); barra.hide_render = False; barra.keyframe_insert("hide_render", frame=130); barra.hide_render = True; barra.keyframe_insert("hide_render", frame=188)
    for q in range(-1, 218):
        k = sai3(prog(q, 0, 46)); z = ent3(prog(q, 74, 104)) * (1 - ent3(prog(q, 124, 146))); z2 = ent3(prog(q, 168, 190)); m = max(z * .95, z2 * .55)
        h = mistura(120, 76, k) * (1 - m * .5) - q * .015; al = Vector((0, -.6, 0)).lerp(pv, min(1, m * 1.1)); incl = math.radians(mistura(2, 17, sai3(prog(q, 0, 70))) + 5 * m)
        p = al + Vector((math.sin(q * .004) * 4, -h * math.sin(incl), h * math.cos(incl)))
        chave_camera(e, q, p, al, foco=(p - al).length - 1, giro_z=math.radians(mistura(16, 0, k)), cima=(0, 1, 0))
    return e

# ---------- 8. deu feirante (até alguém puxar a de baixo) ----------
@trecho("fim", 190, feirante=14, puxa=66, baixo=98)
def fim():
    e = Estudio(f_stop=.4, lente=60); e.luzes_estudio(1.25, (0, 0, 4))
    ps = piramide(); objs = []; solta = {}; puxada = None
    for i, (x, y, z, k) in enumerate(ps):
        o = e.laranja((x, y, z), rot=giro(i) if i < 54 else giro(99)); objs.append(o); solta[o] = 78
        if k == 0 and x == 0 and y == -4: puxada = o
    solta[puxada] = 84
    for q in range(-1, 86): k = prog(q, 70, 85) ** 1.7 - .012 * math.sin(math.pi * prog(q, 58, 70)); chave(puxada, q, (0, -4 - 6.5 * k, 1), giro(2) @ Euler((6.5 * k, 0, 0)).to_quaternion())
    linear(puxada)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new("col"); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co = Vector((v.co.x * 200, v.co.y * 200, v.co.z * 2))
    ch = objeto("col", me); ch.location.z = -1; ch.hide_render = True
    fisica(e, objs, [ch], 1, 190, g=-38, atrito=.5, quica=.25, solta=solta, sub=14)
    for q in range(-1, 192):
        k = sai3(prog(q, 0, 40)); b = ent3(prog(q, 48, 78)); c = sai3(prog(q, 84, 130)); a = math.radians(-118 + 18 * k + 10 * b + q * .05)
        d = mistura(mistura(28, 37, k), 33, b) + 6 * c; al = Vector((0, mistura(0, -1.5, b), mistura(4.7, 3.3, b) - .9 * c)); p = al + Vector((d * math.cos(a), d * math.sin(a), mistura(mistura(1, 5.5, k), 2.6, b) + 1.5 * c))
        chave_camera(e, q, p, al, foco=d - 4.2)
    return e

# ---------- render ----------
if __name__ == "__main__":
    quais = list(TRECHOS) if args[0] == "todos" else args[0].split(",")
    json.dump(MARCOS, open(os.path.join(AQUI, "marcos.json"), "w"), indent=1, ensure_ascii=False)
    from bpy_extras.object_utils import world_to_camera_view
    if "--pistas" in args:   # onde cada coisa marcada está na tela (px), quadro a quadro, para o texto acompanhar
        pistas = {}
        for nome in quais:
            est = TRECHOS[nome][0]()
            for k, f in getattr(est, "pistas", {}).items():
                l = []
                for q in range(1, TRECHOS[nome][1] + 1):
                    est.cena.frame_set(q); v = world_to_camera_view(est.cena, est.cam, f()); l += [round(v.x * 1080), round((1 - v.y) * 1920)]
                pistas.setdefault(nome, {})[k] = l
        json.dump(pistas, open(os.path.join(AQUI, "pistas.json"), "w"), separators=(",", ":")); sys.exit()
    for nome in quais:
        f, quadros = TRECHOS[nome]
        pasta = os.path.join(SAIDA, nome); os.makedirs(pasta, exist_ok=True)
        lista = VER or range(1, quadros + 1, int(opcao("--passo", 1)))
        if not VER and all(os.path.exists(os.path.join(pasta, f"{q:04d}.jpg")) for q in lista): continue
        est = f()
        por_quadro = getattr(est, "por_quadro", None)
        t0 = time.time(); n = 0
        for q in lista:
            arq = os.path.join(pasta, f"{q:04d}.jpg")
            if os.path.exists(arq) and not VER: continue
            est.cena.frame_set(q)
            if por_quadro: por_quadro(q)
            est.cena.render.filepath = arq
            bpy.ops.render.render(write_still=True); n += 1
            print(f"[{nome}] {q}/{quadros} · {(time.time() - t0) / n:.2f} s por quadro", flush=True)
