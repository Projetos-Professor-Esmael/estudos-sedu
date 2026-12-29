#!/usr/bin/env python3
"""Fonte única das questões: ferramentas/questoes.json.

Regenera, a partir dela: banco de questões (const Q), flashcards (const CARDS)
e as alternativas/gabaritos das páginas dos dias (HTML e Markdown), para as
quatro cópias nunca divergirem. Também formata Markdown cru que tenha vazado
para o HTML dos dias (tabelas, **negrito**, listas com "- ", refs .md).

Uso: python3 ferramentas/gerar.py
Depois confira com: python3 ferramentas/verificar.py
"""
import html as htmlmod
import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
LETRAS = "ABCDE"


def carregar():
    return json.loads((RAIZ / "ferramentas/questoes.json").read_text(encoding="utf-8"))


def gravar(caminho, texto):
    if caminho.read_text(encoding="utf-8") != texto:
        caminho.write_text(texto, encoding="utf-8")
        return True
    return False


def trocar_array(texto, nome, dados):
    novo = f"const {nome}=" + json.dumps(dados, ensure_ascii=False) + ";\n"
    texto2, n = re.subn(rf"const {nome}=\[.*?\];\n", lambda _: novo, texto, count=1, flags=re.S)
    if n != 1:
        raise SystemExit(f"array {nome} não encontrado")
    return texto2


def gerar_banco(qs):
    p = RAIZ / "banco-questoes/index.html"
    return gravar(p, trocar_array(p.read_text(encoding="utf-8"), "Q", qs))


def gerar_flashcards(qs):
    cards = []
    for q in qs:
        i = LETRAS.index(q["letra"])
        cards.append({
            "id": q["id"], "dia": q["dia"], "disciplina": q["disciplina"],
            "assunto": q["assunto"], "dificuldade": q["dificuldade"],
            "frente": (q["contexto"] + "\n" + q["enunciado"]) if q.get("contexto") else q["enunciado"],
            "verso": f"{q['letra']}) {q['alts'][i]}\n\n{q['comentario']}",
            "contexto": q.get("contexto", ""), "alts": q["alts"],
            "letra": q["letra"], "comentario": q["comentario"],
        })
    p = RAIZ / "flashcards.html"
    return gravar(p, trocar_array(p.read_text(encoding="utf-8"), "CARDS", cards))


def _alts_ordenadas(qs_dia):
    return [(LETRAS[i], alt) for q in qs_dia for i, alt in enumerate(q["alts"])]


def gerar_questoes_dia(qs_dia, pasta):
    """Substitui as 100 linhas (A)..(E) na ordem, no HTML e no Markdown."""
    mudados = []
    pares = _alts_ordenadas(qs_dia)
    for nome in ("questoes.html", "questoes.md"):
        p = pasta / nome
        if not p.exists():
            continue
        texto = p.read_text(encoding="utf-8")
        padrao = r"\(([A-E])\)[ \t]*([^\n<]*)" if nome.endswith(".html") else r"\(([A-E])\)[ \t]*([^\n]*)"
        achados = list(re.finditer(padrao, texto))
        if len(achados) != len(pares):
            print(f"AVISO {p}: {len(achados)} alternativas, esperado {len(pares)} — pulando")
            continue
        partes, pos = [], 0
        for m, (letra, alt) in zip(achados, pares):
            partes.append(texto[pos:m.start()])
            partes.append(f"({letra}) {htmlmod.escape(alt) if nome.endswith('.html') else alt}")
            pos = m.end()
        partes.append(texto[pos:])
        if gravar(p, "".join(partes)):
            mudados.append(str(p.relative_to(RAIZ)))
    return mudados


