"""Integra a matriz do MacroDroid à base oficial sem substituir concursos iguais ou mais novos da CAIXA."""
import datetime
import json
import pathlib
import sys
import time
import urllib.request

URL = "https://raw.githubusercontent.com/siranildo518-coder/Matriz-Tor-Loterias/main/resultados.json"
MODALIDADES = {
    "lotofacil": ("LF", 15, 1, 25),
    "megasena": ("MS", 6, 1, 60),
    "quina": ("QN", 5, 1, 80),
    "lotomania": ("LM", 20, 0, 99),
    "diadesorte": ("DI", 7, 1, 31),
}

def ler_matriz():
    req = urllib.request.Request(URL + "?_thor=" + str(time.time_ns()), headers={"Accept": "application/json", "Cache-Control": "no-cache", "User-Agent": "Thor-Loterias"})
    with urllib.request.urlopen(req, timeout=12) as response:
        raw = json.load(response)
    loterias = {}
    for slug, (chave, qtd, minimo, maximo) in MODALIDADES.items():
        rows = []
        for concurso, item in raw.get(chave, {}).items():
            try:
                if not isinstance(item, dict) or not concurso.isdigit() or int(concurso) < 1:
                    continue
                dezenas = item.get("dezenas", [])
                if not isinstance(dezenas, list) or any(not str(n).strip().isdigit() or len(str(n).strip()) > 2 for n in dezenas):
                    continue
                dezenas = list(map(int, dezenas))
                if len(dezenas) != qtd or len(set(dezenas)) != qtd or not all(minimo <= n <= maximo for n in dezenas):
                    continue
                row = {"concurso": int(concurso), "dezenas": dezenas, "fonte": "Matriz MacroDroid"}
                for campo in ("data", "mesSorte", "dataColeta", "fonteData"):
                    if isinstance(item.get(campo), str) and item[campo].strip():
                        row[campo] = item[campo]
                if isinstance(item.get("dataApuracao"), str) and item["dataApuracao"].strip():
                    row["data"] = item["dataApuracao"]
                if isinstance(item.get("numeroConcursoProximo"),int) and item["numeroConcursoProximo"]>row["concurso"]:
                    row["numeroConcursoProximo"]=item["numeroConcursoProximo"]
                    if isinstance(item.get("dataProximoConcurso"),str) and item["dataProximoConcurso"]:
                        row["dataProximoConcurso"]=item["dataProximoConcurso"]
                    if isinstance(item.get("valorEstimadoProximoConcurso"),(int,float)) and item["valorEstimadoProximoConcurso"]>0:
                        row["valorEstimadoProximoConcurso"]=item["valorEstimadoProximoConcurso"]
                        row["fontePremio"]=item.get("fontePremio","CAIXA API")
                    if isinstance(item.get("acumulado"),bool): row["acumulado"]=item["acumulado"]
                if item.get("corrigidoPelaCaixa") is True: row["corrigidoPelaCaixa"]=True
                rows.append(row)
            except (TypeError, ValueError):
                continue
        loterias[slug] = sorted(rows, key=lambda x: x["concurso"], reverse=True)
    return loterias

def completar_data(destino, origem):
    item = dict(destino)
    if int(item.get("concurso", 0)) != int(origem.get("concurso", -1)):
        return item
    if not item.get("data") and origem.get("data"):
        item["data"] = origem["data"]
        if origem.get("fonteData"):
            item["fonteData"] = origem["fonteData"]
    if not item.get("dataColeta") and origem.get("dataColeta"):
        item["dataColeta"] = origem["dataColeta"]
    prox=origem.get("numeroConcursoProximo")
    if prox and (not item.get("numeroConcursoProximo") or item["numeroConcursoProximo"]==prox):
        for campo in ("numeroConcursoProximo","dataProximoConcurso","valorEstimadoProximoConcurso","fontePremio","acumulado"):
            if (item.get(campo) is None or (campo!="acumulado" and not item.get(campo))) and origem.get(campo) is not None:
                item[campo]=origem[campo]
    if origem.get("corrigidoPelaCaixa") is True and origem.get("dezenas"):
        item["dezenas"]=origem["dezenas"]
        if "listaDezenas" in item: item["listaDezenas"]=[f"{n:02d}" for n in origem["dezenas"]]
        item["corrigidoPelaCaixa"]=True
    return item

def integrar(mode):
    try:
        matriz = ler_matriz()
    except (OSError, ValueError, TypeError, AttributeError) as exc:
        print("MacroDroid indisponível; bases oficiais preservadas:", exc)
        return
    path = pathlib.Path("resultados-atualizados.json" if mode == "latest" else "historico-loterias.json")
    doc = json.loads(path.read_text(encoding="utf-8"))
    mudou = False
    for slug, rows in matriz.items():
        if not rows:
            continue
        if mode == "latest":
            current = doc.setdefault("resultados", {}).get(slug, {})
            if rows[0]["concurso"] > int(current.get("concurso", 0)):
                doc["resultados"][slug] = rows[0]
                mudou = True
                print(slug, "MacroDroid:", rows[0]["concurso"])
            elif rows[0]["concurso"] == int(current.get("concurso", 0)):
                item = completar_data(current, rows[0])
                if item != current:
                    doc["resultados"][slug] = item
                    mudou = True
        else:
            anteriores = doc.setdefault("loterias", {}).get(slug, [])
            joined = {int(row["concurso"]): row for row in rows}
            for row in anteriores:
                n = int(row["concurso"])
                joined[n] = completar_data(row, joined.get(n, {}))
            merged = sorted(joined.values(), key=lambda x: int(x["concurso"]), reverse=True)[:100]
            if merged != anteriores:
                doc["loterias"][slug] = merged
                mudou = True
    if mudou:
        doc["atualizadoEm"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        doc["fonte"] = "CAIXA e Matriz MacroDroid — resultados reais por modalidade"
        path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    integrar(sys.argv[1])
