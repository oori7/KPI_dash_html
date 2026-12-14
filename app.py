from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, urlencode
from pathlib import Path
import json, os, sys, threading, webbrowser, urllib.request, urllib.error, xml.etree.ElementTree as ET, base64, ctypes
from ctypes import wintypes

APP_NAME = 'KTradeInsight'
BASE_DIR = Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parent))
WEB_DIR = BASE_DIR / 'K-TRADE-INSIGHT'
CONFIG_DIR = Path(os.environ.get('APPDATA', str(Path.home()))) / APP_NAME
CONFIG_FILE = CONFIG_DIR / 'config.json'
API_NATION = 'https://apis.data.go.kr/1220000/nationtrade/getNationtradeList'
API_ITEM = 'https://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList'


class DATA_BLOB(ctypes.Structure):
    _fields_ = [('cbData', wintypes.DWORD), ('pbData', ctypes.POINTER(ctypes.c_byte))]


def protect_secret(value):
    raw = value.encode('utf-8')
    if os.name != 'nt':
        return 'b64:' + base64.b64encode(raw).decode('ascii')
    source = ctypes.create_string_buffer(raw)
    blob_in = DATA_BLOB(len(raw), ctypes.cast(source, ctypes.POINTER(ctypes.c_byte)))
    blob_out = DATA_BLOB()
    if not ctypes.windll.crypt32.CryptProtectData(ctypes.byref(blob_in), 'K-TRADE INSIGHT API Key', None, None, None, 0, ctypes.byref(blob_out)):
        raise OSError('Windows 데이터 보호 기능으로 인증키를 암호화하지 못했습니다.')
    try:
        encrypted = ctypes.string_at(blob_out.pbData, blob_out.cbData)
        return 'dpapi:' + base64.b64encode(encrypted).decode('ascii')
    finally:
        ctypes.windll.kernel32.LocalFree(blob_out.pbData)


def unprotect_secret(value):
    if value.startswith('b64:'):
        return base64.b64decode(value[4:]).decode('utf-8')
    if not value.startswith('dpapi:') or os.name != 'nt':
        return ''
    encrypted = base64.b64decode(value[5:])
    source = ctypes.create_string_buffer(encrypted)
    blob_in = DATA_BLOB(len(encrypted), ctypes.cast(source, ctypes.POINTER(ctypes.c_byte)))
    blob_out = DATA_BLOB()
    if not ctypes.windll.crypt32.CryptUnprotectData(ctypes.byref(blob_in), None, None, None, None, 0, ctypes.byref(blob_out)):
        return ''
    try:
        return ctypes.string_at(blob_out.pbData, blob_out.cbData).decode('utf-8')
    finally:
        ctypes.windll.kernel32.LocalFree(blob_out.pbData)


def load_config():
    try:
        data = json.loads(CONFIG_FILE.read_text(encoding='utf-8'))
        if 'service_key_protected' in data:
            return {'service_key': unprotect_secret(data['service_key_protected'])}
        return data
    except Exception:
        return {}


def save_config(data):
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    stored = {'service_key_protected': protect_secret(data.get('service_key', ''))}
    CONFIG_FILE.write_text(json.dumps(stored, ensure_ascii=False, indent=2), encoding='utf-8')


def local_name(tag):
    return tag.rsplit('}', 1)[-1].lower()


def xml_records(raw):
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        raise RuntimeError('관세청 응답을 XML로 해석하지 못했습니다. API 응답 형식을 확인해 주세요.')
    result_code = ''
    result_msg = ''
    for el in root.iter():
        key = local_name(el.tag)
        if key == 'resultcode' and el.text: result_code = el.text.strip()
        if key == 'resultmsg' and el.text: result_msg = el.text.strip()
    if result_code and result_code not in ('00', '0000'):
        raise RuntimeError(f'관세청 API 오류 ({result_code}): {result_msg or "응답 오류"}')
    records = []
    for item in root.iter():
        if local_name(item.tag) != 'item':
            continue
        row = {}
        for child in list(item):
            if child.text is not None:
                row[local_name(child.tag)] = child.text.strip()
        if row:
            records.append(row)
    return records


