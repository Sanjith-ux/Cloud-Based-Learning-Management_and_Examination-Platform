# EduCloud deployment and recovery

Monday integration steps and the exact future commit list: [MONDAY.md](MONDAY.md).
Use the [CD stage fragment](jenkins-cd-stage.groovy.example) only after inspecting
the dashboard script. Evaluation questions: [VIVA.md](VIVA.md).

The Jenkins dashboard pipeline remains unchanged. Inspect/export its actual script
before integration. The deployment tool builds nothing and requires Python 3.9+
on the Linux amd64 Jenkins agent and Azure host, Docker, OpenSSH, curl, and Compose
with `--wait` support on Azure. Python uses only the standard library.

## Jenkins integration

1. Later create a deployment-only SSH key, authorize its public key on Azure,
   and store the private key as a Jenkins SSH credential. Never copy the personal
   `educloud_azure` private key to the university. Restrict credential access to
   trusted jobs/branches. Docker access grants administrative control of the host.
2. Bind the key's temporary file to `SSH_KEY`, and a separately verified known-hosts
   file to `KNOWN_HOSTS`. Unlock a passphrase-protected key through Jenkins SSH Agent.
   Keep strict host checking. Credentials Binding and SSH Agent plugins must be
   available for that setup. Never print environment variables or archive credentials.
3. Later authorize only the university's public egress CIDR for SSH. No Azure CLI,
   Terraform credentials, DB password, or JWT secret is required by Jenkins CD.
4. Build both images on the same Docker daemon with a unique commit/build tag.
   Run the existing 20 backend and 7 frontend tests against that release before
   recording the manifest. Source-only tests before image builds do not establish
   that identity; see the candidate image checks in MONDAY.md. Do not rebuild,
   retag, prune, or reuse tags afterward.
5. Append a trusted-branch CD stage only after all tests pass. Serialize Jenkins
   deployments too; the server lock rejects concurrent uploads. Use a generous
   timeout for image transfer. A failed release remains a failed Jenkins build
   even when automatic rollback succeeds. Perform public HTTP smoke checks afterward.

Example shell commands inside the future credential/agent bindings, from repo root:

```bash
RELEASE_ID="${GIT_COMMIT}-${BUILD_NUMBER}"
# Existing build/test stages must produce and test these exact tagged images.
mkdir -p .deploy
# Run this in the successful image-test stage, not afresh in the CD stage:
python3 scripts/deploy.py manifest "$RELEASE_ID" \
  "educloud-backend:$RELEASE_ID" "educloud-frontend:$RELEASE_ID" \
  > ".deploy/$RELEASE_ID.json"
scripts/deploy.sh azureuser@104.208.81.89 "$RELEASE_ID" ".deploy/$RELEASE_ID.json"
```

Archive the nonsecret manifest and test reports in Jenkins. The old
`IMAGES_ON_SERVER` bypass is removed: Jenkins must provide locally tested images.
The manifest records Docker image IDs; the tool checks IDs before/after packaging,
after Azure loading, and against running containers. Compose pins image IDs,
not mutable tags. Image OS/architecture must be linux/amd64.

## Server release layout and failure handling

All upload extraction, snapshots, backups, application changes, verification and
rollback happen under one exclusive `/opt/educloud/.deploy.lock`. Each upload has
a private temporary directory. Completed/failed release directories retain their
Compose file, database initialization SQL, image manifest, recovery tool and image
archive. `current` switches atomically only after verification; `previous` records
the last working release. Existing initial deployment files are adopted as a
healthy `legacy-*` release before the first application update.

Reusing a current release with identical IDs is a health-checked no-op. Reusing an
old or failed release ID is rejected. On application startup/health failure, the
tool loads previous images if needed, starts only the previous backend/frontend,
and verifies their image IDs, all container health and HTTP/DB endpoints. It then
exits nonzero. Rollback failure is reported explicitly. Normal termination or SSH
disconnect during application updates attempts the same recovery; power loss or
SIGKILL cannot run recovery and requires manual intervention.

