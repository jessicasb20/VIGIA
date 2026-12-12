"""Bloque A: exporta desde Earth Engine la grilla que el notebook de SageMaker usa para predecir.

El modelo se entrena en SageMaker (notebooks/entrenar.ipynb), que no tiene Earth Engine. Por eso
este script deja en dos CSV todo lo que el notebook necesita:

  1. Arma una grilla de puntos cada 60 m dentro del distrito (en la PC, con shapely).
  2. Anota en qué sector cae cada punto y si está dentro de una zona de huaico o inundación
     mapeada por el INGEMMET (sirve para la prueba "donde vive gente").
  3. Lee en Earth Engine, en cada punto, las mismas 9 variables de la tabla de entrenamiento y
     la regla de inundación (inundable = 1 o 0). Se lee a 30 m, igual que la tabla de entrenamiento.
  4. Guarda data/grilla.csv.
  5. Vuelve a leer los puntos de data/entrenamiento.csv para comprobar que los valores coinciden
     con los de la tabla, y le agrega la columna "inundable" (la regla de inundación en cada
     punto de ejemplo). No cambia ninguna otra columna ni el orden de las filas.

Se corre una sola vez (tarda unos minutos); después hay que subir los dos CSV al bucket:
    uv run python scripts/ee_grilla.py
"""
import csv
import math
import os
import time
from concurrent.futures import ThreadPoolExecutor

import ee
import numpy as np
import shapely
from shapely.geometry import shape
from shapely.ops import unary_union

# Reutiliza las variables del terreno y la regla de inundación (importar no vuelve a correr esos scripts)
from ee_modelo_riesgo import zona_inundable
from ee_tabla_entrenamiento import BANDAS, DATA, ESCALA, TIPOS_INGEMMET, leer, variables

# ----------------------------- parámetros ajustables -----------------------------
PASO_M = 60          # separación entre puntos de la grilla
POR_PEDIDO = 4000    # puntos por consulta a Earth Engine (el tope es 5000 por respuesta)
HILOS = 4            # consultas a la vez
TOLERANCIA = 0.01    # diferencia máxima aceptada entre la tabla de entrenamiento y la nueva lectura
# ----------------------------------------------------------------------------------

COLUMNAS = BANDAS + ["inundable"]


def armar_grilla(distrito):
    """Puntos cada PASO_M metros dentro del distrito, ordenados por filas de sur a norte."""
    oeste, sur, este, norte = distrito.bounds
    paso_lat = PASO_M / 110_574
    paso_lon = PASO_M / (111_320 * math.cos(math.radians((sur + norte) / 2)))
    lon, lat = np.meshgrid(np.arange(oeste + paso_lon / 2, este, paso_lon),
                           np.arange(sur + paso_lat / 2, norte, paso_lat))
    lon, lat = lon.ravel().round(6), lat.ravel().round(6)
    shapely.prepare(distrito)
    dentro = shapely.contains_xy(distrito, lon, lat)
    return lon[dentro], lat[dentro]


def sector_de_cada_punto(sectores, lon, lat):
    """Id del sector donde cae cada punto ("" si no cae en ninguno)."""
    sector = np.full(len(lon), "", dtype=object)
    for f in sectores["features"]:
        geom = shape(f["geometry"]).buffer(0)
        shapely.prepare(geom)
        sector[shapely.contains_xy(geom, lon, lat) & (sector == "")] = f["properties"]["id"]
    return sector


def dentro_de_zonas_ingemmet(lon, lat):
    """1 si el punto cae en una zona de huaico o inundación mapeada por el INGEMMET, 0 si no."""
    procesos = leer("ingemmet/procesos")
    zonas = unary_union([shape(f["geometry"]).buffer(0) for f in procesos["features"]
                         if f["properties"].get("tipo") in TIPOS_INGEMMET])
    shapely.prepare(zonas)
    return shapely.contains_xy(zonas, lon, lat).astype(int)


def leer_en_puntos(img, lon, lat):
    """Valor de cada banda de la imagen en cada punto, leído a ESCALA metros.

    Devuelve {índice del punto: [valores en el orden de COLUMNAS]}. Los puntos donde a alguna
    banda le falta el dato no aparecen (lo mismo pasa al armar la tabla de entrenamiento).
    """
    def pedido(inicio):
        fin = min(inicio + POR_PEDIDO, len(lon))
        fc = ee.FeatureCollection([ee.Feature(ee.Geometry.Point([float(lon[i]), float(lat[i])]), {"i": i})
                                   for i in range(inicio, fin)])
        consulta = (img.reduceRegions(collection=fc, reducer=ee.Reducer.first(), scale=ESCALA, tileScale=4)
                    .reduceColumns(ee.Reducer.toList(len(COLUMNAS) + 1), ["i"] + COLUMNAS).get("list"))
        for intento in range(4):
            try:
                return consulta.getInfo()
            except ee.EEException as err:  # Earth Engine a veces corta por tiempo o por demasiadas consultas
                print(f"   puntos {inicio}-{fin}: {str(err)[:90]}; reintento {intento + 1}")
                time.sleep(15 * (intento + 1))
        raise SystemExit(f"Earth Engine no respondió para los puntos {inicio}-{fin}")

    valores, inicios = {}, list(range(0, len(lon), POR_PEDIDO))
    with ThreadPoolExecutor(max_workers=HILOS) as hilos:
        for n, filas in enumerate(hilos.map(pedido, inicios), 1):
            valores.update({int(f[0]): f[1:] for f in filas})
            print(f"   {n}/{len(inicios)} consultas", end="\r")
    print()
    return valores


