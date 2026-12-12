"""Bloque A: pasa a la app los resultados del modelo entrenado en Amazon SageMaker.

El modelo se entrena en el notebook de SageMaker (notebooks/entrenar.ipynb), que deja sus resultados
en el bucket de VIGÍA. Este script los lee de data/sagemaker/:
    metricas.json          cuánto acierta el modelo (validación espacial)
    riesgo_sectores.json   el riesgo de cada sector
    riesgo_grilla.csv      el riesgo de cada punto de la grilla (uno cada 60 m)
y escribe lo que leen la web, el bot y el asistente:
    data/sectores.geojson       riesgo, nivel, peligro principal y factores de cada sector
    data/modelo_metricas.json   métricas, importancia de variables y límites (página "Cómo funciona la IA")
    data/riesgo.png             el mapa del índice punto por punto
    data/puntos_seguros.geojson el índice alrededor de cada espacio abierto (lo demás no cambia)
La app no carga el modelo (model.joblib): solo lee estos archivos. Los números se copian tal como
salieron de SageMaker; aquí solo se agregan los textos y los niveles.

Correr desde la raíz del repo:
    uv run python scripts/aplicar_riesgo.py --descargar    (baja antes los resultados del bucket)
    uv run python scripts/aplicar_riesgo.py                (usa lo que ya está en data/sagemaker/)
Para --descargar hace falta la sesión de AWS (aws login --profile bootcamp) y VIGIA_BUCKET en .env.
"""
import csv
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from shapely.geometry import shape
from sklearn.neighbors import KDTree

from ee_espacios import RADIO_M
from ee_grilla import PASO_M
# Los textos de los factores, los niveles y los límites son los mismos de siempre (no se usa Earth Engine aquí)
from ee_modelo_riesgo import (ANCHO_PNG, CORTES, INUND_MAX_ALTURA_M, INUND_MAX_DIST_M, INUND_MIN_CUENCA_KM2,
                              INUND_VALOR, LIMITACIONES, PALETA, PARTES_PNG, RIESGO_EXPLICACION, UMBRAL_CONSTRUIDA,
                              UMBRAL_PNG, _y_mercator, armar_factores, coma, guardar_niveles, nivel)
from ee_tabla_entrenamiento import DATA, ESCALA, leer

SAGEMAKER = DATA / "sagemaker"
ARCHIVOS = {"metricas.json": "modelo/metricas.json", "riesgo_sectores.json": "predicciones/riesgo_sectores.json",
            "riesgo_grilla.csv": "predicciones/riesgo_grilla.csv"}
PERFIL = "bootcamp"   # perfil de la AWS CLI del proyecto (en las PCs)


def descargar():
    """Baja del bucket los tres archivos que dejó el notebook."""
    bucket = os.getenv("VIGIA_BUCKET")
    if not bucket:
        raise SystemExit("Falta VIGIA_BUCKET en .env (el nombre del bucket de VIGÍA).")
    SAGEMAKER.mkdir(exist_ok=True)
    for nombre, clave in ARCHIVOS.items():
        orden = ["aws", "s3", "cp", f"s3://{bucket}/{clave}", str(SAGEMAKER / nombre), "--only-show-errors",
                 "--profile", PERFIL, "--region", os.getenv("AWS_REGION", "us-east-2")]
        if subprocess.run(orden).returncode != 0:
            raise SystemExit(f"No se pudo bajar {clave}. ¿Venció la sesión? aws login --profile {PERFIL}")
        print(f"   bajado {clave}")


def leer_json(nombre):
    ruta = SAGEMAKER / nombre
    if not ruta.exists():
        raise SystemExit(f"Falta {ruta}. Corre el notebook en SageMaker y luego este script con --descargar.")
    return json.loads(ruta.read_text(encoding="utf-8"))


def leer_grilla():
    """Longitud, latitud y riesgo (modelo + regla de inundación) de cada punto de la grilla."""
    with open(SAGEMAKER / "riesgo_grilla.csv", encoding="utf-8") as fh:
        filas = [(float(f["lon"]), float(f["lat"]), float(f["riesgo"])) for f in csv.DictReader(fh)]
    return tuple(np.array(c) for c in zip(*filas))


