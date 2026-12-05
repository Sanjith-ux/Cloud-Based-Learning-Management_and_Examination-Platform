#!/usr/bin/env python3
"""Standard-library release deployment: no builds, pruning or DB restores."""
import fcntl
import json
import os
from pathlib import Path
import re
import secrets
import shlex
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import time

# Lock before reading the upload or creating staging files. Exec retains the FD.
RECEIVER = r'''
import fcntl, os, pathlib, shutil, sys, tarfile, tempfile
root = pathlib.Path(sys.argv[1]).resolve()
fd = os.open(root / '.deploy.lock', os.O_CREAT | os.O_RDWR, 0o600)
try:
    fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    raise SystemExit('Another deployment is active; nothing staged')
os.set_inheritable(fd, True)
os.umask(0o077)
stage = pathlib.Path(tempfile.mkdtemp(prefix='.incoming-', dir=root))
try:
    with tarfile.open(fileobj=sys.stdin.buffer, mode='r|gz') as archive:
        for member in archive:
            dest = stage / member.name
            if not dest.resolve().is_relative_to(stage.resolve()) or not (member.isfile() or member.isdir()):
                raise ValueError('Unsafe archive member')
            if member.isdir():
                dest.mkdir(parents=True, exist_ok=True)
            else:
                dest.parent.mkdir(parents=True, exist_ok=True)
                with archive.extractfile(member) as src, dest.open('wb') as out:
                    shutil.copyfileobj(src, out)
    os.execv(sys.executable, [sys.executable, str(stage / 'scripts/deploy.py'),
             'apply', str(root), str(stage), sys.argv[2], str(fd)])
except BaseException:
    shutil.rmtree(stage)
    raise
'''


def run(args, *, capture=False, source=None, output=None):
    result = subprocess.run(args, check=True, stdin=source or subprocess.DEVNULL,
                            stdout=subprocess.PIPE if capture else output,
                            stderr=subprocess.PIPE if capture else None)
    return result.stdout.decode().strip() if capture else None


def inspect(ref, image=False):
    return json.loads(run(['docker'] + (['image'] if image else []) + ['inspect', ref], capture=True))[0]


def image_id(ref):
    image = inspect(ref, True)
    if image['Os'] != 'linux' or image['Architecture'] != 'amd64':
        raise ValueError('Image is not linux/amd64: ' + ref)
    return image['Id']


def release_id(value):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,79}', value) or value in ('latest', 'v1', 'production', 'current', 'previous'):
        raise ValueError('Use a unique commit/build release ID')
    return value


def read_manifest(path, release=None):
    manifest = json.loads(Path(path).read_text())
    release_id(manifest['release'])
    if release is not None and manifest['release'] != release:
        raise ValueError('Manifest release mismatch')
    for service in ('backend', 'frontend'):
        entry = manifest[service]
        if not re.fullmatch(r'sha256:[a-f0-9]{64}', entry['id']):
            raise ValueError('Invalid image ID')
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._/:-]*', entry['ref']):
            raise ValueError('Invalid image reference')
        if not entry['ref'].endswith(':' + manifest['release']):
            raise ValueError('Image tag must match the unique release ID')
    return manifest


def verify_images(manifest, refs=False):
    for service in ('backend', 'frontend'):
        entry = manifest[service]
        if image_id(entry['ref'] if refs else entry['id']) != entry['id']:
            raise ValueError('Tested image mismatch: ' + service)


def compose(root, release, *args):
    return run(['docker', 'compose', '-p', 'educloud', '--env-file', str(root / '.env'),
                '--env-file', str(release / '.env.images'), '-f',
                str(release / 'docker-compose.production.yml'), *args])


