import csv, hashlib, io, json, re, urllib.request, zipfile
from pathlib import Path
URL="https://www.manythings.org/anki/spa-eng.zip"
def build(raw):
    z=zipfile.ZipFile(io.BytesIO(raw))
    names=[n for n in z.namelist() if n.rsplit("/",1)[-1]=="spa.txt"]
    if len(names)!=1: raise ValueError("Unexpected archive")
    rows=[]; seen=set()
    for row in csv.reader(io.StringIO(z.read(names[0]).decode("utf-8-sig")),delimiter="\t",quoting=csv.QUOTE_NONE):
        if len(row)!=3: continue
        en,es,credit=row
        if not (2<=len(en.split())<=12 and 2<=len(es.split())<=14 and max(len(en),len(es))<=100): continue
        if not re.search(r"CC-BY 2\.0",credit,re.I) or len(re.findall(r"#\d+",credit))<2: continue
        key=(es.casefold(),en.casefold())
        if key in seen: continue
        seen.add(key); rows.append([es,en,credit])
    rows.sort(key=lambda r:hashlib.sha256((r[0]+"\t"+r[1]).encode()).hexdigest())
    return rows[:10000]
if __name__=="__main__":
    req=urllib.request.Request(URL,headers={"User-Agent":"SpanishCompanion/1.0 educational corpus builder"})
    with urllib.request.urlopen(req,timeout=90) as f: raw=f.read(50_000_001)
    if len(raw)>50_000_000: raise ValueError("Archive too large")
    rows=build(raw)
    if len(rows)<1000: raise ValueError("Insufficient attributed records")
    out=Path("research/output");out.mkdir(parents=True,exist_ok=True)
    data=json.dumps(rows,ensure_ascii=False,separators=(",",":")).encode()
    (out/"sentences.json").write_bytes(data)
    (out/"manifest.json").write_text(json.dumps({"source":URL,"original_source":"https://tatoeba.org","license":"CC BY 2.0 FR","license_url":"https://creativecommons.org/licenses/by/2.0/fr/","region":"unspecified general Spanish","records":len(rows),"source_sha256":hashlib.sha256(raw).hexdigest(),"data_sha256":hashlib.sha256(data).hexdigest(),"selection":"short sentences, attribution required, deduplicated, deterministic hash sample; not human reviewed"},indent=2))
    print(len(rows),"attributed pairs")