def api_request(endpoint, params):
    key = load_config().get('service_key', '').strip()
    if not key:
        raise RuntimeError('먼저 API 설정에서 관세청 인증키를 입력해 주세요.')
    query = dict(params)
    query['serviceKey'] = key
    url = endpoint + '?' + urlencode(query)
    req = urllib.request.Request(url, headers={'User-Agent': 'K-TRADE-INSIGHT/1.0'})
    try:
        with urllib.request.urlopen(req, timeout=35) as response:
            raw = response.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode('utf-8', errors='replace')[:500]
        raise RuntimeError(f'관세청 API HTTP 오류 ({exc.code}): {detail}')
    except Exception as exc:
        raise RuntimeError(f'관세청 API에 연결하지 못했습니다: {exc}')
    return xml_records(raw)


class Handler(BaseHTTPRequestHandler):
    server_version = 'KTradeInsightLocal/1.0'

    def log_message(self, fmt, *args):
        print('[K-TRADE]', fmt % args)

    def _json(self, status, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get('Content-Length', '0'))
        return json.loads(self.rfile.read(n).decode('utf-8')) if n else {}

    def _local_host_only(self):
        host = self.headers.get('Host', '').lower()
        return host.startswith('127.0.0.1:') or host.startswith('localhost:') or host == '127.0.0.1' or host == 'localhost'

    def do_GET(self):
        if not self._local_host_only():
            self.send_error(403); return
        parsed = urlparse(self.path)
        if parsed.path == '/api/status':
            self._json(200, {'configured': bool(load_config().get('service_key')), 'mode': 'local'})
            return
        if parsed.path in ('/api/trade/nations', '/api/trade/items'):
            q = parse_qs(parsed.query)
            start = q.get('start', [''])[0]
            end = q.get('end', [''])[0]
            if not (len(start) == 6 and start.isdigit() and len(end) == 6 and end.isdigit()):
                self._json(400, {'error': '조회 시작월과 종료월을 YYYYMM 형식으로 입력해 주세요.'}); return
            if parsed.path.endswith('/nations'):
                params = {'strtYymm': start, 'endYymm': end}
                if q.get('country', [''])[0]: params['cntyCd'] = q['country'][0]
                rows = api_request(API_NATION, params)
            else:
                country = q.get('country', [''])[0]
                if not country:
                    self._json(400, {'error': '품목별 조회에는 국가 코드가 필요합니다.'}); return
                params = {'strtYymm': start, 'endYymm': end, 'cntyCd': country}
                hs = q.get('hs', [''])[0]
                if hs: params['hsSgn'] = hs
                rows = api_request(API_ITEM, params)
            self._json(200, {'count': len(rows), 'items': rows})
            return
        if parsed.path == '/' or parsed.path == '/index.html':
            self._serve(WEB_DIR / 'index.html'); return
        rel = parsed.path.lstrip('/').replace('..', '')
        self._serve(WEB_DIR / rel)

    def _serve(self, path):
        try:
            path = path.resolve()
            if WEB_DIR.resolve() not in path.parents and path != (WEB_DIR / 'index.html').resolve():
                self.send_error(403); return
            data = path.read_bytes()
            suffix = path.suffix.lower()
            mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8'}.get(suffix, 'application/octet-stream')
            self.send_response(200); self.send_header('Content-Type', mime); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)
        except FileNotFoundError:
            self.send_error(404)

    def do_POST(self):
        if not self._local_host_only():
            self.send_error(403); return
        if urlparse(self.path).path == '/api/config':
            try:
                data = self._body()
                key = str(data.get('serviceKey', '')).strip()
                if len(key) < 10:
                    self._json(400, {'error': '인증키를 다시 확인해 주세요.'}); return
                save_config({'service_key': key})
                self._json(200, {'saved': True})
            except Exception as exc:
                self._json(400, {'error': str(exc)})
            return
        self._json(404, {'error': 'Not found'})


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    host, port = server.server_address
    url = f'http://{host}:{port}/'
    print('\nK-TRADE INSIGHT 로컬 실행 중')
    print('대시보드 주소:', url)
    print('이 창을 닫으면 대시보드 서버가 종료됩니다.')
    print('API 인증키는 사용자 AppData 폴더에 저장됩니다.\n')
    threading.Thread(target=server.serve_forever, daemon=True).start()
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    try:
        while True:
            threading.Event().wait(3600)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown(); server.server_close()


if __name__ == '__main__':
    main()