def healthy(manifest):
    for service in ('backend', 'frontend', 'db'):
        container = inspect('educloud-' + service + '-1')
        if not container['State']['Running'] or container['State'].get('Health', {}).get('Status') != 'healthy':
            raise ValueError('Unhealthy container: ' + service)
        expected = manifest[service]['id'] if service != 'db' else manifest['postgres_id']
        if container['Image'] != expected:
            raise ValueError('Running container image mismatch: ' + service)
    for endpoint in ('/', '/api/health', '/api/db-test'):
        body = run(['curl', '--fail', '--silent', '--show-error', '--max-time', '15',
                    'http://127.0.0.1' + endpoint], capture=True)
        if endpoint != '/' and json.loads(body).get('success') is not True:
            raise ValueError('API verification failed: ' + endpoint)


def start_apps(root, release, manifest):
    verify_images(manifest)
    compose(root, release, 'up', '-d', '--no-build', '--pull', 'never', '--no-deps',
            '--wait', '--wait-timeout', '180', 'backend')
    # Recreate Nginx so it resolves the current backend container address.
    compose(root, release, 'up', '-d', '--no-build', '--pull', 'never', '--no-deps',
            '--force-recreate', '--wait', '--wait-timeout', '90', 'frontend')
    healthy(manifest)