def actualizar_espacios(fecha):
    """Vuelve a calcular, con el modelo nuevo, el índice alrededor de cada espacio abierto (función punto_seguro).

    El índice es el promedio de los puntos de la grilla a menos de 100 m. Lo que no depende del modelo
    (si hay terreno inundable cerca y la distancia a la quebrada) queda como lo dejó scripts/ee_espacios.py.
    """
    ruta = DATA / "puntos_seguros.geojson"
    if not ruta.exists():
        return
    espacios = json.loads(ruta.read_text(encoding="utf-8"))
    lon, lat, riesgo = leer_grilla()
    a_metros = np.array([111_320 * math.cos(math.radians(lat.mean())), 110_574])
    arbol = KDTree(np.c_[lon, lat] * a_metros)
    antes, sin_puntos = 0, 0
    for f in espacios["features"]:
        p = f["properties"]
        if "riesgo" not in p:   # fuera del área del modelo
            continue
        antes += p["apto"]
        cerca = arbol.query_radius([np.array(f["geometry"]["coordinates"][:2]) * a_metros], r=RADIO_M)[0]
        if not len(cerca):
            sin_puntos += 1
            continue
        medio = float(riesgo[cerca].mean())
        p["riesgo"] = round(medio * 100)
        otros = [x for x in p["motivo"].split("; ") if not x.startswith("riesgo ")]   # inundable, quebrada cerca
        motivos = ([f"riesgo {p['riesgo']}/100 alrededor"] if medio >= CORTES[0] else []) + otros
        p["apto"] = not motivos
        p["motivo"] = "riesgo bajo, no inundable y lejos de quebradas" if p["apto"] else "; ".join(motivos)
    espacios["modelo_fecha"] = fecha
    espacios["modelo"] = (f"Entrenado en Amazon SageMaker. El índice de cada lugar es el promedio de los puntos de la "
                          f"grilla (uno cada {PASO_M} m) a menos de {RADIO_M} m.")
    ruta.write_text(json.dumps(espacios, ensure_ascii=False), encoding="utf-8")
    aptos = sum(f["properties"]["apto"] for f in espacios["features"])
    print(f"✔ {ruta.name}: {len(espacios['features'])} lugares, {aptos} aptos (antes {antes})"
          + (f" · {sin_puntos} sin puntos de la grilla cerca: quedan como estaban" if sin_puntos else ""))


def pintar_png(limites, ruta):
    """Dibuja el índice de cada punto de la grilla en un PNG (EPSG:3857) que la web pone sobre el mapa.

    Cada punto se pinta como un cuadrito del tamaño de la grilla; por debajo del corte de "bajo" queda
    transparente. Los colores van de verde a ámbar a rojo, como los niveles.
    """
    lon, lat, riesgo = leer_grilla()
    oeste, sur, este, norte = limites
    ys, yn = _y_mercator(sur), _y_mercator(norte)
    ancho = ANCHO_PNG
    alto = math.ceil(round(ancho * (yn - ys) / math.radians(este - oeste)) / PARTES_PNG) * PARTES_PNG  # igual que antes
    y_merc = np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))
    px = np.floor((lon - oeste) / (este - oeste) * ancho).astype(int)
    py = np.floor((yn - y_merc) / (yn - ys) * alto).astype(int)

    # Colores: 0 = verde, 0,5 = ámbar, 1 = rojo
    paleta = np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in PALETA], dtype=float)
    t = np.clip(riesgo, 0, 1)[:, None]
    color = np.where(t < 0.5, paleta[0] + (paleta[1] - paleta[0]) * t / 0.5,
                     paleta[1] + (paleta[2] - paleta[1]) * (t - 0.5) / 0.5).round().astype(np.uint8)

    # Medio lado del cuadrito, en píxeles: la separación de la grilla llevada a la imagen
    lado = PASO_M / (111_320 * math.cos(math.radians((sur + norte) / 2))) / (este - oeste) * ancho
    medio = max(1, math.ceil(lado / 2))
    lienzo = np.zeros((alto, ancho, 4), dtype=np.uint8)
    for i in np.argsort(riesgo):          # los índices más altos se pintan al final
        if riesgo[i] < UMBRAL_PNG:
            continue
        y0, y1, x0, x1 = max(py[i] - medio + 1, 0), py[i] + medio, max(px[i] - medio + 1, 0), px[i] + medio
        lienzo[y0:y1, x0:x1, :3], lienzo[y0:y1, x0:x1, 3] = color[i], 255
    Image.fromarray(lienzo, "RGBA").save(ruta, optimize=True)
    print(f"✔ {ruta.name}: {ancho} × {alto} px, {int((riesgo >= UMBRAL_PNG).sum())} puntos pintados")


