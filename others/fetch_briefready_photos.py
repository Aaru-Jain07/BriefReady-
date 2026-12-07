#!/usr/bin/env python3
"""Download the real-world photos for the BriefReady ad + hero loop, and the world coastlines.
Photos: hand-picked from Unsplash (free to use under the Unsplash License), credited on screen and in CREDITS.md.
Coastlines: Natural Earth 1:110m land (public domain) via the world-atlas package.
Your own photos win: drop .jpg/.png files into public/assets/photos/user/ and they are shown first.
Run:  python others/fetch_briefready_photos.py      (dev_server.py also runs this automatically)"""
import json, os, shutil, subprocess, sys, tempfile, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTOS = os.path.join(HERE, '..', 'public', 'assets', 'photos')
GEO = os.path.join(HERE, '..', 'public', 'assets', 'geo', 'land-110m.json')
UA = {'User-Agent': 'Mozilla/5.0 (BriefReady hackathon demo; photo fetch)'}

# alternates if a primary photo fails (id, photographer)
ALTS = [[('M1yPeeHZ08w', 'Chirayu Trivedi')], [('70f4kJ5AeJc', 'Odalv'), ('JIVsTeBdSto', 'Dieter Pelz')], [('Ugki9Oo4bO0', 'Eugene Chystiakov'), ('bu5LEzvtAKY', 'Vitaly Gariev')],
        [('eF_7yVmkZWQ', 'Compagnons'), ('PAYitTwkMwQ', 'Vitaly Gariev')], [('pMSWCQLQD6M', 'Erik Gazi'), ('39WuLVisPYU', 'Carrie Borden'), ('MW_gSoWAIS8', 'Alex Dukhanov')],
        [('M1yPeeHZ08w', 'Chirayu Trivedi'), ('PaCrOFNNBz4', 'Avtar Singh')], [('PaCrOFNNBz4', 'Avtar Singh'), ('cTZDQAtBzVw', 'Liubomyr Vovchak')], [('BuD00MfwvFY', 'Walls.io'), ('KHpjeuaWOec', 'Sable Flow')],
        [('ynkz9cpyvzI', 'Vitaly Gariev'), ('BuD00MfwvFY', 'Walls.io')], [('6D7Up2DKipU', 'Vitaly Gariev'), ('ynkz9cpyvzI', 'Vitaly Gariev')]]
# direct CDN files for photos that are verified free (Unsplash License); the CDN needs no login,
# unlike /download which answers 401 for Unsplash+ photos
CDN = {'Ugki9Oo4bO0': 'photo-1717490443119-76999cdf26e2', 'JYHtK0J4hsQ': 'photo-1758876202507-f789e0ab34e1', '6D7Up2DKipU': 'photo-1758876019523-efcda041410c', 'SrgMu4Fvk7E': 'photo-1760349748488-bd2a7ef25ea0', 'hjh8cCOUtoo': 'photo-1758876019043-cedb0b6f56ea', 'Sc3-m7imKoY': 'photo-1758874573615-a4fa078b1980', 'AmhxmYXwbZM': 'photo-1677506050626-90651f770d0a', 'bu5LEzvtAKY': 'photo-1758874572670-63042c5448c6', 'E3GshXtONKQ': 'photo-1758874573280-bf3f15cbbf3f', 'mJ-IXqa39G8': 'photo-1760720962368-2ef7a18f7305', 'I7UEeMMDxTs': 'photo-1758874572744-26aa02a8f5c0', 'CTlq8OuK8-U': 'photo-1696861273647-92dfe8bb697c', 'pqzRfBhd9r0': 'photo-1587355760421-b9de3226a046'}
# (unsplash id, photographer, caption, page) — story order matches the ad words
SHOTS = [
    ('SrgMu4Fvk7E', 'Chidera Faustina Okeke', 'A vague request lands on the phone', 'https://unsplash.com/photos/hands-typing-on-a-smartphone-with-a-message-on-screen-SrgMu4Fvk7E'),
    ('hjh8cCOUtoo', 'Vitaly Gariev', '“ASAP” — but no date', 'https://unsplash.com/photos/a-person-looking-stressed-at-a-laptop-in-an-office-hjh8cCOUtoo'),
    ('Sc3-m7imKoY', 'Vitaly Gariev', 'Guessing costs late nights', 'https://unsplash.com/photos/man-sleeping-at-desk-with-headphones-and-coffee-Sc3-m7imKoY'),
    ('AmhxmYXwbZM', 'Paymo', 'Scope creeps, card by card', 'https://unsplash.com/photos/a-wall-with-several-sticky-notes-attached-to-it-AmhxmYXwbZM'),
    ('bu5LEzvtAKY', 'Vitaly Gariev', 'Rework, again', 'https://unsplash.com/photos/man-holding-head-in-frustration-at-desk-with-laptop-bu5LEzvtAKY'),
    ('E3GshXtONKQ', 'Vitaly Gariev', 'Stop and read before you build', 'https://unsplash.com/photos/man-working-on-a-laptop-at-a-desk-E3GshXtONKQ'),
    ('mJ-IXqa39G8', 'Kelly Sikkema', 'Quote what the client wrote', 'https://unsplash.com/photos/open-book-with-pen-and-highlighter-on-notebook-page-mJ-IXqa39G8'),
    ('I7UEeMMDxTs', 'Vitaly Gariev', 'Ask the right questions', 'https://unsplash.com/photos/man-with-dreadlocks-talking-on-video-call-I7UEeMMDxTs'),
    ('CTlq8OuK8-U', 'David Trinks', 'Both sides agree', 'https://unsplash.com/photos/two-people-shaking-hands-in-front-of-a-computer-monitor-CTlq8OuK8-U'),
    ('pqzRfBhd9r0', 'UX Indonesia', 'Build what was agreed', 'https://unsplash.com/photos/man-designing-wireframes-at-desk-with-laptop-pqzRfBhd9r0'),
]


