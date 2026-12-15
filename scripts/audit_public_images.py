#!/usr/bin/env python3
"""Read-only, best-effort public image audit. Findings never include values.

Inspect saved layers (including deleted files), config/history, and source inputs.
This is a publication gate, not a proof that arbitrary secrets cannot be present.
"""
import fnmatch
import json
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parent.parent
HIGH_SIGNAL = re.compile(
    rb'-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----\r?\n[A-Za-z0-9+/=]{32,}|'
    rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|'
    rb'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|dckr_pat_[A-Za-z0-9_-]{20,})\b|'
    rb'\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b|'
    rb'(?:postgres(?:ql)?|https?)://[^\s/:]+:[^\s/@]+@')
ASSIGNMENT = re.compile(
    rb'(?i)\b(?:DB_PASSWORD|JWT_SECRET|DEMO_PASSWORD|password|api_key|access_token)'
    rb'[\s"\']*[:=]\s*["\'][^"\'\r\n]{4,}["\']')
SENSITIVE = {'.npmrc', '.yarnrc', '.env', 'id_rsa', 'id_ed25519'}
# Verified pg-connection-string documentation examples. Match the entire URL,
# including its host/database, so the sample credentials cannot mask a real URL.
DOCUMENTATION_PATH = 'app/node_modules/pg-connection-string/README.md'
DOCUMENTATION_URL = re.compile(
    rb'(?:postgres://someuser:somepassword@somehost:381/somedatabase|'
    rb'postgres://<user>:<password>@<host>:<port>/<database>\?<query>)(?=$|[\s`\' "])')


def check(data, label, assignments=False, path=None):
    for match in HIGH_SIGNAL.finditer(data):
        if path == DOCUMENTATION_PATH and DOCUMENTATION_URL.match(data, match.start()):
            continue
        raise ValueError('Potential embedded credential in ' + label + ' (value suppressed)')
    if assignments and ASSIGNMENT.search(data):
        raise ValueError('Potential embedded credential in ' + label + ' (value suppressed)')


def sensitive(name):
    parts = Path(name).parts
    return (any(p in ('.ssh', '.aws', '.azure', '.docker', '.deploy', '.terraform') for p in parts)
            or Path(name).name in SENSITIVE or Path(name).name.startswith('.env.')
            or Path(name).suffix in ('.pem', '.key', '.p12', '.pfx', '.dump', '.tfstate', '.tfvars'))


def included(name, patterns):
    """Patterns used by our allowlist .dockerignore files, in Docker rule order."""
    allowed = True
    for pattern in patterns:
        if not pattern or pattern.startswith('#'):
            continue
        negated = pattern.startswith('!')
        pattern = pattern.lstrip('!').rstrip('/')
        variants = [pattern, pattern[3:]] if pattern.startswith('**/') else [pattern]
        prefixes = ['/'.join(Path(name).parts[:i]) for i in range(1, len(Path(name).parts) + 1)]
        if any(fnmatch.fnmatchcase(p, v) for p in prefixes for v in variants):
            allowed = negated
    return allowed


def audit_sources(root=ROOT):
    for service in ('backend', 'frontend'):
        context = root / service
        patterns = (context / '.dockerignore').read_text().splitlines()
        for path in context.rglob('*'):
            name = path.relative_to(context).as_posix()
            if not included(name, patterns):
                continue
            if path.is_symlink():
                raise ValueError('Symlink in public build context: ' + service + '/' + name)
            if path.is_file():
                if sensitive(name):
                    raise ValueError('Sensitive file in public build context: ' + service + '/' + name)
                check(path.read_bytes(), service + '/' + name, assignments=True)
        dockerfile = (context / 'Dockerfile').read_bytes()
        check(dockerfile, service + '/Dockerfile', assignments=True)
        if re.search(rb'(?im)^\s*(?:ARG|ENV)\s+\w*(?:PASSWORD|SECRET|TOKEN|KEY)\b', dockerfile):
            raise ValueError('Secret build ARG/ENV in ' + service + '/Dockerfile')


def audit_archive(path):
    with tarfile.open(path) as archive:
        manifests = json.load(archive.extractfile('manifest.json'))
        for image in manifests:
            config = archive.extractfile(image['Config']).read()
            check(config, 'image config/history', assignments=True)
            metadata = json.loads(config)
            for history in metadata.get('history', []):
                check(history.get('created_by', '').encode(), 'image config/history', assignments=True)
            for env in metadata.get('config', {}).get('Env', []) or []:
                check(env.encode(), 'image config/history', assignments=True)
                key, _, value = env.partition('=')
                if value and re.search(r'(?i)(PASSWORD|SECRET|TOKEN|API_KEY|PRIVATE_KEY)', key):
                    raise ValueError('Credential ENV in image config (value suppressed)')
            for layer in image['Layers']:
                with tarfile.open(fileobj=archive.extractfile(layer), mode='r|*') as contents:
                    for member in contents:
                        name = member.name.lstrip('./')
                        # Inspect every layer, so later deletion cannot hide a credential.
                        app = name.startswith(('app/', 'usr/share/nginx/html/'))
                        if member.isfile():
                            if sensitive(name) and (app or name.startswith(('root/', 'home/'))):
                                raise ValueError('Sensitive file in image layer: ' + name)
                            source = contents.extractfile(member)
                            tail = b''
                            while True:
                                chunk = source.read(1024 * 1024)
                                if not chunk:
                                    break
                                check(tail + chunk, 'image layer ' + name,
                                      assignments=app and '/node_modules/' not in name, path=name)
                                tail = chunk[-4096:]


def main(args):
    audit_sources()
    if args != ['--source-only']:
        if len(args) != 1:
            raise ValueError('Usage: audit_public_images.py TESTED_MANIFEST | --source-only')
        manifest = json.loads(Path(args[0]).read_text())
        with tempfile.TemporaryDirectory(prefix='educloud-audit-') as directory:
            archive = Path(directory) / 'images.tar'
            subprocess.run(['docker', 'image', 'save', '-o', str(archive),
                            manifest['backend']['id'], manifest['frontend']['id']], check=True)
            audit_archive(archive)
    print('Public image audit passed' + (' (source inputs only)' if args == ['--source-only'] else ''))


if __name__ == '__main__':
    try:
        main(sys.argv[1:])
    except Exception as error:
        print('Public image audit failed: ' + str(error), file=sys.stderr)
        sys.exit(1)
