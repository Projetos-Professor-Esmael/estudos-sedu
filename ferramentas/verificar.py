#!/usr/bin/env python3
"""Verificador de questões do site SEDU.

Confere, sem alterar nada:
- fonte única (ferramentas/questoes.json) x banco x flashcards x dias HTML/MD
  (alternativas e letra do gabarito idênticas nas quatro cópias);
- distribuição de letras por dia e sinal "correta é a mais longa";
- Markdown cru vazado no HTML, referências .md, alert() no banco.

Uso: python3 ferramentas/verificar.py   (sai 1 se houver divergência)
"""
import collections
import html as htmlmod
import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
LETRAS = "ABCDE"
erros, avisos = [], []


def array_js(caminho, nome):
    m = re.search(rf"const {nome}=(\[.*?\]);\n", caminho.read_text(encoding="utf-8"), re.S)
    return json.loads(m.group(1)) if m else None


def main():
    qs = json.loads((RAIZ / "ferramentas/questoes.json").read_text(encoding="utf-8"))
    banco = array_js(RAIZ / "banco-questoes/index.html", "Q")
    cards = array_js(RAIZ / "flashcards.html", "CARDS")
    if banco != qs:
        erros.append("banco-questoes diverge de ferramentas/questoes.json (rode gerar.py)")
    por_id = {q["id"]: q for q in qs}
    for c in cards or []:
        q = por_id.get(c["id"])
        if not q or c["alts"] != q["alts"] or c["letra"] != q["letra"]:
            erros.append(f"flashcard {c['id']} diverge da fonte única")

    for dia in sorted({q["dia"] for q in qs}):
        qs_dia = sorted([q for q in qs if q["dia"] == dia], key=lambda q: q["n"])
        pasta = RAIZ / f"dia-{dia:02d}"
        esperado = [(LETRAS[i], alt) for q in qs_dia for i, alt in enumerate(q["alts"])]
        for nome in ("questoes.html", "questoes.md"):
            p = pasta / nome
            if not p.exists():
                continue
            padrao = r"\(([A-E])\)[ \t]*([^\n<]*)" if nome.endswith(".html") else r"\(([A-E])\)[ \t]*([^\n]*)"
            achados = [(l, htmlmod.unescape(a).strip())
                       for l, a in re.findall(padrao, p.read_text(encoding="utf-8"))]
            if achados != esperado:
                erros.append(f"{p.relative_to(RAIZ)}: alternativas divergem da fonte única")
        gab = {q["n"]: q["letra"] for q in qs_dia}
        for nome in ("gabarito-comentado.html", "gabarito-comentado.md"):
            p = pasta / nome
            if not p.exists():
                continue
            t = p.read_text(encoding="utf-8")
            pares = [(int(n), l) for n, l in re.findall(r"\|\s*(\d{1,2})\s*\|\s*([A-E])\s*\|", t)]
            pares += [(int(n), l) for n, l in re.findall(r"<p>(\d{1,2})\s*&nbsp;\|&nbsp;\s*([A-E])</p>", t)]
            if "Gabarito rápido" in t:
                pares += [(int(n), l) for n, l in re.findall(r"\b(\d{1,2})-([A-E])\b", t)]
            pares += [(int(n), l) for n, l in re.findall(r"(?:\*\*|<strong>)(\d{1,2})\. \(([A-E])\)", t)]
            pares += [(int(n), l) for n, l in re.findall(r"(?:\*\*|<strong>)(\d{1,2})\. Gabarito: ([A-E])", t)]
            pares += [(int(n), l) for n, l in re.findall(r"(?:\*\*|<strong>)(\d{1,2})\. ([A-E])(?=[\s—–-])", t)]
            # tabela HTML já formatada
            pares += [(int(n), l) for n, l in re.findall(r"<tr><td>(\d{1,2})</td><td>([A-E])</td></tr>", t)]
            for n, l in pares:
                if gab.get(n) != l:
                    erros.append(f"{p.relative_to(RAIZ)}: questão {n} gabarito {l}, fonte diz {gab.get(n)}")
        dist = collections.Counter(q["letra"] for q in qs_dia)
        longa = sum(1 for q in qs_dia
                    if len(q["alts"][LETRAS.index(q["letra"])]) > max(
                        len(a) for i, a in enumerate(q["alts"]) if i != LETRAS.index(q["letra"])))
        print(f"Dia {dia:02d}: letras {dict(sorted(dist.items()))} · correta mais longa em {longa}/{len(qs_dia)}")
        if max(dist.values()) - min(dist.get(l, 0) for l in LETRAS) > 4:
            avisos.append(f"Dia {dia:02d}: letras desbalanceadas {dict(sorted(dist.items()))}")
        if longa > len(qs_dia) * 0.6:
            avisos.append(f"Dia {dia:02d}: correta é a mais longa em {longa}/{len(qs_dia)} — sinal para o aluno")

    for p in sorted(RAIZ.glob("dia-*/*.html")):
        t = p.read_text(encoding="utf-8")
        if "**" in t or "|---" in t:
            erros.append(f"{p.relative_to(RAIZ)}: Markdown cru no HTML")
        if re.search(r"\b[\w-]+\.md\b", t):
            erros.append(f"{p.relative_to(RAIZ)}: referência .md sem virar link HTML")
    if "alert(" in (RAIZ / "banco-questoes/index.html").read_text(encoding="utf-8"):
        erros.append("banco-questoes ainda usa alert()")

    for a in avisos:
        print("AVISO:", a)
    for e in erros:
        print("ERRO:", e)
    print(f"\n{len(qs)} questões · {len(erros)} erro(s) · {len(avisos)} aviso(s)")
    return 1 if erros else 0


if __name__ == "__main__":
    sys.exit(main())