def _urllib(url, timeout):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read()


def _tool(url, timeout):
    """Fallbacks that use the operating system's own certificates (fixes the common
    'CERTIFICATE_VERIFY_FAILED' on Windows/macOS Python): curl, then PowerShell."""
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.bin'); tmp.close()
    tries = []
    if shutil.which('curl'):
        tries.append(['curl', '-fsSL', '--max-time', str(timeout), '-A', UA['User-Agent'], '-o', tmp.name, url])
    if os.name == 'nt' and shutil.which('powershell'):
        tries.append(['powershell', '-NoProfile', '-Command', "[Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest -UseBasicParsing -TimeoutSec %d -UserAgent '%s' -Uri '%s' -OutFile '%s'" % (timeout, UA['User-Agent'], url, tmp.name)])
    last = 'no curl/powershell'
    for cmd in tries:
        try:
            subprocess.run(cmd, check=True, capture_output=True, timeout=timeout + 15)
            data = open(tmp.name, 'rb').read()
            if data:
                os.unlink(tmp.name); return data
        except Exception as e:
            last = e
    try: os.unlink(tmp.name)
    except Exception: pass
    raise RuntimeError(str(last))


def get(url, timeout=40):
    try:
        return _urllib(url, timeout)
    except Exception as e1:
        try:
            return _tool(url, timeout)
        except Exception as e2:
            raise RuntimeError('%s | %s' % (str(e1)[:120], str(e2)[:120]))


COMMONS_Q = ['smartphone text message hand', 'deadline stress laptop', 'tired man laptop night', 'sticky notes wall', 'frustrated man laptop',
             'laptop night desk', 'man writing notes office', 'whiteboard meeting office', 'presentation meeting office', 'team brainstorming office']


def commons(q):
    """Fallback source: Wikimedia Commons, CC/PD licences only, landscape, >= 1600 px."""
    import re
    url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 15, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 1920})
    j = json.loads(get(url))
    for pg in sorted((j.get('query') or {}).get('pages', {}).values(), key=lambda x: x.get('index', 99)):
        ii = (pg.get('imageinfo') or [{}])[0]; md = ii.get('extmetadata', {})
        lic = re.sub('<[^>]+>', '', md.get('LicenseShortName', {}).get('value', '')).strip()
        if ii.get('width', 0) < 1600 or ii.get('width', 0) <= ii.get('height', 1) or not re.match(r'^(cc0|public domain|pd|cc by(-sa)? ?[0-9.]*)', lic, re.I):
            continue
        author = re.sub('<[^>]+>', '', md.get('Artist', {}).get('value', 'unknown')).strip()[:60]
        return ii.get('thumburl') or ii['url'], author, lic, ii.get('descriptionurl')
    return None


