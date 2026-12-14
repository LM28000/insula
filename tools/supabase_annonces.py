#!/usr/bin/env python3
"""Envoie les annonces du jour, l'historique et les fiches dans Supabase (table « annonces », voir supabase.sql).

Usage : python3 tools/supabase_annonces.py push      (après maj_annonces.py, fiches.py merge et build.py)
        python3 tools/supabase_annonces.py check     (lit ce qui est en ligne et compare)
        python3 tools/supabase_annonces.py pull      (recrée data/annoncesdata.js, data/historique.js et data/fiches/ depuis Supabase :
                                                      tests sur GitHub, nouvel ordinateur ; n'écrase rien d'existant sans --force)

Le code de groupe (le même que dans la page, rubrique « Liste commune ») est lu dans ~/.config/immobilier-tool/groupe,
ou dans la variable SB_GROUPE. Il ne doit jamais être dans le dépôt. Sans code : rien n'est envoyé, sortie sans erreur.
Adresse et clé publique du projet Supabase : celles de la page (src/js/21-shortlist-partage.js).
"""
import json, urllib.parse, os, re, sys, glob, datetime, urllib.request, urllib.error

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.expanduser("~/.config/immobilier-tool/groupe")


def conf():
    s = open(os.path.join(R, "src/js/21-shortlist-partage.js"), encoding="utf-8").read()
    m = re.search(r'const SB=\{url:"([^"]+)",key:"([^"]+)"\}', s)
    code = os.environ.get("SB_GROUPE") or (open(CFG, encoding="utf-8").read().strip() if os.path.exists(CFG) else "")
    return m.group(1).rstrip("/"), m.group(2), code


def load_js(p):
    s = open(os.path.join(R, p), encoding="utf-8").read(); return json.loads(s[s.index("{"):s.rindex("}") + 1])


def rows():
    ads, hist = load_js("data/annoncesdata.js"), load_js("data/historique.js")
    fich = {os.path.basename(p)[:-5]: json.load(open(p, encoding="utf-8")) for p in sorted(glob.glob(os.path.join(R, "data/fiches/*.json")))}
    ids = set()
    for v in ads.values():
        if isinstance(v, dict):
            for b in [v] + list((v.get("t") or {}).values()):
                ids |= {str(a[3]).split("/")[-1] for a in b.get("ventes", [])} | {str(a[4]).split("/")[-1] for a in b.get("ads", [])}
    sys.path.insert(0, os.path.join(R, "tools")); from fiches import ficx_tous
    out = [("ads", ads)] + hist_parts(hist) + [("ficx", ficx_tous(fich, ids))]
    for ck, c in fich.items(): out += parts(ck, c)
    # résumé de la nuit (écrit par tools/releve.mjs sur le serveur), pour la routine Claude du Mac (tools/matin-mac.sh le reprend)
    rp = os.path.join(R, "data/prive/resume-du-jour.json")
    if os.path.exists(rp): out.append(("resume", json.load(open(rp, encoding="utf-8"))))
    return out


# fiches d'une grande ville en plusieurs lignes : le 1er décembre 2026, les 6,7 Mo des fiches de Nantes ont dépassé le temps accordé
# à une requête par Supabase (statement timeout). Au-delà de 2,5 Mo, la ville est coupée en morceaux « fiches-<ville> », « fiches-<ville>--1 »…
# (4 au plus), chaque annonce toujours dans le même (selon son identifiant). Les morceaux inutiles sont envoyés vides, pour ne pas laisser
# traîner une ancienne copie. La page (24-fiches-annonces.js, 25-annonces-cloud.js) et pull les rassemblent.
PART_MAX, PART_TAILLE = 4, 2_500_000
def parts(ck, c):
    import zlib, math
    n = min(PART_MAX, max(1, math.ceil(len(json.dumps(c, ensure_ascii=False).encode("utf-8")) / PART_TAILLE)))
    if n == 1 and len(json.dumps(c, ensure_ascii=False)) < PART_TAILLE * 0.6: return [("fiches-" + ck, c)]
    P = [{} for _ in range(n)]
    for k, v in c.items(): P[zlib.crc32(str(k).encode()) % n][k] = v
    return [("fiches-" + ck + (f"--{i}" if i else ""), P[i] if i < n else {}) for i in range(PART_MAX)]


# historique des prix ({ville: {l|v: {annonce: …}}}) coupé de même : le 11 décembre 2026, ses 4,3 Mo dépassaient le temps accordé.
# « hist » garde le premier morceau (l'app Android 1.2.0, qui ne lit que lui, y voit une partie de l'historique), puis « hist--1 »…
def hist_parts(h):
    import zlib, math
    n = min(PART_MAX, max(1, math.ceil(len(json.dumps(h, ensure_ascii=False).encode("utf-8")) / PART_TAILLE)))
    P = [{} for _ in range(PART_MAX)]
    for ville, lv in h.items():
        if not isinstance(lv, dict): P[0][ville] = lv; continue
        for t, ann in lv.items():
            if not isinstance(ann, dict): P[0].setdefault(ville, {})[t] = ann; continue
            for k, v in ann.items(): P[zlib.crc32(str(k).encode()) % n].setdefault(ville, {}).setdefault(t, {})[k] = v
    return [("hist" + (f"--{i}" if i else ""), P[i]) for i in range(PART_MAX)]


