"""Send actual HTML files as multipart File upload to Nu checker instances.
The receipt always names the real endpoint; never equate a failed request with validation.
"""
import hashlib
import json
import urllib.request
import urllib.error
import uuid
import argparse
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]

def upload(endpoint, path):
    boundary = '----GradStudio' + uuid.uuid4().hex
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="out"\r\n\r\njson\r\n--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{path.name}"\r\nContent-Type: text/html\r\n\r\n'.encode() + path.read_bytes() + f'\r\n--{boundary}--\r\n'.encode())
    request = urllib.request.Request(endpoint, data=body, headers={'Content-Type':f'multipart/form-data; boundary={boundary}','User-Agent':'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(request,timeout=45) as response:
            return {'status':response.status,'body':response.read().decode()}
    except urllib.error.HTTPError as error:
        return {'status':error.code,'body':error.read().decode()}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--endpoint',default='http://127.0.0.1:8888/?out=json')
    args = parser.parse_args()
    failed = False
    for name in ['index','scheduling','appointment']:
        path = ROOT / f'{name}.html'
        receipt = {'file':path.name,'checkedAt':datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).isoformat(),'method':'multipart/form-data file upload','sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'attempts':[]}
        for endpoint in [args.endpoint]:
            response = upload(endpoint,path)
            receipt['attempts'].append({'endpoint':endpoint,**response})
            try:
                payload = json.loads(response['body'])
            except json.JSONDecodeError:
                continue
            if 'messages' in payload and response['status']==200:
                receipt['validatorEndpoint'] = endpoint
                receipt['messages'] = payload['messages']
                receipt['errors'] = sum(m['type']=='error' for m in payload['messages'])
                receipt['warnings'] = sum(m.get('subType')=='warning' for m in payload['messages'])
                failed |= bool(receipt['errors'])
                break
        if 'errors' not in receipt:
            failed = True
        (ROOT / 'checks' / f'validator-{name}.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding='utf-8')
        print(name, json.dumps({k:v for k,v in receipt.items() if k!='attempts'},ensure_ascii=False),flush=True)
    raise SystemExit(failed)

if __name__ == '__main__':
    main()