def comparar(antes, sectores):
    """Cuánto cambió el índice de cada sector frente al que había (para revisar que no haya un error en los datos)."""
    pares = [(antes[f["properties"]["id"]], f["properties"]["riesgo"], f["properties"]["nombre"])
             for f in sectores["features"] if antes.get(f["properties"]["id"]) is not None]
    if len(pares) < 3:
        return
    a, b = np.array([p[0] for p in pares]), np.array([p[1] for p in pares])
    orden = np.corrcoef(a.argsort().argsort(), b.argsort().argsort())[0, 1]
    cambian = sum(nivel(x) != nivel(y) for x, y in zip(a, b))
    print(f"\nFrente al índice anterior: el orden de los sectores se parece en {orden:.2f} (1 = idéntico) · "
          f"cambio medio {np.abs(a - b).mean() * 100:.1f} puntos · {cambian} sectores cambian de nivel")
    for x, y, nombre in sorted(pares, key=lambda p: -abs(p[0] - p[1]))[:5]:
        print(f"   {nombre:28} {round(x * 100):3} → {round(y * 100):3}"
              + (f"  ({nivel(x)} → {nivel(y)})" if nivel(x) != nivel(y) else ""))


def main():
    if "--descargar" in sys.argv:
        descargar()
    m, r = leer_json("metricas.json"), leer_json("riesgo_sectores.json")
    en_sagemaker = bool(m["entorno"].get("instancia"))
    if not en_sagemaker:
        print("⚠ Estos resultados NO salieron de SageMaker (corrida de prueba). Se anota así en el archivo.")
    if list(m["parametros"]["cortes"]) != list(CORTES) or m["parametros"]["inund_valor"] != INUND_VALOR:
        raise SystemExit("Los cortes o el valor de inundación del notebook no son los de ee_modelo_riesgo.py.")

    # 1) Riesgo de cada sector
    sectores = leer("sectores")
    antes = {f["properties"]["id"]: f["properties"].get("riesgo") for f in sectores["features"]}
    por_id = {s["id"]: s for s in r["sectores"]}
    for f in sectores["features"]:
        p, s = f["properties"], por_id.get(f["properties"]["id"])
        for campo in ("riesgo", "riesgo_modelo", "pct_inundable", "peligro_principal", "riesgo_sin_zona_construida"):
            p[campo] = s[campo] if s else None
        if s and nivel(s["riesgo"]) != s["nivel"]:
            raise SystemExit(f"El nivel de {p['nombre']} no coincide con el del notebook.")
    sin_riesgo = [f["properties"]["nombre"] for f in sectores["features"] if f["properties"]["riesgo"] is None]
    if sin_riesgo:
        print(f"⚠ Sectores sin riesgo en los resultados: {sin_riesgo}")

    # 2) Factores de cada sector (frases cortas con los valores del terreno)
    importancia, version, distrito = m["importancia_variables"], m["version_elegida"], m["distrito"]
    factores_base = {"bandas": version["variables"], "importancia": importancia, "signo": m["signo"],
                     "distrito": distrito, "valores_sector": {s["id"]: s["valores"] for s in r["sectores"]}}
    armar_factores(sectores, factores_base)

    # 3) Mapa del índice punto por punto
    limite = leer("limite")
    limites = [round(x, 6) for x in shape(limite["features"][0]["geometry"]).bounds]
    pintar_png(limites, DATA / "riesgo.png")

    # 4) Métricas y textos para la página "Cómo funciona la IA"
    dificiles = dict(m["prueba_negativos_dificiles"])
    dificiles["como_se_mide"] = ("AUC promedio ± desviación de los 5 grupos de la validación espacial, igual que el AUC "
                                 "principal: en cada grupo, positivos del INGEMMET contra negativos difíciles de esa zona.")
    dificiles["que_significa"] = (
        f"Probamos el sistema (modelo + regla de inundación) en {dificiles['n_negativos_dificiles']} lugares donde vive "
        f"gente y que el INGEMMET no marca como zona de huaico o inundación. Marcó como riesgo (≥ 0,5) el "
        f"{dificiles['pct_dificiles_marcados_riesgo']:.0f} % de ellos (el modelo solo, el "
        f"{dificiles['modelo_solo']['pct_dificiles_marcados_riesgo']:.0f} %). Al separarlos de los huaicos e inundaciones "
        f"registrados por el INGEMMET logra un AUC de {coma(dificiles['auc'], 2)} ± {coma(dificiles['auc_desviacion'], 2)} "
        "(1 = perfecto, 0,5 = al azar). Ojo: que el INGEMMET no haya mapeado un lugar no garantiza que sea seguro; "
        "solo mapeó 6 zonas de inundación en el distrito, así que varios de estos 'negativos' junto al río "
        "probablemente sí son inundables.")
    menos_puntos = min(r["sectores"], key=lambda s: s["puntos_donde_vive_gente"] or s["puntos"])
    n_menos = menos_puntos["puntos_donde_vive_gente"] or menos_puntos["puntos"]
    limitaciones = LIMITACIONES + [
        f"La lluvia (CHIRPS) pesa {importancia.get('lluvia_ene_mar', 0):.0f} % en el modelo, pero viene en cuadros "
        f"de unos 5 km y solo tiene {m['puntos']['valores_distintos_de_lluvia']} valores distintos en el distrito: "
        "más que lluvia, puede estar marcando la ubicación (qué parte del distrito es).",
        f"La variable agua_historica (agua vista por satélite desde 1984) casi no aporta: pesa "
        f"{coma(importancia.get('agua_historica', 0), 1)} % porque casi no varía en los lugares de ejemplo.",
        f"El índice de cada sector sale de puntos tomados cada {PASO_M} m, no de todo el terreno. El sector con menos "
        f"puntos donde vive gente ({menos_puntos['nombre']}) tiene solo {n_menos}: ahí el índice es menos firme.",
    ]
    donde = ("entrenado en un notebook de Amazon SageMaker" if en_sagemaker
             else "corrida de prueba fuera de SageMaker")
    metricas_json = {
        "fecha": m["fecha"],
        "modelo": {"algoritmo": f"Random Forest (scikit-learn {m['entorno']['scikit_learn']}), {donde}",
                   "entrenado_en": m["entorno"]["servicio"], "instancia": m["entorno"]["instancia"],
                   "cuaderno": "notebooks/entrenar.ipynb",
                   "arboles": m["parametros"]["arboles"], "min_puntos_por_hoja": m["parametros"]["min_puntos_por_hoja"],
                   "semilla": m["parametros"]["semilla"], "pixel_m": ESCALA, "grilla_m": PASO_M,
                   "salida": "probabilidad de la clase 1 (promedio de lo que estima cada árbol para 'huaico/inundación')"},
        "version_elegida": version,
        "validacion_espacial": {"bloque_km": m["parametros"]["bloque_km"], "grupos": m["parametros"]["grupos"],
                                "se_mide_con": "positivos del INGEMMET y negativos al azar (no puntos de Sentinel)",
                                "nota": "Solo el modelo (Random Forest), sin la regla de inundación.",
                                **m["validacion_espacial"]},
        "validacion_espacial_con_inundacion": {
            "nota": "La misma validación con la regla de inundación encima del modelo: es lo que se ve en el mapa. "
                    "La regla no se entrena, así que no ve los datos de prueba.",
            **m["validacion_espacial_con_inundacion"]},
        "componente_inundacion": {
            "regla": f"Un píxel es inundable si está a menos de {INUND_MAX_ALTURA_M} m sobre el cauce y a menos de "
                     f"{INUND_MAX_DIST_M} m de un cauce con más de {INUND_MIN_CUENCA_KM2} km² de cuenca (MERIT Hydro): "
                     "entran el Rímac y el Huaycoloro; las quebradas quedan para el modelo.",
            "riesgo_del_pixel": f"el mayor entre la probabilidad del modelo y {INUND_VALOR} si es inundable",
            "max_altura_m": INUND_MAX_ALTURA_M, "max_dist_m": INUND_MAX_DIST_M,
            "min_cuenca_km2": INUND_MIN_CUENCA_KM2, "valor": INUND_VALOR,
            "valor_nota": "0,8 es un valor elegido por el equipo, no calculado con datos.",
            "por_que": "El INGEMMET mapeó solo 6 zonas de inundación en el distrito y los ejemplos de radar "
                       "(Sentinel-1) se quitaron del entrenamiento, así que el modelo aprende bien los huaicos de "
                       "quebrada pero no el desborde del río: sin la regla, Huachipa y Cajamarquilla salen en riesgo bajo.",
            "puntos_de_ejemplo_inundables": m["puntos"]["inundables"],
        },
        "validacion_al_azar": {"nota": "Puntos repartidos al azar: puntos vecinos quedan en entrenamiento y prueba, "
                                       "por eso sale más alta. Solo sirve para mostrar la diferencia.",
                               **m["validacion_al_azar"]},
        "comparacion_versiones": m["comparacion_versiones"],
        "prueba_negativos_dificiles": dificiles,
        "importancia_variables": importancia,
        "puntos": {c: m["puntos"][c] for c in ("total", "por_clase", "por_fuente", "usados_en_modelo_final")},
        "grilla": {"paso_m": PASO_M, **m["grilla"], "menos_puntos_en_un_sector": n_menos,
                   "sector_con_menos_puntos": menos_puntos["nombre"]},
        "riesgo_sector": {"como": f"promedio del riesgo de los puntos de la grilla (uno cada {PASO_M} m; en cada punto, el "
                                  "mayor entre el modelo y la regla de inundación) que tienen más de "
                                  f"{UMBRAL_CONSTRUIDA * 100:.0f} % de zona construida (donde vive gente); si el sector "
                                  "no tiene ninguno, promedio de todo el sector",
                          "riesgo_explicacion": RIESGO_EXPLICACION,
                          "peligro_principal": "'inundación' si en el sector pesa más la regla de inundación "
                                               "(% inundable × valor) que la probabilidad del modelo; si no, 'huaico'",
                          "promedio_distrito_zona_construida": round(distrito["riesgo_mean"], 3),
                          "promedio_distrito_solo_modelo": round(distrito["prob_mean"], 3),
                          "pct_zona_construida_inundable": round(100 * distrito["inundable_mean"], 1)},
        "png": {"archivo": "riesgo.png", "limites": limites, "crs": "EPSG:3857", "transparente_bajo": UMBRAL_PNG,
                "puntos_cada_m": PASO_M},
        "limites": limitaciones,
        "factores_base": factores_base,
    }
    guardar_niveles(sectores, metricas_json)  # pone el nivel y escribe sectores.geojson y modelo_metricas.json

    # 5) Espacios abiertos: el índice alrededor de cada uno, con el modelo nuevo
    actualizar_espacios(m["fecha"])

    comparar(antes, sectores)
    print("\nLos 5 sectores con el índice más alto:")
    for p in sorted((f["properties"] for f in sectores["features"] if f["properties"]["riesgo"] is not None),
                    key=lambda p: -p["riesgo"])[:5]:
        print(f"   {p['nombre']:28} índice {round(p['riesgo'] * 100):3}/100 ({p['nivel']}) · {'; '.join(p['factores'])}")
    v, c = metricas_json["validacion_espacial"], metricas_json["validacion_espacial_con_inundacion"]
    print(f"\nModelo ({donde}, {m['fecha']}): AUC espacial {v['promedio']['auc']:.3f} ± {v['desviacion']['auc']:.3f}; "
          f"con la regla de inundación {c['promedio']['auc']:.3f} ± {c['desviacion']['auc']:.3f}")
    print("✔ data/sectores.geojson, data/modelo_metricas.json y data/riesgo.png")


if __name__ == "__main__":
    main()
