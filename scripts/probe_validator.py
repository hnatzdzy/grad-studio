"""Diagnose public Nu checker reachability; no result is claimed on failure."""
from concurrent.futures import ThreadPoolExecutor
import urllib.request

URLS = [
    'https://validator.w3.org/nu/',
    'https://validator.w3.org/nu/?out=json',
    'https://validator.w3.org/nu/?showsource=yes&useragent=Validator.nu/LV',
    'https://html5.validator.nu/?out=json',
    'https://validator.nu/?out=json',
]

def probe(url):
    try:
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(request, timeout=20) as response:
            return url, response.status, response.read(300).decode()
    except Exception as error:
        return url, str(error)

if __name__ == '__main__':
    for result in ThreadPoolExecutor(max_workers=5).map(probe, URLS):
        print(result)