def hist_join(by):
    H = {}
    for k in ["hist"] + [f"hist--{i}" for i in range(1, PART_MAX)]:
        for ville, lv in (by.get(k) or {}).items():
            if not isinstance(lv, dict): H[ville] = lv; continue
            for t, ann in lv.items():
                if isinstance(ann, dict): H.setdefault(ville, {}).setdefault(t, {}).update(ann)
                else: H.setdefault(ville, {})[t] = ann
    return H


def call(method, url, key, code, body=None, prefer=None):
    h = {"apikey": key, "x-groupe": code, "Content-Type": "application/json"}
    if prefer: h["Prefer"] = prefer
    req = urllib.request.Request(url, data=json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None, headers=h, method=method)
    with urllib.request.urlopen(req, timeout=60) as r: return r.read().decode("utf-8")


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    url, key, code = conf()
    if cmd not in ("push", "check", "pull"): print(__doc__); sys.exit(1)
    if len(code) < 12:
        print(json.dumps({"envoi": "aucun", "raison": f"pas de code de groupe (fichier {CFG})"}, ensure_ascii=False)); return
    base = url + "/rest/v1/annonces"
    if cmd == "check":
        try: got = json.loads(call("GET", base + "?select=cle,maj", key, code))
        except urllib.error.HTTPError as e: print(json.dumps({"erreur": e.code, "detail": e.read().decode()[:300]}, ensure_ascii=False)); sys.exit(1)
        print(json.dumps({"en_ligne": got}, ensure_ascii=False, indent=1)); return
    if cmd == "pull":
        # ligne par ligne : tout lire d'un coup dépasse le temps accordé aux requêtes par Supabase
        cles = [x["cle"] for x in json.loads(call("GET", base + "?select=cle", key, code))]
        by = {}
        for c_ in cles: by.update({x["cle"]: x["data"] for x in json.loads(call("GET", base + "?select=cle,data&cle=eq." + urllib.parse.quote(c_), key, code))})
        if "ads" not in by: print(json.dumps({"erreur": "rien dans Supabase"}, ensure_ascii=False)); sys.exit(1)
        force = "--force" in sys.argv; out = []
        def put(rel, txt):
            p = os.path.join(R, rel)
            if os.path.exists(p) and not force: out.append(rel + " (gardé)"); return
            os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w", encoding="utf-8").write(txt); out.append(rel)
        put("data/annoncesdata.js", "const ADS=" + json.dumps(by["ads"], ensure_ascii=False, separators=(",", ":")) + ";\n")
        put("data/historique.js", "const HIST=" + json.dumps(hist_join(by), ensure_ascii=False, separators=(",", ":")) + ";\n")
        F = {}
        for k, v in by.items():   # morceaux d'une même ville rassemblés (« fiches-nantes », « fiches-nantes--1 »…)
            if k.startswith("fiches-") and isinstance(v, dict): F.setdefault(k[7:].split("--")[0], {}).update(v)
        for ck, v in F.items(): put(f"data/fiches/{ck}.json", json.dumps(v, ensure_ascii=False, separators=(",", ":")))
        if "resume" in by: put("data/prive/resume-du-jour.json", json.dumps(by["resume"], ensure_ascii=False))
        print(json.dumps({"ecrits": out}, ensure_ascii=False, indent=1)); return
    res = {"envoyees": [], "erreurs": []}
    import time
    for cle, data in rows():
        ok, err = False, ""
        for essai in (1, 2, 3):   # une coupure ou un délai dépassé arrive parfois : on réessaie avant de signaler l'erreur
            try:
                call("POST", base + "?on_conflict=groupe,cle", key, code, {"groupe": code, "cle": cle, "data": data, "maj": datetime.datetime.now(datetime.timezone.utc).isoformat()}, prefer="resolution=merge-duplicates,return=minimal")
                res["envoyees"].append(f"{cle} ({len(json.dumps(data, ensure_ascii=False)) // 1024} Ko)" + (f", {essai}e essai" if essai > 1 else ""))
                ok = True; break
            except urllib.error.HTTPError as e:
                err = f"{cle} : HTTP {e.code} {e.read().decode()[:200]}"
                if e.code < 500 and e.code != 429: break   # refus définitif : inutile de réessayer
            except Exception as e:
                err = f"{cle} : {e}"
            if essai < 3: time.sleep(5 * essai)
        if not ok: res["erreurs"].append(err)
    print(json.dumps(res, ensure_ascii=False, indent=1))
    if res["erreurs"]: sys.exit(1)


if __name__ == "__main__":
    main()
