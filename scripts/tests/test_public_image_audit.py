"""Synthetic image layers only: no Docker daemon or registry access."""
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('audit', Path(__file__).parents[1] / 'audit_public_images.py')
a = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(a)


def tar_bytes(files):
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode='w') as archive:
        for name, data in files.items():
            member = tarfile.TarInfo(name)
            member.size = len(data)
            archive.addfile(member, io.BytesIO(data))
    return buffer.getvalue()


class PublicAuditTests(unittest.TestCase):
    def image(self, layers, config=None):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        path = Path(temporary.name) / 'images.tar'
        files = {'config.json': json.dumps(config or {'config': {'Env': ['NODE_ENV=production']}}).encode(),
                 'manifest.json': json.dumps([{'Config': 'config.json',
                                              'Layers': [str(i) + '/layer.tar' for i in range(len(layers))]}]).encode()}
        files.update({str(i) + '/layer.tar': tar_bytes(layer) for i, layer in enumerate(layers)})
        path.write_bytes(tar_bytes(files))
        return path

    def test_clean_archive(self):
        a.audit_archive(self.image([{'app/src/server.js': b'const password = process.env.DB_PASSWORD;'}]))

    def test_deleted_environment_file_is_still_rejected(self):
        path = self.image([{'app/.env': b'fixture'}, {'app/.wh..env': b''}])
        with self.assertRaisesRegex(ValueError, 'Sensitive file'):
            a.audit_archive(path)

    def test_private_key_content_fails_without_echoing_value(self):
        data = b'-----BEGIN PRIVATE KEY-----\n' + b'A' * 64 + b'\nSYNTHETIC_TEST_VALUE'
        with self.assertRaisesRegex(ValueError, 'value suppressed') as result:
            a.audit_archive(self.image([{'tmp/renamed.txt': data}]))
        self.assertNotIn('SYNTHETIC_TEST_VALUE', str(result.exception))

    def test_inline_password_in_application_layer_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'Potential embedded credential'):
            a.audit_archive(self.image([{'app/src/script.js': b'const password = "synthetic-fixture";'}]))

    def test_secret_config_environment_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'Credential ENV'):
            a.audit_archive(self.image([], {'config': {'Env': ['JWT_SECRET=synthetic-fixture']}}))

    def test_secret_in_history_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'image config/history'):
            a.audit_archive(self.image([], {'history': [{'created_by': 'RUN password="synthetic-fixture"'}]}))

    def test_key_format_marker_in_runtime_binary_is_not_a_credential(self):
        a.audit_archive(self.image([{'usr/local/bin/node': b'-----BEGIN PRIVATE KEY-----\0format string'}]))

    def test_real_context_allowlists_exclude_sensitive_and_seed_inputs(self):
        for service in ('backend', 'frontend'):
            patterns = (a.ROOT / service / '.dockerignore').read_text().splitlines()
            for name in ('.env', '.env.production', '.npmrc', '.aws/credentials', 'src/.env',
                         'src/client.key', 'src/nested/.npmrc', 'src/id_ed25519', 'src/node_modules/index.js'):
                self.assertFalse(a.included(name, patterns), (service, name))
            self.assertTrue(a.included('package-lock.json', patterns))
            self.assertTrue(a.included('src/main.tsx', patterns))
        patterns = (a.ROOT / 'backend/.dockerignore').read_text().splitlines()
        self.assertFalse(a.included('src/scripts/seedDemoUsers.js', patterns))
        patterns = (a.ROOT / 'frontend/.dockerignore').read_text().splitlines()
        self.assertTrue(a.included('src/api/axios.test.ts', patterns))


if __name__ == '__main__':
    unittest.main()
