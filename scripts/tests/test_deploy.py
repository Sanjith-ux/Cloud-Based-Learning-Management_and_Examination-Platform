"""No Azure access: real process locks plus mocked Docker/Compose failures."""
import contextlib
import fcntl
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location('deploy', Path(__file__).parents[1] / 'deploy.py')
d = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(d)
A, B, DB = ['sha256:' + c * 64 for c in 'abc']
NEW = 'sha256:' + 'd' * 64


def manifest(release, identity=A):
    return {'release': release, 'backend': {'ref': 'backend:' + release, 'id': identity},
            'frontend': {'ref': 'frontend:' + release, 'id': B}, 'postgres_id': DB}


def registry(value):
    value['mode'] = 'registry'
    for service in ('backend', 'frontend'):
        value[service].update(registry_tag=d.REPOSITORIES[service] + ':' + value['release'],
                              digest='sha256:' + ('e' if service == 'backend' else 'f') * 64)
    return value


class DeploymentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.previous = self.root / 'releases/old-1'
        self.previous.mkdir(parents=True)
        (self.previous / 'manifest.json').write_text(json.dumps(manifest('old-1')))
        (self.previous / 'images.tar').write_bytes(b'previous images retained')
        (self.root / 'current').symlink_to(self.previous)
        self.stage = self.root / '.incoming-test'
        self.stage.mkdir()
        (self.stage / 'manifest.json').write_text(json.dumps(manifest('new-2', NEW)))
        (self.stage / 'images.tar').write_bytes(b'new images')
        (self.stage / 'docker-compose.production.yml').write_text('name: educloud\n')

    def fixture(self, stack, *, fail=None, rollback_fail=False, backup_fail=False):
        events = []
        def compose(root, release, *args):
            events.append(('compose', release.name, args))
            if fail == 'start' and release.name == 'new-2' and args[-1] == 'backend':
                raise RuntimeError('simulated backend failure')
        def healthy(value):
            events.append(('health', value['release']))
            if fail == 'health' and value['release'] == 'new-2':
                raise RuntimeError('simulated health failure')
            if rollback_fail and value['release'] == 'old-1':
                raise RuntimeError('simulated rollback health failure')
        stack.enter_context(patch.object(d, 'run', side_effect=lambda args, **kw: events.append(('run', args))))
        stack.enter_context(patch.object(d, 'image_id', side_effect=lambda ref:
            B if ref.startswith(('frontend:', d.REPOSITORIES['frontend'] + '@')) or ref == B
            else NEW if ref in ('backend:new-2', NEW) or ref.startswith(d.REPOSITORIES['backend'] + '@') else A))
        stack.enter_context(patch.object(d, 'secrets_file'))
        stack.enter_context(patch.object(d, 'baseline', return_value=self.previous))
        stack.enter_context(patch.object(d, 'backup', side_effect=RuntimeError('backup failed') if backup_fail else None))
        stack.enter_context(patch.object(d, 'compose', side_effect=compose))
        stack.enter_context(patch.object(d, 'healthy', side_effect=healthy))
        stack.enter_context(patch.object(d.signal, 'signal'))
        return events

    def test_success_pins_ids_and_preserves_previous_archive(self):
        with contextlib.ExitStack() as stack:
            events = self.fixture(stack)
            d.apply(self.root, self.stage, 'new-2')
        self.assertEqual((self.root / 'current').resolve().name, 'new-2')
        self.assertEqual((self.root / 'previous').resolve(), self.previous)
        self.assertIn('BACKEND_IMAGE=' + NEW, (self.root / 'current/.env.images').read_text())
        self.assertEqual((self.previous / 'images.tar').read_bytes(), b'previous images retained')
        starts = [e for e in events if e[0] == 'compose' and 'up' in e[2]]
        self.assertTrue(all('--no-deps' in e[2] and '--no-build' in e[2] for e in starts))
        self.assertFalse(any('db' == e[2][-1] for e in starts))

    def test_start_failure_rolls_back_but_still_fails(self):
        self.check_rollback('start')

    def test_health_failure_rolls_back_but_still_fails(self):
        self.check_rollback('health')

    def check_rollback(self, failure):
        with contextlib.ExitStack() as stack:
            events = self.fixture(stack, fail=failure)
            with self.assertRaisesRegex(RuntimeError, 'deployment remains failed'):
                d.apply(self.root, self.stage, 'new-2')
        self.assertIn(('health', 'old-1'), events)
        self.assertEqual((self.root / 'current').resolve(), self.previous)
        self.assertFalse(any('pg_restore' in e[1] for e in events if e[0] == 'run'))

    def test_failed_rollback_is_reported(self):
        with contextlib.ExitStack() as stack, contextlib.redirect_stderr(io.StringIO()) as errors:
            self.fixture(stack, fail='health', rollback_fail=True)
            with self.assertRaises(RuntimeError):
                d.apply(self.root, self.stage, 'new-2')
        self.assertIn('ROLLBACK FAILED', errors.getvalue())

    def test_backup_failure_never_starts_apps(self):
        with contextlib.ExitStack() as stack:
            events = self.fixture(stack, backup_fail=True)
            with self.assertRaisesRegex(RuntimeError, 'backup failed'):
                d.apply(self.root, self.stage, 'new-2')
        self.assertFalse(any(e[0] == 'compose' and 'up' in e[2] for e in events))
        self.assertEqual((self.root / 'current').resolve(), self.previous)

    def test_post_load_mismatch_never_modifies_apps_or_secrets(self):
        loaded = False
        def run(args, **kwargs):
            nonlocal loaded
            if args[:3] == ['docker', 'image', 'load']:
                loaded = True
        def identity(ref):
            if ref.startswith('backend:'):
                return DB if loaded else NEW
            return B
        with patch.object(d, 'run', side_effect=run), patch.object(d, 'image_id', side_effect=identity), \
                patch.object(d, 'secrets_file') as secret, patch.object(d, 'compose') as compose:
            with self.assertRaisesRegex(ValueError, 'Tested image mismatch'):
                d.apply(self.root, self.stage, 'new-2')
            secret.assert_not_called()
            compose.assert_not_called()
        self.assertTrue(loaded)

    def test_running_container_image_mismatch_is_rejected(self):
        container = {'Image': DB, 'State': {'Running': True, 'Health': {'Status': 'healthy'}}}
        with patch.object(d, 'inspect', return_value=container):
            with self.assertRaisesRegex(ValueError, 'Running container image mismatch'):
                d.healthy(manifest('new-2'))

    def test_api_false_success_is_rejected(self):
        value = manifest('new-2')
        def container(ref):
            service = ref.split('-')[1]
            identity = DB if service == 'db' else value[service]['id']
            return {'Image': identity, 'State': {'Running': True, 'Health': {'Status': 'healthy'}}}
        with patch.object(d, 'inspect', side_effect=container), patch.object(d, 'run', return_value='{"success":false}'):
            with self.assertRaisesRegex(ValueError, 'API verification failed'):
                d.healthy(value)

    def test_complete_receiver_failure_rolls_back_under_lock_and_exits_nonzero(self):
        self.check_receiver_failure('ssh')

    def test_registry_receiver_failure_rolls_back_under_lock_and_exits_nonzero(self):
        self.check_receiver_failure('registry')

    def check_receiver_failure(self, mode):
        # Real receiver + engine processes; only external Docker/curl are fake.
        if mode == 'registry':
            self.registry_stage()
        binaries = self.root / 'bin'
        binaries.mkdir()
        state = self.root / 'state.json'
        state.write_text(json.dumps({'backend': A, 'frontend': B, 'db': DB}))
        docker = '''#!/usr/bin/env python3
import fcntl,json,os,pathlib,sys
root=pathlib.Path(os.environ['TEST_ROOT'])
with (root/'.deploy.lock').open('a') as lock:
 try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError: pass
 else: raise SystemExit('LOCK LOST during Docker operation')
a=sys.argv[1:]; state=root/'state.json'; s=json.loads(state.read_text())
if a[:2]==['image','inspect']:
 ref=a[-1]; identity=ref if ref.startswith('sha256:') else os.environ['TEST_NEW'] if 'backend' in ref else os.environ['TEST_FRONT']
 print(json.dumps([{'Os':'linux','Architecture':'amd64','Id':identity}]))
elif a[:2]==['image','save']:
 pathlib.Path(a[a.index('-o')+1]).write_bytes(b'retained images')
elif a[0]=='inspect':
 service=a[-1].split('-')[1]
 status='unhealthy' if s['backend']==os.environ['TEST_NEW'] and service=='backend' else 'healthy'
 print(json.dumps([{'Image':s[service],'State':{'Running':True,'Health':{'Status':status}}}]))
elif a[0]=='compose' and 'up' in a:
 service=a[-1]; release=pathlib.Path(a[a.index('-f')+1]).parent
 env=dict(line.split('=',1) for line in (release/'.env.images').read_text().splitlines())
 s[service]=env[service.upper()+'_IMAGE']; state.write_text(json.dumps(s))
elif 'pg_dump' in a: sys.stdout.buffer.write(b'PGDMP isolated fake archive')
elif 'pg_restore' in a:
 assert '--list' in a, 'Automatic DB restoration is forbidden'
 sys.stdin.buffer.read(); print('archive table of contents')
'''
        (binaries / 'docker').write_text(docker)
        (binaries / 'curl').write_text('#!/usr/bin/env python3\nprint(\'{"success":true}\')\n')
        for file in binaries.iterdir():
            file.chmod(0o700)
        (self.root / '.env').write_text('DB_PASSWORD=fixture\nJWT_SECRET=fixture\n')
        (self.previous / 'docker-compose.production.yml').write_text('name: educloud\n')
        d.pin_images(self.previous, manifest('old-1'))
        (self.stage / 'scripts').mkdir()
        (self.stage / 'scripts/deploy.py').write_text(Path(d.__file__).read_text())
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode='w:gz') as archive:
            for file in self.stage.iterdir():
                archive.add(file, arcname=file.name)
        env = dict(os.environ, PATH=str(binaries)+os.pathsep+os.environ['PATH'],
                   TEST_ROOT=str(self.root), TEST_NEW=NEW, TEST_FRONT=B)
        result = subprocess.run([sys.executable, '-c', d.RECEIVER, str(self.root), 'new-2'],
                                input=buffer.getvalue(), capture_output=True, env=env)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b'Previous application release restored and healthy', result.stdout, result.stderr)
        self.assertIn(b'deployment remains failed', result.stderr)
        self.assertNotIn(b'LOCK LOST', result.stderr)
        self.assertEqual(json.loads(state.read_text())['backend'], A)
        self.assertEqual((self.root / 'current').resolve(), self.previous)
        if mode == 'registry':
            self.assertTrue((self.root / 'releases/new-2/images.tar').is_file())

    def test_reusing_different_release_content_is_rejected(self):
        (self.stage / 'manifest.json').write_text(json.dumps(manifest('old-1', DB)))
        with self.assertRaisesRegex(ValueError, 'Release ID already used'):
            d.apply(self.root, self.stage, 'old-1')

    def test_rollback_reloads_retained_images_if_missing(self):
        failure = subprocess.CalledProcessError(1, ['docker', 'image', 'inspect'])
        with patch.object(d, 'image_id', side_effect=[failure, A, B]), \
                patch.object(d, 'run') as run, patch.object(d, 'start_apps') as start:
            d.restore_apps(self.root, self.previous)
            run.assert_called_once_with(['docker', 'image', 'load', '-i', str(self.previous / 'images.tar')])
            start.assert_called_once()

    def test_identical_current_release_is_idempotent(self):
        (self.stage / 'manifest.json').write_text(json.dumps(manifest('old-1')))
        with patch.object(d, 'healthy') as health, patch.object(d, 'run') as run:
            d.apply(self.root, self.stage, 'old-1')
            health.assert_called_once()
            run.assert_not_called()

    def test_backup_is_private_validated_and_partial_is_cleaned(self):
        calls = []
        def runner(args, **kwargs):
            calls.append(args)
            if 'pg_dump' in args:
                kwargs['output'].write(b'PGDMP fixture')
        with patch.object(d, 'run', side_effect=runner):
            result = d.backup(self.root, 'test')
        self.assertEqual(result.stat().st_mode & 0o777, 0o600)
        self.assertEqual(result.parent.stat().st_mode & 0o777, 0o700)
        self.assertTrue(any('pg_restore' in c and '--list' in c for c in calls))
        with patch.object(d, 'run', side_effect=RuntimeError('dump failed')):
            with self.assertRaises(RuntimeError):
                d.backup(self.root, 'failure')
        self.assertFalse(list(result.parent.glob('*.part')))

    def test_existing_secrets_preserved(self):
        value = 'DB_PASSWORD=unchanged\nJWT_SECRET=also-unchanged\n'
        (self.root / '.env').write_text(value)
        with patch.object(d.subprocess, 'run') as run:
            run.return_value.returncode = 0
            d.secrets_file(self.root)
        self.assertEqual((self.root / '.env').read_text(), value)
        self.assertEqual((self.root / '.env').stat().st_mode & 0o777, 0o600)

    def test_legacy_release_is_adopted_without_restarting_database(self):
        (self.root / 'current').unlink()
        (self.root / 'docker-compose.production.yml').write_text('name: educloud\n')
        (self.root / 'database').mkdir()
        (self.root / 'database/init.sql').write_text('-- existing SQL\n')
        def container(ref):
            service = ref.split('-')[1]
            identity = {'backend': A, 'frontend': B, 'db': DB}[service]
            return {'Image': identity, 'State': {'Running': True, 'Health': {'Status': 'healthy'}}}
        def runner(args, **kwargs):
            if args[:3] == ['docker', 'image', 'save']:
                Path(args[args.index('-o')+1]).write_bytes(b'old image archive')
            return '{"success":true}'
        with patch.object(d, 'inspect', side_effect=container), patch.object(d, 'run', side_effect=runner), \
                patch.object(d, 'compose') as compose:
            previous = d.baseline(self.root)
            compose.assert_not_called()
        self.assertEqual((self.root / 'current').resolve(), previous)
        self.assertEqual((previous / 'images.tar').read_bytes(), b'old image archive')
        self.assertEqual((previous / 'database/init.sql').read_text(), '-- existing SQL\n')
        self.assertTrue((previous / 'scripts/deploy.py').is_file())

    def test_missing_secret_with_existing_volume_fails_closed(self):
        with patch.object(d.subprocess, 'run') as run:
            run.return_value.returncode = 0
            with self.assertRaisesRegex(ValueError, 'Restore the existing'):
                d.secrets_file(self.root)
        self.assertFalse((self.root / '.env').exists())

    def registry_stage(self):
        value = registry(manifest('new-2', NEW))
        (self.stage / 'manifest.json').write_text(json.dumps(value))
        (self.stage / 'images.tar').unlink()
        return value

    def test_registry_success_pulls_digests_and_saves_offline_archive_before_changes(self):
        value = self.registry_stage()
        with contextlib.ExitStack() as stack:
            events = self.fixture(stack)
            d.apply(self.root, self.stage, 'new-2')
        calls = [e[1] for e in events if e[0] == 'run']
        pulls = [c for c in calls if 'pull' in c]
        self.assertEqual([c[-1] for c in pulls], [d.registry_ref(s, value[s]) for s in ('backend', 'frontend')])
        self.assertTrue(all(c[1] == '--config' and 'linux/amd64' in c for c in pulls))
        self.assertFalse(any('load' in c for c in calls))
        save = next(c for c in calls if c[:3] == ['docker', 'image', 'save'])
        self.assertEqual(save[-2:], [NEW, B])
        save_index = next(i for i, e in enumerate(events) if e == ('run', save))
        start_index = next(i for i, e in enumerate(events) if e[0] == 'compose')
        self.assertLess(save_index, start_index)
        self.assertEqual((self.root / 'current').resolve().name, 'new-2')

    def test_registry_pull_failure_does_not_touch_secrets_or_containers(self):
        self.registry_stage()
        with patch.object(d, 'image_id', side_effect=lambda ref: NEW if ref.startswith('backend:') else B), \
                patch.object(d, 'run', side_effect=subprocess.CalledProcessError(1, ['docker', 'pull'])), \
                patch.object(d, 'secrets_file') as secret, patch.object(d, 'compose') as compose:
            with self.assertRaises(subprocess.CalledProcessError):
                d.apply(self.root, self.stage, 'new-2')
            secret.assert_not_called()
            compose.assert_not_called()
        self.assertEqual((self.root / 'current').resolve(), self.previous)

    def test_registry_wrong_digest_image_id_fails_before_changes(self):
        self.registry_stage()
        with patch.object(d, 'image_id', side_effect=lambda ref: DB if '@' in ref else NEW if ref.startswith('backend:') else B), \
                patch.object(d, 'run') as run, patch.object(d, 'secrets_file') as secret, patch.object(d, 'compose') as compose:
            with self.assertRaisesRegex(ValueError, 'Tested image mismatch'):
                d.apply(self.root, self.stage, 'new-2')
            secret.assert_not_called()
            compose.assert_not_called()
            self.assertFalse(any('save' in c.args[0] for c in run.call_args_list))

    def test_registry_invalid_digest_and_repository_rejected(self):
        for field, value in [('digest', 'latest'), ('registry_tag', 'attacker/image:new-2')]:
            data = registry(manifest('new-2', NEW))
            data['backend'][field] = value
            (self.stage / 'manifest.json').write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError, 'Invalid registry'):
                d.read_manifest(self.stage / 'manifest.json')

    def test_registry_health_failure_rolls_back_to_legacy_manifest(self):
        self.registry_stage()
        self.check_rollback('health')

    def test_recovery_of_registry_release_uses_local_archive_without_registry(self):
        value = registry(manifest('old-1'))
        (self.previous / 'manifest.json').write_text(json.dumps(value))
        failure = subprocess.CalledProcessError(1, ['docker', 'image', 'inspect'])
        with patch.object(d, 'image_id', side_effect=[failure, A, B]), \
                patch.object(d, 'run') as run, patch.object(d, 'start_apps') as start:
            d.restore_apps(self.root, self.previous)
            run.assert_called_once_with(['docker', 'image', 'load', '-i', str(self.previous / 'images.tar')])
            self.assertEqual(start.call_args.args[2]['mode'], 'registry')

    def test_registry_repeat_is_noop_without_pull(self):
        value = registry(manifest('old-1'))
        (self.previous / 'manifest.json').write_text(json.dumps(value))
        (self.stage / 'manifest.json').write_text(json.dumps(value))
        with patch.object(d, 'healthy') as health, patch.object(d, 'run') as run:
            d.apply(self.root, self.stage, 'old-1')
            health.assert_called_once()
            run.assert_not_called()

    def test_registry_ssh_bundle_has_no_images_or_secrets(self):
        value = self.registry_stage()
        key, hosts = self.root / 'key', self.root / 'hosts'
        key.touch(); hosts.touch()
        members = []
        def runner(args, **kwargs):
            self.assertEqual(args[0], 'ssh')
            self.assertIn('StrictHostKeyChecking=yes', args)
            with tarfile.open(fileobj=kwargs['source'], mode='r:gz') as bundle:
                members.extend(bundle.getnames())
        with patch.dict(os.environ, SSH_KEY=str(key), KNOWN_HOSTS=str(hosts)), \
                patch.object(d, 'verify_images'), patch.object(d, 'run', side_effect=runner):
            d.deploy('azureuser@104.208.81.89', 'new-2', self.stage / 'manifest.json', mode='registry')
        self.assertIn('manifest.json', members)
        self.assertIn('scripts/deploy.py', members)
        self.assertFalse(any(p.endswith(('.tar', '.env')) for p in members))

    def test_explicit_mode_mismatch_is_rejected(self):
        self.registry_stage()
        with self.assertRaisesRegex(ValueError, 'mode does not match'):
            d.deploy('azureuser@104.208.81.89', 'new-2', self.stage / 'manifest.json')

    def test_publish_preserves_tested_ids_and_records_push_digest(self):
        output = self.root / 'published.json'
        calls = []
        def runner(args, **kwargs):
            calls.append(args)
            return 'release: digest: sha256:' + 'e' * 64 + ' size: 123' if args[1] == 'push' else None
        def identity(ref):
            return B if 'frontend' in ref else NEW
        with patch.object(d, 'run', side_effect=runner), patch.object(d, 'image_id', side_effect=identity):
            d.publish_registry(self.stage / 'manifest.json', output)
        result = d.read_manifest(output)
        self.assertEqual(result['backend']['id'], NEW)
        self.assertEqual(result['frontend']['id'], B)
        self.assertEqual(result['mode'], 'registry')
        self.assertEqual(result['backend']['digest'], 'sha256:' + 'e' * 64)
        tags = [c for c in calls if c[1] == 'tag']
        self.assertEqual([c[2] for c in tags], [NEW, B])
        self.assertTrue(all(c[3].endswith(':new-2') for c in tags))
        self.assertFalse(any('build' in c for c in calls))

    def test_publish_missing_digest_or_wrong_id_removes_partial_manifest(self):
        for push_output, bad_id in [('no digest', False), ('digest: sha256:' + 'e' * 64, True)]:
            output = self.root / 'published.json'
            def identity(ref):
                return DB if bad_id and '@' in ref else B if 'frontend' in ref else NEW
            with patch.object(d, 'run', return_value=push_output), patch.object(d, 'image_id', side_effect=identity):
                with self.assertRaisesRegex(ValueError, 'digest|Published image mismatch'):
                    d.publish_registry(self.stage / 'manifest.json', output)
            self.assertFalse(output.exists())

    def test_publish_audit_failure_prevents_push(self):
        with patch.object(d, 'image_id', side_effect=lambda ref: B if 'frontend' in ref else NEW), \
                patch.object(d, 'run', side_effect=ValueError('audit failed')) as run:
            with self.assertRaisesRegex(ValueError, 'audit failed'):
                d.publish_registry(self.stage / 'manifest.json', self.root / 'published.json')
            self.assertEqual(run.call_count, 1)
            self.assertIn('audit_public_images.py', run.call_args.args[0][1])