def pin_images(release, manifest):
    (release / '.env.images').write_text('BACKEND_IMAGE=' + manifest['backend']['id'] +
        '\nFRONTEND_IMAGE=' + manifest['frontend']['id'] +
        '\nPOSTGRES_IMAGE=' + manifest['postgres_id'] + '\n')
    (release / '.env.images').chmod(0o600)
    (release / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')


def secrets_file(root):
    path = root / '.env'
    if path.is_symlink():
        raise ValueError('Refusing symlinked environment file')
    text = path.read_text() if path.exists() else ''
    additions = []
    existing_db = subprocess.run(['docker', 'volume', 'inspect', 'educloud-postgres-data'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0
    for key, size in [('DB_PASSWORD', 32), ('JWT_SECRET', 64)]:
        match = re.search(r'^\s*(?:export\s+)?' + key + r'\s*=\s*(.*)$', text, re.M)
        if match and match[1].strip().strip('\'"'):
            continue
        if match or existing_db:
            raise ValueError('Restore the existing nonempty server secret: ' + key)
        additions.append(key + '=' + secrets.token_hex(size))
    if additions:
        fd, name = tempfile.mkstemp(prefix='.env.', dir=root)
        with os.fdopen(fd, 'w') as output:
            output.write(text + '\n' + '\n'.join(additions) + '\n')
        os.replace(name, path)
    path.chmod(0o600)


def backup(root, label, container='educloud-db-1'):
    directory = root / 'backups'
    directory.mkdir(mode=0o700, exist_ok=True)
    directory.chmod(0o700)
    fd, name = tempfile.mkstemp(prefix=label + '-', suffix='.dump.part', dir=directory)
    partial = Path(name)
    try:
        with os.fdopen(fd, 'wb') as output:
            run(['docker', 'exec', container, 'pg_dump', '-U', 'lms_user',
                 '-d', 'lms_db', '-Fc', '--no-owner'], output=output)
        with partial.open('rb') as source:
            run(['docker', 'exec', '-i', container, 'pg_restore', '--list'],
                source=source, capture=True)
        finished = partial.with_suffix('')
        partial.rename(finished)
        print('Verified database archive: ' + str(finished), flush=True)
        return finished
    except BaseException:
        partial.unlink(missing_ok=True)
        raise


def pointer(root, name, target):
    temporary = root / ('.' + name + '.next')
    temporary.unlink(missing_ok=True)
    temporary.symlink_to(target.relative_to(root))
    os.replace(temporary, root / name)


def baseline(root):
    current = root / 'current'
    if current.is_symlink():
        previous = current.resolve()
        healthy(read_manifest(previous / 'manifest.json'))
        return previous
    legacy = root / 'docker-compose.production.yml'
    if not legacy.exists():
        return None
    # Adopt the existing deployment without restarting or changing its database.
    name = 'legacy-' + str(time.time_ns())
    previous = root / 'releases' / name
    manifest = {'release': name}
    for service in ('backend', 'frontend'):
        identity = inspect('educloud-' + service + '-1')['Image']
        ref = 'educloud-retained-' + service + ':' + name
        run(['docker', 'tag', identity, ref])
        manifest[service] = {'ref': ref, 'id': identity}
    manifest['postgres_id'] = inspect('educloud-db-1')['Image']
    healthy(manifest)
    previous.mkdir(mode=0o700)
    (previous / 'scripts').mkdir(mode=0o700)
    shutil.copy(__file__, previous / 'scripts/deploy.py')
    shutil.copy(legacy, previous / legacy.name)
    shutil.copytree(root / 'database', previous / 'database')
    pin_images(previous, manifest)
    run(['docker', 'image', 'save', '-o', str(previous / 'images.tar'),
         manifest['backend']['ref'], manifest['frontend']['ref']])
    pointer(root, 'current', previous)
    return previous


def restore_apps(root, previous):
    manifest = read_manifest(previous / 'manifest.json')
    try:
        verify_images(manifest)
    except (subprocess.CalledProcessError, ValueError):
        run(['docker', 'image', 'load', '-i', str(previous / 'images.tar')])
        verify_images(manifest)
    start_apps(root, previous, manifest)
    pointer(root, 'current', previous)


def apply(root, stage, release):
    root, stage = root.resolve(), stage.resolve()
    manifest = read_manifest(stage / 'manifest.json', release)
    destination = root / 'releases' / release
    (root / 'releases').mkdir(mode=0o700, exist_ok=True)
    if destination.exists():
        saved = read_manifest(destination / 'manifest.json')
        if (root / 'current').resolve() == destination and all(saved[k] == manifest[k] for k in ('release', 'backend', 'frontend')):
            healthy(saved)
            print('Release already current and healthy')
            return
        raise ValueError('Release ID already used; use a new ID or explicit recovery')
    for service in ('backend', 'frontend'):
        entry = manifest[service]
        try:
            found = image_id(entry['ref'])
        except subprocess.CalledProcessError:
            continue
        if found != entry['id']:
            raise ValueError('Existing release tag collision: ' + service)
    run(['docker', 'image', 'load', '-i', str(stage / 'images.tar')])
    verify_images(manifest, refs=True)  # After load, BEFORE app changes.
    secrets_file(root)
    previous = baseline(root)
    manifest['postgres_id'] = (read_manifest(previous / 'manifest.json')['postgres_id']
                               if previous else image_id('postgres:16-alpine'))
    stage.rename(destination)
    pin_images(destination, manifest)
    compose(root, destination, 'config', '--quiet')
    if not previous:
        compose(root, destination, 'up', '-d', '--no-build', '--pull', 'never',
                '--wait', '--wait-timeout', '180', 'db')
    backup(root, release)  # Fail before app changes if backup fails.
    try:
        start_apps(root, destination, manifest)
        if previous:
            pointer(root, 'previous', previous)
        pointer(root, 'current', destination)
    except BaseException:
        for sig in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT):
            signal.signal(sig, signal.SIG_IGN)
        if previous:
            try:
                restore_apps(root, previous)
                print('Previous application release restored and healthy', flush=True)
            except BaseException:
                print('ROLLBACK FAILED: manual recovery required; database untouched', file=sys.stderr)
        else:
            print('No previous application release exists; database retained', file=sys.stderr)
        raise RuntimeError('New release failed; deployment remains failed even after rollback') from None
    print('Deployed and verified: ' + release, flush=True)


def deploy(target, release, manifest_path):
    release_id(release)
    if not re.fullmatch(r'[A-Za-z0-9_.-]+@[A-Za-z0-9.-]+', target):
        raise ValueError('Invalid SSH target')
    manifest = read_manifest(manifest_path, release)
    verify_images(manifest, refs=True)
    key, hosts = os.environ['SSH_KEY'], os.environ['KNOWN_HOSTS']
    if not Path(key).is_file() or not Path(hosts).is_file():
        raise ValueError('Provide SSH_KEY and verified KNOWN_HOSTS files')
    root = Path(__file__).resolve().parent.parent
    with tempfile.TemporaryDirectory(prefix='educloud-release-') as temp:
        stage = Path(temp)
        shutil.copy(root / 'docker-compose.production.yml', stage)
        (stage / 'database').mkdir()
        for sql in (root / 'database').glob('*.sql'):
            if sql.is_symlink():
                raise ValueError('Refusing symlinked initialization SQL')
            shutil.copy(sql, stage / 'database' / sql.name)
        (stage / 'scripts').mkdir()
        shutil.copy(__file__, stage / 'scripts/deploy.py')
        (stage / 'manifest.json').write_text(json.dumps(manifest))
        run(['docker', 'image', 'save', '-o', str(stage / 'images.tar'),
             manifest['backend']['ref'], manifest['frontend']['ref']])
        verify_images(manifest, refs=True)  # Detect mutation during packaging.
        archive = stage / 'bundle.tar.gz'
        with tarfile.open(archive, 'w:gz') as output:
            for path in ('docker-compose.production.yml', 'database', 'scripts', 'manifest.json', 'images.tar'):
                output.add(stage / path, arcname=path)
        command = 'python3 -c ' + shlex.quote(RECEIVER) + ' /opt/educloud ' + shlex.quote(release)
        with archive.open('rb') as source:
            run(['ssh', '-T', '-o', 'BatchMode=yes', '-o', 'IdentitiesOnly=yes',
                 '-o', 'StrictHostKeyChecking=yes', '-o', 'UserKnownHostsFile=' + hosts,
                 '-o', 'ConnectTimeout=15', '-o', 'ServerAliveInterval=15',
                 '-o', 'ServerAliveCountMax=3', '-i', key, target, command], source=source)


def main(args):
    lengths = {'manifest': 4, 'deploy': 4, 'apply': 5, 'backup': 2, 'recover': 3, 'verify': 2}
    if not args or lengths.get(args[0]) != len(args):
        raise ValueError('Commands: manifest RELEASE BACKEND FRONTEND; deploy HOST RELEASE MANIFEST; backup ROOT; recover ROOT RELEASE; verify ROOT')
    if args[0] == 'manifest':
        release = release_id(args[1])
        manifest = {'release': release}
        for service, ref in zip(('backend', 'frontend'), args[2:4]):
            if not ref.endswith(':' + release):
                raise ValueError('Both tested image tags must match the release ID')
            manifest[service] = {'ref': ref, 'id': image_id(ref)}
        print(json.dumps(manifest, indent=2))
    elif args[0] == 'deploy':
        deploy(*args[1:4])
    elif args[0] == 'apply':
        root, stage, release, lock_fd = Path(args[1]), Path(args[2]), release_id(args[3]), int(args[4])
        held, expected = os.fstat(lock_fd), (root / '.deploy.lock').stat()
        if (held.st_dev, held.st_ino) != (expected.st_dev, expected.st_ino):
            raise ValueError('Invalid deployment lock descriptor')
        fcntl.flock(lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        def interrupted(signum, frame):
            raise RuntimeError('Deployment interrupted')
        for sig in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT):
            signal.signal(sig, interrupted)
        try:
            apply(root, stage, release)
        finally:
            if stage.exists():
                shutil.rmtree(stage)
    elif args[0] in ('backup', 'recover'):
        root = Path(args[1]).resolve()
        with (root / '.deploy.lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            if args[0] == 'backup':
                backup(root, 'manual')
            else:
                restore_apps(root, root / 'releases' / release_id(args[2]))
    elif args[0] == 'verify':
        healthy(read_manifest(Path(args[1]) / 'current/manifest.json'))
    else:
        raise ValueError('Commands: manifest, deploy, apply, backup, recover')


if __name__ == '__main__':
    os.umask(0o077)
    try:
        main(sys.argv[1:])
    except Exception as error:
        print('Deployment failed: ' + str(error), file=sys.stderr)
        sys.exit(1)
