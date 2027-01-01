#!/usr/bin/env python3
"""Monta percurso completo 72 dias: mescla lotes na fonte única, gera pastas
dia-15..72 (questões/gabarito/teoria HTML+MD) e dados.json com datas seg–sáb.
Liberação por data é feita no index/sessão; banco/flashcards são treino livre."""
import datetime, glob, html, json, pathlib, re
RAIZ = pathlib.Path(__file__).resolve().parent.parent
V = "20270101-percurso72"
TEMAS = {
15:("Português","Sintaxe e pontuação padrão FCC"),16:("Matemática","Progressões aritmética e geométrica (PA e PG)"),
17:("Matemática","Função exponencial e logaritmo"),18:("Legislação","ECA — direitos, escola e proteção integral"),
19:("Matemática","Geometria plana — Tales, semelhança e Pitágoras"),20:("Simulado","Simulado 2 — 20 questões mistas"),
21:("Matemática","Áreas e perímetros"),22:("Legislação","Constituição Federal arts. 205–214 — educação"),
23:("Matemática","Trigonometria no triângulo — lei dos senos e cossenos"),24:("Pedagógicos","Correntes do pensamento pedagógico brasileiro"),
25:("Matemática","Funções trigonométricas — seno, cosseno e tangente"),26:("Simulado","Simulado 3 — 20 questões mistas"),
27:("Português","Concordância e regência nominal e verbal"),28:("Matemática","Matemática financeira — juros, descontos e acréscimos"),
29:("Legislação","LDB aprofundamento e reforma do Ensino Médio"),30:("Matemática","Sistemas de equações — matriz e gráfico"),
31:("Matemática","Polinômios e equações polinomiais"),32:("Simulado","Simulado 4 — 20 questões mistas"),
33:("Português","Verbos, vozes, pronomes e colocação"),34:("Matemática","Contagem — permutações, arranjos e combinações"),
35:("Legislação","Plano Estadual, Estatuto e Carreira do Magistério ES"),36:("Matemática","Probabilidade — simples, condicional, união e intersecção"),
37:("Matemática","Estatística — tendência, dispersão e gráficos"),38:("Simulado","Simulado 5 — 20 questões mistas"),
39:("Português","Ortografia, acentuação, coesão e coerência"),40:("Matemática","Geometria espacial — volumes, áreas e planificação"),
41:("Legislação","Educação especial inclusiva, AEE e LBI"),42:("Matemática","Geometria analítica — ponto, reta e distâncias"),
43:("Matemática","Circunferência e lugares geométricos"),44:("Simulado","Simulado 6 — 20 questões mistas"),
45:("Psicologia da Aprendizagem","Desenvolvimento cognitivo e afetivo"),46:("Matemática","Medidas, conversões e escalas"),
47:("Legislação","DCN, EJA e educação profissional e tecnológica"),48:("Pedagógicos","Didática — planejamento, estratégias e avaliação"),
49:("Matemática","Proporcionalidade — regra de três, gráficos e tabelas"),50:("Simulado","Simulado 7 — 20 questões mistas"),
51:("Português","Gêneros textuais, fato e opinião, implícitos"),52:("Tecnologia","Segurança da informação, backup e internet"),
53:("Legislação","BNCC, EJA e convenções contra discriminação racial"),54:("Pedagógicos","Currículo, interdisciplinaridade e socioemocional"),
55:("Matemática","História e metodologias do ensino de Matemática"),56:("Simulado","Simulado 8 — 20 questões mistas"),
57:("Português","Redação, frases corretas e adequação ao gênero"),58:("Tecnologia","Google, Windows, arquivos e apresentações"),
59:("Pedagógicos","Avaliações nacionais, inclusão e protagonismo"),60:("Matemática","Funções — domínio, imagem, crescimento e decrescimento"),
61:("Psicologia da Aprendizagem","Abordagens do desenvolvimento e da aprendizagem"),62:("Simulado","Simulado 9 — 20 questões mistas"),
63:("Legislação","Revisão integrada de legislação em casos"),64:("Matemática","Revisão de geometria, trigonometria e analítica"),
65:("Português","Revisão integrada — interpretação e gramática"),66:("Pedagógicos","Revisão em casos — pedagogia e psicologia"),
67:("Matemática","Revisão — contagem, probabilidade, estatística e financeira"),68:("Simulado","Simulado 10 — 20 questões mistas"),
69:("Pedagógicos","Estudo de caso discursivo — estrutura em 15 linhas"),70:("Matemática","Revisão final — erros típicos de números e funções"),
71:("Simulado","Simulado 11 — 20 questões mistas"),72:("Simulado","Simulado final — 20 questões mistas")}
CSS = """body{font-family:Arial,sans-serif;max-width:820px;margin:24px auto;padding:0 20px;line-height:1.6}h1{background:#1b7a43;color:#fff;padding:14px 18px;border-radius:8px}h2,h3{color:#1b7a43}.q{margin:18px 0;page-break-inside:avoid}.alt{margin:2px 0 2px 18px}blockquote{background:#eef7f0;border-left:4px solid #1b7a43;padding:8px 14px}.btn-imprimir{position:fixed;right:16px;bottom:16px;background:#1b7a43;color:#fff;border:0;border-radius:24px;padding:12px 20px;font-size:16px;cursor:pointer}@page{size:A4;margin:18mm 15mm}@media print{body{max-width:none;margin:0;padding:0;font-size:12pt;color:#000}h1{background:none!important;color:#000!important;border-bottom:2px solid #1b7a43}h2,h3{color:#000}.btn-imprimir{display:none!important}}"""
def pagina(titulo, corpo):
    return (f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
      f'<meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(titulo)}</title>'
      f'<style>{CSS}</style><script src="../assets/tema.js?v={V}"></script>'
      f'<link rel="stylesheet" href="../assets/educa.css?v={V}"></head><body>'
      f'<button class="btn-imprimir" onclick="window.print()">🖨️ Imprimir</button>{corpo}'
      f'<script src="../assets/educa.js?v={V}" data-base="../" defer></script></body></html>\n')