def ensure_assets(quiet=False):
    say = (lambda *a: None) if quiet else print
    os.makedirs(PHOTOS, exist_ok=True)
    out = []
    udir = os.path.join(PHOTOS, 'user')
    if os.path.isdir(udir):
        for f in sorted(os.listdir(udir)):
            if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                out.append({'file': 'user/' + f, 'title': f, 'author': 'you', 'license': 'your own photo', 'user': True, 'caption': os.path.splitext(f)[0]})
    credits = ['# Photo credits', '', 'All photos: Unsplash License (free to use). Coastlines: Natural Earth (public domain).', '']
    errors = []
    for i, (pid, who, cap, page) in enumerate(SHOTS):
        name = 'shot%02d.jpg' % (i + 1); path = os.path.join(PHOTOS, name); meta = os.path.join(PHOTOS, name + '.json')
        if os.path.exists(path) and os.path.getsize(path) > 20000 and os.path.exists(meta):
            e0 = json.load(open(meta)); out.append(e0); credits.append('- %s — %s · %s · %s' % (cap, e0['author'], e0['license'], e0.get('url') or '')); continue
        if os.path.exists(path) and os.path.getsize(path) > 20000:   # downloaded by an older version: keep it
            e0 = {'file': name, 'title': cap, 'author': 'Photo by ' + who + ' on Unsplash', 'license': 'Unsplash License', 'url': page, 'caption': cap}
            json.dump(e0, open(meta, 'w')); out.append(e0); credits.append('- %s — %s · Unsplash License · %s' % (cap, e0['author'], page)); continue
        entry = None
        for uid, uwho in [(pid, who)] + ALTS[i]:   # 1) hand-picked Unsplash photo, then its alternates
            try:
                urls = (['https://images.unsplash.com/%s?fm=jpg&q=80&w=1920&fit=crop' % CDN[uid]] if uid in CDN else []) + ['https://unsplash.com/photos/%s/download?force=true&w=1920' % uid]
                data = None
                for u in urls:
                    try:
                        data = get(u); break
                    except Exception as eu:
                        last_err = eu
                if data is None:
                    raise last_err
                if len(data) < 20000 or (data[:2] != b'\xff\xd8' and data[:4] != b'\x89PNG' and data[8:12] != b'WEBP'):
                    raise ValueError('not an image (%d bytes)' % len(data))
                open(path, 'wb').write(data)
                entry = {'file': name, 'title': cap, 'author': 'Photo by ' + uwho + ' on Unsplash', 'license': 'Unsplash License', 'url': 'https://unsplash.com/photos/' + uid, 'caption': cap}
                break
            except Exception as e:
                errors.append('Unsplash %s (%s): %s' % (name, uid, e))
        if not entry:
            try:  # 2) a free-licensed Wikimedia Commons photo on the same theme
                hit = commons(COMMONS_Q[i])
                if hit:
                    data = get(hit[0])
                    if len(data) > 20000:
                        open(path, 'wb').write(data)
                        entry = {'file': name, 'title': cap, 'author': hit[1], 'license': hit[2], 'url': hit[3], 'caption': cap}
            except Exception as e2:
                errors.append('Commons %s: %s' % (name, e2))
        if entry:
            json.dump(entry, open(meta, 'w')); out.append(entry); say('  [  OK  ] photo', name, '-', cap, '·', entry['author'])
            credits.append('- %s — %s · %s · %s' % (cap, entry['author'], entry['license'], entry.get('url') or ''))
        else:
            say('  [ N/A  ] photo', name, 'not downloaded')
    if errors and not quiet:
        print('\n  Download problems (first 3):'); [print('   -', x[:220]) for x in errors[:3]]
    json.dump(out, open(os.path.join(PHOTOS, 'manifest.json'), 'w'), indent=1)
    open(os.path.join(PHOTOS, 'CREDITS.md'), 'w').write('\n'.join(credits) + '\n')
    if not os.path.exists(GEO):
        try:
            os.makedirs(os.path.dirname(GEO), exist_ok=True)
            open(GEO, 'wb').write(get('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json')); say('  [  OK  ] world coastlines (Natural Earth)')
        except Exception as e:
            say('  [ N/A  ] coastlines not downloaded:', e)
    say('  %d photos ready (missing ones fall back to drawn scenes).' % sum(1 for x in out if not x.get('user')))
    return out


if __name__ == '__main__':
    ensure_assets()
    sys.exit(0)
