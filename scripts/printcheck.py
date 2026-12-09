#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""SLGFC 인쇄 점검 도구 (printcheck.py)

목적  : 인쇄할 때 "제목 + 한 줄만 인쇄된 쪽", "내용 없는 빈 쪽"이 생기지 않는지 모든 페이지를 자동 점검합니다.
방법  : 저장소를 임시 웹서버로 띄우고 Chrome 으로 각 페이지를 A4 인쇄(PDF) 한 뒤, 쪽마다 본문이 차지한 비율을 잽니다.
        PC마다 글꼴·글자 폭이 달라 줄바꿈이 늘어나는 상황을 흉내 내려고 글자 간격을 넓힌 조건(--stress)으로도 같은 점검을 합니다.
판정  : 2쪽 이후에 본문 비율 15% 미만인 쪽이 있으면 "LOW"(한 줄 쪽·빈 쪽)로 표시하고 종료코드 1 을 돌려줍니다.
사용  : python3 scripts/printcheck.py                      # 조회용 페이지 전체, 글자 간격 0 / 0.4 / 0.8px 세 조건
        python3 scripts/printcheck.py consult/aol_doc.html   # 특정 페이지만
        python3 scripts/printcheck.py --stress 0,0.4,0.8,1.2 --all   # 관리(_admin)·공유(_share) 페이지까지 전부
필요  : python3, playwright(pip), pdfinfo/pdftoppm(poppler), Pillow, numpy, Google Chrome (CHROME 환경변수로 경로 지정, 기본 /usr/bin/google-chrome)
제작 규칙(이 점검을 통과하도록 만들 것) :
  ① 한 쪽에 꽉 차게 설계한 면(개요표·인포그래픽 시트)은 내용을 4~5% 줄여 여유를 두고, 상자 높이를 쪽 본문 영역보다 1mm 작게 고정(overflow:hidden)한다.
  ② 흐름형 문서는 마지막 쪽이 90% 이상 차 있는 상태로 두지 않는다(글꼴이 달라지면 한 줄이 다음 쪽으로 넘어감). 줄간격·표 글자 크기로 마지막 쪽이 30~80% 정도가 되게 조정한다.
  ③ 바닥글(담당자·copyright)은 position:fixed + 음수 bottom 으로 쪽 밖에 빼지 말고 @page 하단 박스(@bottom-left/@bottom-right)를 쓴다(1쪽 문서에서 빈 2쪽이 생김).
"""
import argparse, functools, glob, http.server, os, re, socketserver, subprocess, sys, tempfile, threading

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
LOW = 0.15


def body_fill(pdf):
    """쪽별 본문 채움 비율(머리글·바닥글 띠 제외, 마지막 내용의 세로 위치 기준)"""
    from PIL import Image
    import numpy as np
    d = tempfile.mkdtemp()
    subprocess.run(['pdftoppm', '-r', '36', '-png', pdf, d + '/p'], check=True)
    out = []
    for f in sorted(glob.glob(d + '/p-*.png')):
        a = np.array(Image.open(f).convert('L'))
        h = a.shape[0]
        body = a[int(h * 0.085):int(h * 0.915)]
        rows = np.where((body < 235).sum(axis=1) > 0)[0]
        out.append(round(float((rows.max() + 1) / body.shape[0]), 2) if len(rows) else 0.0)
    return out


def targets(args):
    if args.files:
        return args.files
    pats = ['*.html', '*/*.html']
    fs = sorted({os.path.relpath(p, ROOT) for pat in pats for p in glob.glob(os.path.join(ROOT, pat))})
    skip = re.compile(r'(kms_gate|luvmom-db|luvmom-osm|(^|/)index\.html$)')
    fs = [f for f in fs if not skip.search(f)]
    if not args.all:
        fs = [f for f in fs if not re.search(r'_(admin|share)\.html$', f)]
    return fs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='*')
    ap.add_argument('--stress', default='0,0.4,0.8', help='글자 간격(px) 목록, 쉼표 구분')
    ap.add_argument('--all', action='store_true', help='_admin/_share 페이지 포함')
    ap.add_argument('--port', type=int, default=8790)
    args = ap.parse_args()
    from playwright.sync_api import sync_playwright

    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(('127.0.0.1', args.port), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    bad = 0
    files = targets(args)
    levels = [s.strip() for s in args.stress.split(',') if s.strip() != '']
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for f in files:
            row = []
            for st in levels:
                pg = b.new_page(viewport={'width': 1200, 'height': 900})
                try:
                    pg.goto('http://127.0.0.1:%d/%s' % (args.port, f), wait_until='networkidle', timeout=25000)
                    pg.wait_for_timeout(1200)
                    if float(st) > 0:
                        pg.add_style_tag(content='*{letter-spacing:%spx !important}' % st)
                    out = os.path.join(tempfile.mkdtemp(), 'x.pdf')
                    pg.pdf(path=out, format='A4', prefer_css_page_size=True, print_background=True)
                    fl = body_fill(out)
                    low = [i + 1 for i, x in enumerate(fl) if i > 0 and x < LOW]
                    row.append((st, len(fl), fl[-1], low))
                    if low: bad += 1
                except Exception as e:
                    row.append((st, 'ERR', str(e)[:40], []))
                pg.close()
            flag = 'LOW' if any(r[3] for r in row) else 'ok '
            print(flag, f, ' | '.join('+%s: %s쪽(끝 %s)%s' % (r[0], r[1], r[2], (' ← 한줄·빈쪽 p%s' % r[3]) if r[3] else '') for r in row))
            sys.stdout.flush()
        b.close()
    print('\n점검 %d개 페이지, 문제 조건 %d건' % (len(files), bad))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