class ReceiverTests(unittest.TestCase):
    def test_unsafe_archive_is_rejected_and_staging_removed(self):
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode='w:gz') as archive:
            entry = tarfile.TarInfo('../escape')
            entry.size = 1
            archive.addfile(entry, io.BytesIO(b'x'))
        with tempfile.TemporaryDirectory() as directory:
            result = subprocess.run([sys.executable, '-c', d.RECEIVER, directory, 'test-1'],
                                    input=buffer.getvalue(), capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(b'Unsafe archive member', result.stderr)
            self.assertEqual([p.name for p in Path(directory).iterdir()], ['.deploy.lock'])

    def test_cli_validation_returns_nonzero(self):
        result = subprocess.run([sys.executable, str(Path(d.__file__)), 'manifest',
                                 'latest', 'backend:latest', 'frontend:latest'], capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b'unique commit/build', result.stderr)

    def test_competing_lock_rejects_upload_before_staging(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with (root / '.deploy.lock').open('w') as lock:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                result = subprocess.run([sys.executable, '-c', d.RECEIVER, directory, 'test-1'],
                                        input=b'not a tar archive', capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(b'Another deployment is active', result.stderr)
            self.assertEqual([p.name for p in root.iterdir()], ['.deploy.lock'])

    def test_lock_survives_exec_until_child_finishes(self):
        script = b'''import fcntl, os, pathlib, sys
root = pathlib.Path(sys.argv[2])
os.fstat(int(sys.argv[-1]))
with (root / '.deploy.lock').open('a') as other:
    try:
        fcntl.flock(other, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        (root / 'verified').write_text('lock held through exec')
    else:
        raise RuntimeError('deployment lock was lost')
'''
        buffer = io.BytesIO()
        with tarfile.open(fileobj=buffer, mode='w:gz') as archive:
            entry = tarfile.TarInfo('scripts/deploy.py')
            entry.size = len(script)
            archive.addfile(entry, io.BytesIO(script))
        with tempfile.TemporaryDirectory() as directory:
            result = subprocess.run([sys.executable, '-c', d.RECEIVER, directory, 'test-1'],
                                    input=buffer.getvalue(), capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertTrue((Path(directory) / 'verified').exists())
            with (Path(directory) / '.deploy.lock').open('a') as lock:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)


if __name__ == '__main__':
    unittest.main()