def gerar_gabarito_dia(qs_dia, pasta):
    """Atualiza a letra do gabarito nos formatos usados pelos dias."""
    mudados = []
    gab = {q["n"]: q["letra"] for q in qs_dia}
    for nome in ("gabarito-comentado.html", "gabarito-comentado.md"):
        p = pasta / nome
        if not p.exists():
            continue
        t = p.read_text(encoding="utf-8")
        # tabela crua | n | L |
        t = re.sub(r"(\|\s*)(\d{1,2})(\s*\|\s*)[A-E](\s*\|)",
                   lambda m: m.group(1) + m.group(2) + m.group(3) + gab.get(int(m.group(2)), "?") + m.group(4), t)
        # <p>n &nbsp;|&nbsp; L</p>
        t = re.sub(r"(<p>)(\d{1,2})(\s*&nbsp;\|&nbsp;\s*)[A-E](</p>)",
                   lambda m: m.group(1) + m.group(2) + m.group(3) + gab.get(int(m.group(2)), "?") + m.group(4), t)
        # gabarito rápido n-L
        if "Gabarito rápido" in t:
            t = re.sub(r"\b(\d{1,2})-[A-E]\b",
                       lambda m: f"{m.group(1)}-{gab.get(int(m.group(1)), '?')}", t)
        # comentários: **n. (L)** / <strong>n. (L)</strong> / **n. L** / <strong>n. L
        t = re.sub(r"(\*\*|<strong>)(\d{1,2})\. \(([A-E])\)",
                   lambda m: f"{m.group(1)}{m.group(2)}. ({gab.get(int(m.group(2)), '?')})", t)
        t = re.sub(r"(\*\*|<strong>)(\d{1,2})\. Gabarito: [A-E]",
                   lambda m: f"{m.group(1)}{m.group(2)}. Gabarito: {gab.get(int(m.group(2)), '?')}", t)
        t = re.sub(r"(\*\*|<strong>)(\d{1,2})\. [A-E](?=[\s—–-])",
                   lambda m: f"{m.group(1)}{m.group(2)}. {gab.get(int(m.group(2)), '?')}", t)
        if gravar(p, t):
            mudados.append(str(p.relative_to(RAIZ)))
    return mudados


def formatar_markdown_cru(texto):
    """Tabelas/negritos/listas Markdown vazados para o HTML viram HTML."""
    # tabela crua em <p class='mono'>| ... |</p> ou <p>| ... |<br>...</p>
    def tabela(linhas):
        celulas = [[c.strip() for c in l.strip().strip("|").split("|")] for l in linhas]
        celulas = [c for c in celulas if not all(set(x) <= set("-: ") for x in c)]
        if not celulas:
            return ""
        cab, corpo = celulas[0], celulas[1:]
        th = "".join(f"<th>{c}</th>" for c in cab)
        trs = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in linha) + "</tr>" for linha in corpo)
        return f'<table class="gabarito-tabela"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'

    texto = re.sub(r"(?:<p class='mono'>\|[^<]*</p>\s*){3,}",
                   lambda m: tabela(re.findall(r"\|[^<]*", m.group(0))), texto)
    texto = re.sub(r"<p>(\|[^<]*(?:<br>\|[^<]*)+)</p>",
                   lambda m: tabela(m.group(1).split("<br>")), texto)
    # listas "- item" em <p> seguidos
    texto = re.sub(r"(?:<p>- [^<]*</p>\s*){2,}",
                   lambda m: "<ul>" + "".join(f"<li>{i}</li>" for i in re.findall(r"<p>- ([^<]*)</p>", m.group(0))) + "</ul>",
                   texto)
    texto = re.sub(r"<p>- ([^<]*)</p>", r"<ul><li>\1</li></ul>", texto)
    # **negrito**
    texto = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", texto)
    # referências a .md viram link para o HTML irmão
    texto = re.sub(r"<code>([\w-]+)\.md</code>", r'<a href="\1.html">\1</a>', texto)
    texto = re.sub(r"`([\w-]+)\.md`", r'<a href="\1.html">\1</a>', texto)
    texto = re.sub(r"\b(gabarito-comentado|teoria-resumo|questoes)\.md\b", r'<a href="\1.html">\1</a>', texto)
    return texto


def main():
    qs = carregar()
    mudados = []
    if gerar_banco(qs):
        mudados.append("banco-questoes/index.html")
    if gerar_flashcards(qs):
        mudados.append("flashcards.html")
    for dia in sorted({q["dia"] for q in qs}):
        pasta = RAIZ / f"dia-{dia:02d}"
        qs_dia = sorted([q for q in qs if q["dia"] == dia], key=lambda q: q["n"])
        mudados += gerar_questoes_dia(qs_dia, pasta)
        mudados += gerar_gabarito_dia(qs_dia, pasta)
    for p in sorted(RAIZ.glob("dia-*/*.html")):
        if gravar(p, formatar_markdown_cru(p.read_text(encoding="utf-8"))):
            mudados.append(str(p.relative_to(RAIZ)))
    print("Arquivos atualizados:" if mudados else "Nada a atualizar — tudo já sincronizado.")
    for m in sorted(set(mudados)):
        print(" -", m)
    return 0


if __name__ == "__main__":
    sys.exit(main())