def md_html(md):
    out=[]
    for linha in md.splitlines():
        l=html.escape(linha.strip())
        l=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',l)
        if not l or re.fullmatch(r'\|[\s:|-]+\|',l): continue
        if l.startswith('|'): l='• '+' · '.join(c.strip() for c in l.strip('|').split('|'))
        if l.startswith('# '): out.append(f'<h1>{l[2:]}</h1>')
        elif l.startswith('## '): out.append(f'<h2>{l[3:]}</h2>')
        elif l.startswith('- '): out.append(f'<p>• {l[2:]}</p>')
        elif l.startswith('&gt; '): out.append(f'<blockquote>{l[5:]}</blockquote>')
        else: out.append(f'<p>{l}</p>')
    return ''.join(out)
def main():
    fonte=json.loads((RAIZ/'ferramentas/questoes.json').read_text(encoding='utf-8'))
    existentes={q['id'] for q in fonte}; novas=[]
    for f in sorted(glob.glob(str(RAIZ/'ferramentas/lotes/lote-*.json'))):
        for q in json.loads(pathlib.Path(f).read_text(encoding='utf-8')):
            if q['id'] not in existentes: novas.append(q); existentes.add(q['id'])
    todas=sorted(fonte+novas,key=lambda q:(q['dia'],q['n']))
    (RAIZ/'ferramentas/questoes.json').write_text(json.dumps(todas,ensure_ascii=False,indent=1),encoding='utf-8')
    por_dia={}
    for q in todas: por_dia.setdefault(q['dia'],[]).append(q)
    for dia in range(15,73):
        disc,tema=TEMAS[dia]; pasta=RAIZ/f'dia-{dia:02d}'; pasta.mkdir(exist_ok=True)
        qs=sorted(por_dia[dia],key=lambda q:q['n'])
        qmd=[f'# Dia {dia} — Questões',f'## {disc} — {tema}','',
             '20 questões originais em estilo FCC, 5 alternativas. Tempo: **25 minutos**, sem consultar teoria. Gabarito só depois, em arquivo separado.','---','']
        qhtml=f'<h1>Dia {dia} — Questões</h1><h2>{html.escape(disc)} — {html.escape(tema)}</h2><p>20 questões originais em estilo FCC. Tempo: <strong>25 minutos</strong>, sem consultar teoria. Gabarito em arquivo separado.</p>'
        gmd=[f'# Dia {dia} — Gabarito comentado',f'## {disc} — {tema}','',
             'Gabarito rápido: '+' · '.join(f"{q['n']}-{q['letra']}" for q in qs),'','---','']
        ghtml=(f'<h1>Dia {dia} — Gabarito comentado</h1><h2>{html.escape(disc)} — {html.escape(tema)}</h2>'
               '<p><strong>Gabarito rápido:</strong> '+' · '.join(f"{q['n']}-{q['letra']}" for q in qs)+'</p>')
        for q in qs:
            ctx=(q.get('contexto') or '').strip()
            if ctx: qmd += [f"> {ctx}",'']; qhtml+=f'<blockquote>{html.escape(ctx)}</blockquote>'
            qmd += [f"**{q['n']}.** {q['enunciado']}",'']
            qhtml+=f"<div class=\"q\"><p><strong>{q['n']}.</strong> {html.escape(q['enunciado'])}</p>"
            for i,a in enumerate(q['alts']):
                qmd.append(f"({'ABCDE'[i]}) {a}"); qhtml+=f"<p class=\"alt\">({'ABCDE'[i]}) {html.escape(a)}</p>"
            qmd.append(''); qhtml+='</div>'
            gmd += [f"**{q['n']}. ({q['letra']})** {q['comentario']}",'']
            ghtml+=f"<p><strong>{q['n']}. ({q['letra']})</strong> {html.escape(q['comentario'])}</p>"
        (pasta/'questoes.md').write_text('\n'.join(qmd),encoding='utf-8')
        (pasta/'gabarito-comentado.md').write_text('\n'.join(gmd),encoding='utf-8')
        (pasta/'questoes.html').write_text(pagina(f'Dia {dia} — Questões',qhtml),encoding='utf-8')
        (pasta/'gabarito-comentado.html').write_text(pagina(f'Dia {dia} — Gabarito comentado',ghtml),encoding='utf-8')
        teoria=(RAIZ/f'ferramentas/lotes/teorias/dia-{dia}.md').read_text(encoding='utf-8')
        (pasta/'teoria-resumo.md').write_text(teoria,encoding='utf-8')
        (pasta/'teoria-resumo.html').write_text(pagina(f'Dia {dia} — Teoria-resumo',md_html(teoria)),encoding='utf-8')
        (pasta/'README.md').write_text(f'# Dia {dia} — {tema}\n\n{disc}. Questões, gabarito comentado e teoria-resumo em HTML imprimível A4 e Markdown.\n',encoding='utf-8')
        (pasta/'caderno-de-erros.md').write_text(f'# Dia {dia} — Caderno de erros\n\n| Questão | Erro (conteúdo/interpretação/conta/tempo) | Regra certa | Revisar em 7 dias |\n|---|---|---|---|\n',encoding='utf-8')
    dados=json.loads((RAIZ/'dados.json').read_text(encoding='utf-8'))
    dias={d['dia']:d for d in dados['dias']}
    data=datetime.date(2027,1,2)
    for dia in range(15,73):
        while data.weekday()==6: data+=datetime.timedelta(days=1)
        disc,tema=TEMAS[dia]
        dias[dia]={'data':data.isoformat(),'dia':dia,'disciplina':disc,'pasta':f'dia-{dia:02d}','questoes':20,'tema':tema}
        data+=datetime.timedelta(days=1)
    dados['dias']=[dias[d] for d in sorted(dias)]; dados['atualizadoEm']='2027-01-01'
    dados['percurso']={'totalDias':72,'descricao':'Percurso completo pelo edital SEGER/SEDU 01/2024 (Anexo II): dias liberados por data, seg–sáb; banco e flashcards são treino livre.'}
    (RAIZ/'dados.json').write_text(json.dumps(dados,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'fonte {len(todas)} questões · dias 15–72 gerados · último dia {dados["dias"][-1]["data"]}')
if __name__=='__main__': main()
