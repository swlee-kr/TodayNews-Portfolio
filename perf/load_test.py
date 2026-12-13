"""사용자 흐름을 흉내 낸 부하 테스트.

    python3 perf/load_test.py [초] [동시 사용자]   # 기본 30초, 20명

백엔드(기본 http://localhost:8020)와 perf/seed.sql로 채운 DB가 필요하다.
admin@todaynews.example / Demo1234! 계정(ADMIN_EMAILS로 관리자 지정)이 있어야 관리자 요청이 성공한다.
게시글 상세는 POST_MIN~POST_MAX 범위의 id를 무작위로 연다.
"""
import urllib.parse, json, random, sys, time, threading, urllib.request, statistics
import os
B = os.environ.get("API_BASE", "http://localhost:8020/api")
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 30
CONC = int(sys.argv[2]) if len(sys.argv) > 2 else 20
# 로그인 토큰은 HttpOnly 쿠키(tn_auth)로 내려온다. 스크립트는 그 값을 Bearer 헤더로 보낸다.
_res = urllib.request.urlopen(urllib.request.Request(B + "/auth/login", data=json.dumps({"email": "admin@todaynews.example", "password": "Demo1234!"}).encode(), headers={"Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest"}))
tok = next(c.split(";")[0].split("=", 1)[1] for c in _res.headers.get_all("Set-Cookie") if c.startswith("tn_auth="))
lat = {}; errs = {}; lock = threading.Lock(); bytes_ = {}
def get(name, path, auth=False):
    h = {"Authorization": "Bearer " + tok} if auth else {}
    t = time.perf_counter()
    try:
        with urllib.request.urlopen(urllib.request.Request(B + path, headers=h), timeout=30) as r: n = len(r.read())
        ok = True
    except Exception: ok = False; n = 0
    d = (time.perf_counter() - t) * 1000
    with lock:
        lat.setdefault(name, []).append(d); bytes_[name] = n
        if not ok: errs[name] = errs.get(name, 0) + 1
FLOWS = [
    (40, lambda: get("홈: 뉴스 목록", "/news")),
    (15, lambda: get("홈: 카테고리(마켓)", "/news?category=" + urllib.parse.quote("마켓"))),
    (25, lambda: get("게시판 목록", "/posts")),
    (15, lambda: (lambda i: (get("게시글 상세", f"/posts/{i}"), get("댓글 목록", f"/posts/{i}/comments")))(random.randint(int(os.environ.get("POST_MIN", 9)), int(os.environ.get("POST_MAX", 2008))))),
    (5,  lambda: (get("관리자 통계", "/admin/stats", True), get("관리자 회원", "/admin/users", True))),
]
W = [f[0] for f in FLOWS]
def worker(end):
    while time.time() < end: random.choices(FLOWS, W)[0][1]()
end = time.time() + DUR
ts = [threading.Thread(target=worker, args=(end,)) for _ in range(CONC)]
[t.start() for t in ts]; [t.join() for t in ts]
tot = sum(len(v) for v in lat.values())
print(f"동시 {CONC}명 · {DUR:.0f}초 · 총 {tot}건 · {tot/DUR:.1f} req/s")
print(f'{"요청":16} {"건수":>6} {"p50":>8} {"p95":>8} {"max":>8} {"응답크기":>10} 오류')
for k, v in sorted(lat.items(), key=lambda kv: -statistics.median(kv[1])):
    v.sort(); p = lambda q: v[min(len(v)-1, int(q*len(v)))]
    print(f"{k:16} {len(v):6d} {p(.5):7.0f}ms {p(.95):7.0f}ms {v[-1]:7.0f}ms {bytes_[k]/1024:8.0f}KB {errs.get(k,0)}")
