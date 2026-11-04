"""Package the actual repository folder, including .git, without caches.
Run after committing the final files. The output ZIP is a sibling of this folder.
"""
import hashlib
import json
import re
import struct
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {'node_modules','.venv','__pycache__','.pa2-tools'}
PAGES = ['index','scheduling','appointment']

def require(condition,message):
    if not condition:
        raise SystemExit(message)

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    for name in ['index.html','scheduling.html','appointment.html','styles.css','AGENTS.md','PROTOTYPE.md','brief.md','AI-LOG.md','SELF_ASSESSMENT_REPORT.md','.git/HEAD','.git/config']:
        require((ROOT/name).is_file(),f'Missing required file: {name}')
    require((ROOT/'.git/objects').is_dir(),'The full .git directory is required.')
    status = subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True)
    require(not status.strip(),'Commit the final changes first; working tree is not clean:\n'+status)
    report = (ROOT/'SELF_ASSESSMENT_REPORT.md').read_text(encoding='utf-8')
    total_match = re.search(r'\|\s*\*\*Total\*\*\s*\|\s*\*\*100\*\*\s*\|\s*\*\*(\d+)\*\*',report)
    require(total_match is not None,'Cannot find self-assessment total.')
    total = int(total_match.group(1))
    rows = re.findall(r'^\|\s*[1-7]\s*\|.*?\|\s*\d+\s*\|\s*(\d+)\s*\|',report,re.M)
    require(len(rows)==7 and sum(map(int,rows))==total,'Seven criterion scores must sum to the total.')
    require(0<=total<=100,'Score out of range.')
    evidence = json.loads((ROOT/'checks/browser-results.json').read_text(encoding='utf-8'))
    require(not evidence['failures'] and len(evidence['pages'])==9,'Browser evidence is incomplete or failed.')
    for name,sha in evidence['sha256'].items():
        require(digest(ROOT/name)==sha,f'Stale browser evidence: {name}; regenerate checks.')
    interactions = json.loads((ROOT/'checks/interaction-results.json').read_text(encoding='utf-8'))
    require(interactions.get('completed') and not interactions['failures'] and len(interactions['pages'])==18 and len(interactions['keyboard'])==6,'Chrome/Edge interaction evidence is incomplete or failed.')
    for name,sha in interactions['sha256'].items():
        require(digest(ROOT/name)==sha,f'Stale interaction evidence: {name}; regenerate checks.')
    for page in PAGES:
        validation = json.loads((ROOT/f'checks/validator-{page}.json').read_text(encoding='utf-8'))
        require(validation.get('errors')==0 and validation['sha256']==digest(ROOT/f'{page}.html'),f'Stale/failed HTML validation: {page}')
        for width in [360,768,1280]:
            png = ROOT/f'screenshots/{page}-{width}.png'
            require(png.is_file(),f'Missing screenshot: {png.name}')
            actual_width, height = struct.unpack('>II',png.read_bytes()[16:24])
            require(actual_width==width and height>=900,f'Wrong screenshot dimensions: {png.name}')
    for original in (ROOT/'prototype').glob('*.png'):
        require(digest(original)==digest(ROOT/'docs/pa1'/original.name),f'PA1 baseline mismatch: {original.name}')
    filename = f'23120192-23120193-23120201_{total}.zip'
    output = ROOT.parent/filename
    require(not output.exists(),f'Archive already exists: {output}. Preserve or rename it before rebuilding.')
    files = [p for p in ROOT.rglob('*') if p.is_file() and not p.is_symlink() and not any(part in EXCLUDED for part in p.relative_to(ROOT).parts) and p.suffix.lower()!='.zip']
    with zipfile.ZipFile(output,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        for path in sorted(files):
            archive.write(path,arcname=(Path(ROOT.name)/path.relative_to(ROOT)).as_posix())
    with zipfile.ZipFile(output) as archive:
        require(archive.testzip() is None,'Archive CRC check failed.')
        prefix=ROOT.name+'/'
        require(prefix+'.git/HEAD' in archive.namelist(),'.git/HEAD missing from archive.')
        require(any(n.startswith(prefix+'.git/objects/') for n in archive.namelist()),'Git objects missing from archive.')
        for path in files:
            member=(Path(ROOT.name)/path.relative_to(ROOT)).as_posix()
            require(hashlib.sha256(archive.read(member)).hexdigest()==digest(path),f'Archived file mismatch: {member}')
    print(json.dumps({'zip':str(output),'score':total,'files':len(files),'bytes':output.stat().st_size,'sha256':digest(output),'gitIncluded':True,'crcAndEveryFileHashVerified':True,'publicW3cUpload':'still blocked; local official Nu evidence included'},ensure_ascii=False,indent=2))

if __name__=='__main__':
    main()