def corto(v):
    """Número con 4 decimales como máximo y sin ceros de sobra: 725, 7.271, 0.0009."""
    return f"{v:.4f}".rstrip("0").rstrip(".")


def guardar_grilla(lon, lat, sector, en_zona, valores):
    columnas = ["lon", "lat", "sector_id"] + COLUMNAS + ["zona_ingemmet"]
    with open(DATA / "grilla.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(columnas)
        for i in sorted(valores):
            v = valores[i]
            w.writerow([f"{lon[i]:.6f}", f"{lat[i]:.6f}", sector[i]] + [corto(x) for x in v[:-1]]
                       + [int(v[-1]), int(en_zona[i])])


def revisar_y_completar_entrenamiento(img):
    """Compara la tabla de entrenamiento con una lectura nueva y le agrega la columna 'inundable'."""
    ruta = DATA / "entrenamiento.csv"
    with open(ruta, encoding="utf-8", newline="") as fh:
        lector = csv.DictReader(fh)
        columnas, filas = list(lector.fieldnames), list(lector)
    lon = np.array([float(f["lon"]) for f in filas])
    lat = np.array([float(f["lat"]) for f in filas])
    valores = leer_en_puntos(img, lon, lat)
    if len(valores) != len(filas):
        raise SystemExit(f"Earth Engine devolvió {len(valores)} de {len(filas)} puntos de entrenamiento: no se cambia nada.")

    print("Diferencia máxima entre la tabla de entrenamiento y esta lectura:")
    peor = 0.0
    for k, b in enumerate(BANDAS):
        dif = max(abs(float(f[b]) - valores[i][k]) for i, f in enumerate(filas))
        peor = max(peor, dif)
        print(f"   {b:20} {dif:.6f}")
    if peor > TOLERANCIA:
        raise SystemExit("Los valores no coinciden: la grilla no sería comparable con la tabla de entrenamiento. "
                         "No se cambia data/entrenamiento.csv.")

    for i, f in enumerate(filas):
        f["inundable"] = int(valores[i][-1])
    if "inundable" not in columnas:
        columnas.append("inundable")
    with open(ruta, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=columnas)
        w.writeheader()
        w.writerows(filas)
    print(f"✔ data/entrenamiento.csv: columna 'inundable' agregada "
          f"({sum(f['inundable'] for f in filas)} de {len(filas)} puntos son inundables)")


def main():
    ee.Initialize(project=os.getenv("EE_PROJECT"))
    limite = leer("limite")
    distrito = shape(limite["features"][0]["geometry"]).buffer(0)
    aoi = ee.Geometry(limite["features"][0]["geometry"])
    var = variables(aoi)
    img = var.select(BANDAS).addBands(zona_inundable(var))

    lon, lat = armar_grilla(distrito)
    sector = sector_de_cada_punto(leer("sectores"), lon, lat)
    en_zona = dentro_de_zonas_ingemmet(lon, lat)
    print(f"Grilla: {len(lon)} puntos cada {PASO_M} m · {int((sector == '').sum())} fuera de los sectores · "
          f"{int(en_zona.sum())} dentro de zonas del INGEMMET")

    print("Leyendo las variables de la grilla en Earth Engine (unos minutos)...")
    valores = leer_en_puntos(img, lon, lat)
    guardar_grilla(lon, lat, sector, en_zona, valores)
    con_dato = sorted(valores)
    construidos = sum(valores[i][BANDAS.index("frac_construida")] > 0.05 for i in con_dato)
    print(f"✔ data/grilla.csv: {len(con_dato)} puntos ({len(lon) - len(con_dato)} sin dato quedaron fuera) · "
          f"{construidos} donde vive gente · {sum(int(valores[i][-1]) for i in con_dato)} inundables")
    por_sector = {}
    for i in con_dato:
        if sector[i]:
            por_sector[sector[i]] = por_sector.get(sector[i], 0) + 1
    menor = min(por_sector, key=por_sector.get)
    print(f"   {len(por_sector)} sectores con puntos; el que menos tiene: {menor} ({por_sector[menor]} puntos)")

    print("\nComprobando la tabla de entrenamiento...")
    revisar_y_completar_entrenamiento(img)


if __name__ == "__main__":
    main()