The named `educloud-postgres-data` volume and server `.env` are preserved. The DB
container is not recreated during application updates or rollback. SQL init files
run only for an empty database: schema migrations need separate review and must
remain compatible with the previous application. No volume deletion or database
restore is part of deployment. First-ever deployments have no previous app to restore.

No automatic image/archive/backup cleanup is performed. Retain the current and
previous release, their initialization mount directories and backups. Check disk
space before deployment; copy encrypted backups to approved off-host storage.
Same-VM backups do not protect against VM/disk loss. Treat HTTP as demo-only.

## Backup and application recovery

Before each application update, `pg_dump -Fc` writes a private temporary archive;
`pg_restore --list` validates its table of contents before atomic publication.
Backup failure aborts the update. Files are mode 600 in a mode 700 `backups` directory.
Archive listing is not a restore drill; test restoration into a separate database.
Backups contain sensitive data: never commit or publish them.

On Azure, these commands acquire the deployment lock themselves:

```bash
python3 /opt/educloud/current/scripts/deploy.py backup /opt/educloud
# Replace RELEASE_ID with a retained working release, including legacy-* if needed.
python3 /opt/educloud/current/scripts/deploy.py recover /opt/educloud RELEASE_ID
python3 /opt/educloud/current/scripts/deploy.py verify /opt/educloud
```

Manual recovery restores application containers/configuration, never DB contents.
If `current` is missing after an interrupted first update, invoke a retained
`/opt/educloud/releases/RELEASE_ID/scripts/deploy.py` instead.

## Manual database restoration — explicit maintenance approval only

Never run this automatically on application failure. Preserve the original database
and take a fresh backup first. Choose unused restore/archive database names below.
On Azure, hold the same lock throughout verification and maintenance:

```bash
cd /opt/educloud
exec 9>.deploy.lock
flock -n 9 || exit 1
BACKUP=/opt/educloud/backups/REPLACE_WITH_VERIFIED_ARCHIVE.dump
docker exec -i educloud-db-1 pg_restore --list < "$BACKUP" >/dev/null
docker exec educloud-db-1 createdb -U lms_user -O lms_user educloud_restore
docker exec -i educloud-db-1 pg_restore -U lms_user --no-owner \
  --exit-on-error -d educloud_restore < "$BACKUP"
docker exec educloud-db-1 psql -U lms_user -d educloud_restore -c '\dt'
# Validate records and application compatibility in the restored database first.
# ONLY after approval for cutover and a maintenance window:
C=(docker compose -p educloud --env-file /opt/educloud/.env \
  --env-file /opt/educloud/current/.env.images \
  -f /opt/educloud/current/docker-compose.production.yml)
"${C[@]}" stop frontend backend
docker exec educloud-db-1 psql -U lms_user -d postgres -v ON_ERROR_STOP=1 \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='lms_db' AND pid <> pg_backend_pid();"
docker exec educloud-db-1 psql -U lms_user -d postgres -v ON_ERROR_STOP=1 \
  -c 'ALTER DATABASE lms_db RENAME TO lms_db_before_restore;'
docker exec educloud-db-1 psql -U lms_user -d postgres -v ON_ERROR_STOP=1 \
  -c 'ALTER DATABASE educloud_restore RENAME TO lms_db;'
"${C[@]}" up -d --no-build --pull never --no-deps --wait backend
"${C[@]}" up -d --no-build --pull never --no-deps --force-recreate --wait frontend
python3 current/scripts/deploy.py verify /opt/educloud
# Keep lms_db_before_restore until recovery is explicitly accepted.
exec 9>&-
```

## Local verification

```bash
python3 -B -m unittest discover -s scripts/tests -v
bash -n scripts/deploy.sh
DB_PASSWORD=validation-only JWT_SECRET=validation-only \
  BACKEND_IMAGE=backend:check FRONTEND_IMAGE=frontend:check \
  docker compose -f docker-compose.production.yml config --quiet
git diff --check
```

Deployment checks use real process locks and mocked Docker/Compose; they do not
contact Azure. Existing backend tests additionally require an isolated PostgreSQL
test database. Do not point tests at production or use production environment files.
