"""Local ElderGuard server. Requires Python 3.10+."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from email.message import EmailMessage
import json, os, smtplib, sqlite3, ssl, threading, webbrowser

ROOT = Path(__file__).resolve().parent
HOST = '127.0.0.1:8765'
DB = ROOT / 'events.sqlite3'
env = os.environ.get
mail_ready = all(env('EG_'+k) for k in ['HOST','USER','PASSWORD','TO'])

def connect():
    return sqlite3.connect(DB, timeout=10)

def send(number, kind):
    try:
        msg = EmailMessage()
        msg['Subject'] = f'ElderGuard #{number} • {kind}'
        msg['From'], msg['To'] = env('EG_USER'), env('EG_TO')
        msg.set_content(f'{kind} at {env("EG_ROOM","home")}. Please check on the person immediately. This is an unverified prototype alert.')
        with smtplib.SMTP_SSL(env('EG_HOST'), int(env('EG_PORT','465')), timeout=12,
                              context=ssl.create_default_context()) as smtp:
            smtp.login(env('EG_USER'),env('EG_PASSWORD'))
            smtp.send_message(msg)
        result = 'SMTP accepted'
    except Exception:
        result = 'Email failed'
    with connect() as db:
        db.execute('UPDATE events SET delivery=? WHERE id=?',(result,number))

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        super().end_headers()

    def reply(self,data):
        raw=json.dumps(data).encode()
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.headers.get('Host') != HOST:
            return self.send_error(403)
        if self.path == '/events':
            with connect() as db:
                db.row_factory=sqlite3.Row
                rows=db.execute('SELECT * FROM events ORDER BY id DESC')
                return self.reply(dict(mail=mail_ready,events=[dict(r) for r in rows]))
        if self.path not in ('/','/index.html','/app.mjs','/detect.mjs','/style.css') and not (
                self.path.startswith('/vendor/') and '..' not in self.path and '%' not in self.path and '\\' not in self.path):
            return self.send_error(404)
        super().do_GET()

    def do_POST(self):
        if (self.path!='/events' or self.headers.get('Host')!=HOST or
            self.headers.get('Origin')!='http://'+HOST):
            return self.send_error(403)
        try:
            length=int(self.headers['Content-Length'])
            if not 0<length<512: raise ValueError
            data=json.loads(self.rfile.read(length))
            with connect() as db:
                if 'ack' in data:
                    db.execute("UPDATE events SET status='Acknowledged' WHERE id=? AND status='Open'",(int(data['ack']),))
                else:
                    kind,source=data['kind'],data['source']
                    if kind not in ('SOS','Possible fall','Cancelled') or source not in ('Camera','Demo','Video','Manual'):
                        raise ValueError
                    notify=mail_ready and source in ('Camera','Manual') and kind!='Cancelled'
                    number=db.execute('INSERT INTO events(kind,source,status,delivery) VALUES (?,?,?,?)',
                        (kind,source,'Closed' if kind=='Cancelled' else 'Open','Sending' if notify else 'Local only')).lastrowid
            if 'ack' not in data and notify:
                threading.Thread(target=send,args=(number,kind),daemon=True).start()
            self.reply({'ok':True})
        except (KeyError,ValueError,TypeError):
            self.send_error(400)

if __name__=='__main__':
    os.chdir(ROOT)
    Handler.extensions_map.update({'.mjs':'text/javascript','.wasm':'application/wasm'})
    with connect() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS events(
          id INTEGER PRIMARY KEY, time TEXT DEFAULT CURRENT_TIMESTAMP,
          kind TEXT, source TEXT, status TEXT, delivery TEXT)""")
        db.execute("UPDATE events SET delivery='Unconfirmed' WHERE delivery='Sending'")
    server=ThreadingHTTPServer(('127.0.0.1',8765),Handler)
    print('Open http://'+HOST)
    if not env('EG_NO_BROWSER'): webbrowser.open('http://'+HOST)
    server.serve_forever()
