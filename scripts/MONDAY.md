# Monday: EduCloud Jenkins CD command sheet

These are future manual steps, not commands already executed. Keep the working
Azure deployment as the fallback. No Jenkinsfile exists or is required.

## 0–5 minutes: inspect and preserve the working job

1. Open **EduCloud-CI → Configure**. Save its current dashboard script privately
   outside Git (or take a private configuration backup). Check whether it is
   Declarative or Scripted, its checkout directory, build tags, test database,
   environment variables and post-build cleanup. Do not replace the pipeline.
2. Confirm agent label `root`, branch `docker-integration`, Git credential
   `githubcredentials` and existing every-minute SCM polling. A label is not a
   Unix username. Temporarily prevent new builds while editing; let running builds
   finish. Preserve and restore polling; never abort an active deployment.
3. In **Manage Jenkins → Plugins → Installed**, check **SSH Agent** and
   **Credentials Binding**. Use the job's **Pipeline Syntax / Snippet Generator**
   for this installed Jenkins version. If missing plugins require a restart or
   approval, use the fallback rather than risk the working CI.
4. Run on the actual Linux agent/account, outside the repository workspace:

```bash
whoami
uname -m                         # expected x86_64
python3 --version                # 3.9+
docker version                  # account must reach the same build daemon
docker compose version
command -v ssh ssh-agent curl bash
curl -4 --fail --max-time 15 https://api.ipify.org; printf '\n'
```

Record the university IPv4; confirm the Jenkins agent uses that same public egress
address (especially if Jenkins is containerized). Azure must accept outbound TCP
22 from that network. Jenkins needs no Azure CLI, Terraform state or app secrets.

## 5–15 minutes: separate key, network access and host verification

### University terminal: generate the deployment key only on Monday

Use a trusted account with access to Jenkins credentials configuration. Never use
or copy the Mac's personal private key. Do not run this in a Jenkins console step.

```bash
umask 077
KEY_DIR=$(mktemp -d "${TMPDIR:-/tmp}/educloud-jenkins-key.XXXXXX")
chmod 700 "$KEY_DIR"
ssh-keygen -t ed25519 -a 64 -C educloud-jenkins-cd \
  -f "$KEY_DIR/id_ed25519"        # enter a strong passphrase interactively
ssh-keygen -lf "$KEY_DIR/id_ed25519.pub"
```

Keep this terminal open. Transfer **only** `id_ed25519.pub` to the Mac as
`.deploy/jenkins-deploy.pub`, e.g. using trusted removable media. Compare the public
key fingerprint on both computers. Keep the private file on the university machine.

### Mac: allow university IPv4 through Terraform, preserving existing access

Run from this repository root using the existing initialized Terraform directory
and its existing local state. Do not run Terraform in a fresh university checkout:
without that state it may plan duplicate resources. Do not copy state or personal
keys into Jenkins. Replace the one placeholder below with the observed IPv4.

```bash
export UNIVERSITY_IP='REPLACE_WITH_UNIVERSITY_IPV4'
export MAC_IP=$(curl -4 --fail --silent --show-error --max-time 15 https://api.ipify.org)
python3 - <<'PY'
import ipaddress, json, os, re
from pathlib import Path
p = Path('terraform/terraform.tfvars')
text = p.read_text()
m = re.search(r'(?m)^ssh_source_cidrs\s*=\s*(\[[^\]]*\])', text)
assert m, 'Trusted CIDR list not found; stop for manual review'
cidrs = json.loads(m[1])  # existing list uses JSON-compatible HCL strings
for name in ('MAC_IP', 'UNIVERSITY_IP'):
    ip = ipaddress.IPv4Address(os.environ[name])
    assert ip.is_global, 'Use the actual public IPv4'
    if str(ip) + '/32' not in cidrs:
        cidrs.append(str(ip) + '/32')
assert all(ipaddress.IPv4Network(c).prefixlen > 0 for c in cidrs)
p.write_text(text[:m.start(1)] + json.dumps(cidrs) + text[m.end(1):])
print('Preserved existing trusted CIDRs and added Mac/university /32 access')
PY
cd terraform
export ARM_SUBSCRIPTION_ID="$(az account show --query id -o tsv)"
test -n "$ARM_SUBSCRIPTION_ID"
terraform validate
terraform plan -input=false -out=university-ssh.tfplan
terraform show -no-color university-ssh.tfplan
```

Review **0 add, 1 change, 0 destroy**, only
`azurerm_network_security_group.educloud`'s `SSH-Trusted-IPs` source CIDRs. Every
previous CIDR must remain; ports, protocol, access, priority and HTTP stay the same.
If already authorized, expect no changes and skip apply. Stop on anything else;
do not use targeting to conceal an unexpected change. Do not run providers lock.

After reviewing that exact saved plan, manually run on the Mac:

```bash
terraform apply -input=false university-ssh.tfplan
cd ..
```

These are Monday instructions; nothing is applied now. Do not change the VM,
public IP or SSH rule to 0.0.0.0/0.

### Mac: authorize the Jenkins public key and transfer the verified host key

The following command appends one restricted key without replacing existing keys.
`restrict` disables PTY, forwarding and user rc execution while allowing the
noninteractive commands needed by the receiver. Docker access remains privileged.

```bash
ssh-keygen -lf .deploy/jenkins-deploy.pub  # compare with university fingerprint
ssh -T -o BatchMode=yes -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile=terraform/.terraform/educloud_known_hosts \
  -i ~/.ssh/educloud_azure azureuser@104.208.81.89 '
set -eu
umask 077
mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"
touch "$HOME/.ssh/authorized_keys"
chmod 600 "$HOME/.ssh/authorized_keys"
IFS= read -r key
case "$key" in "ssh-ed25519 "*) ;; *) exit 1 ;; esac
entry="restrict $key"
grep -Fqx -- "$entry" "$HOME/.ssh/authorized_keys" ||
  printf "%s\n" "$entry" >> "$HOME/.ssh/authorized_keys"
' < .deploy/jenkins-deploy.pub

cp terraform/.terraform/educloud_known_hosts .deploy/educloud_known_hosts
ssh-keygen -lf .deploy/educloud_known_hosts
```

Transfer `.deploy/educloud_known_hosts` to the university using trusted media. It
contains the **host public key**, not a client private key. Expected verified
ED25519 fingerprint for `104.208.81.89`:
`SHA256:hevqHKLhtqlzbwQzVWKSe/SaBj07LNYE7xl4ZNMN6fw`.
Do not trust a new `ssh-keyscan` result or accept an unknown key without independent
verification. On mismatch, stop rather than removing the trusted host entry.

University terminal (replace the media path):

```bash
install -m 600 /REPLACE_WITH_TRUSTED_MEDIA/educloud_known_hosts "$KEY_DIR/educloud_known_hosts"
ssh-keygen -F 104.208.81.89 -f "$KEY_DIR/educloud_known_hosts"
ssh-keygen -lf "$KEY_DIR/educloud_known_hosts"  # compare expected fingerprint
eval "$(ssh-agent -s)"
ssh-add "$KEY_DIR/id_ed25519"                # enter the new key's passphrase
export SSH_KEY="$KEY_DIR/id_ed25519"
export KNOWN_HOSTS="$KEY_DIR/educloud_known_hosts"
ssh -T -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile="$KNOWN_HOSTS" -o ConnectTimeout=15 \
  -i "$SSH_KEY" azureuser@104.208.81.89 \
  'hostname; df -h /; readlink /opt/educloud/current; python3 /opt/educloud/current/scripts/deploy.py verify /opt/educloud'
```

Record the current working release before integration. The terminal agent is for
manual smoke checks; Jenkins' SSH Agent binding must
load the key separately. Do not rely on Jenkins inheriting this terminal's agent.

### Jenkins dashboard: credentials

In the credentials store visible to **EduCloud-CI** (folder-scoped where possible):

| ID | Kind | Value |
| --- | --- | --- |
| `educloud-azure-deploy` | SSH Username with private key | Username `azureuser`; new university private key; its passphrase in the passphrase field. |
| `educloud-azure-known-hosts` | Secret file | Upload the independently verified `educloud_known_hosts` file. Its contents are public but the binding manages its path safely. |

For the private key, use a local trusted editor on the university machine and the
credential form's **Enter directly** field. Never print it in terminal output,
pipeline code or build logs. Leave `githubcredentials` unchanged. Limit job
configuration/credential access to trusted maintainers; do not expose credentials
to pull-request jobs. The deploy user belongs to Docker's group, effectively
granting host administration.

Before enabling CD, use Snippet Generator to bind both credentials plus SSH Agent
in the existing job, and run only the read-only SSH `hostname`/health command above.
This validates Jenkins' own account/agent; terminal SSH success alone is insufficient.
Do not attach the deployment stage until that binding check succeeds.

Clear the clipboard after import. Keep the private file only until the remaining
manual checks are finished, then use the cleanup command at the end. Retain its
public key fingerprint for revocation. Do not delete the Jenkins credential.

## 15–25 minutes: adapt existing builds/tests, then append CD

**Dependencies on the actual dashboard configuration — inspect before editing:**

- Determine Declarative versus Scripted syntax and the repository working directory.
- Keep the existing checkout, validation, test stages, Git credential and polling.
- Keep build/test/CD on the same `root` agent, workspace and Docker daemon. No
  cleanup, later rebuild or mutable retag may occur between tests and deployment.
- After the actual checkout, set `env.RELEASE_ID = "${env.GIT_COMMIT}-${env.BUILD_NUMBER}"`.
  Confirm `GIT_COMMIT` is the checked-out SHA and `GIT_BRANCH` is
  `origin/docker-integration` or `docker-integration`. The template fails closed
  otherwise. Do not use `when { branch ... }` for this ordinary dashboard job.
- Merge Declarative `options { disableConcurrentBuilds() }` into existing options,
  or merge its Scripted equivalent into existing job properties. Queue builds;
  do not use `abortPrevious: true`. Preserve existing triggers and parameters.
- Do not ignore earlier failures with `catchError`, `returnStatus`, or an `|| true`
  deployment wrapper. A failed or unstable test result must prevent deployment.
- If current tests run only against source **before** image builds, they do not
  prove the image contents. Add candidate image checks before manifest promotion.
  The actual isolated test DB/network setup must be inspected, not guessed.

Image build/test adapter below is a **shell recipe**, not a replacement pipeline.
Merge it with the existing stages, using their actual isolated DB settings.
`CI_TEST_NETWORK` must be an existing isolated Docker test network;
`CI_TEST_ENV` must be an absolute path to a private **synthetic test-only** env file
providing DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD and JWT_SECRET reachable
from that network. No production environment or live database is permitted.
Initialize that isolated database using the existing SQL initialization procedure.

```bash
set -euo pipefail
set +x
: "${RELEASE_ID:?Set from checkout SHA and build number}"
: "${CI_TEST_NETWORK:?Map to actual isolated test network}"
: "${CI_TEST_ENV:?Absolute test-only env path required}"
mkdir -p .deploy
docker build --platform linux/amd64 -t "educloud-backend:$RELEASE_ID" backend
docker build --platform linux/amd64 --target builder --build-arg VITE_API_URL=/api \
  -t "educloud-frontend-test:$RELEASE_ID" frontend
docker build --platform linux/amd64 --build-arg VITE_API_URL=/api \
  -t "educloud-frontend:$RELEASE_ID" frontend

docker run --rm --network "$CI_TEST_NETWORK" --env-file "$CI_TEST_ENV" \
  --mount "type=bind,src=$PWD/backend/tests,dst=/app/tests,readonly" \
  --mount "type=bind,src=$PWD/database,dst=/database,readonly" \
  "educloud-backend:$RELEASE_ID" npm test
docker run --rm "educloud-frontend-test:$RELEASE_ID" npm test -- --run
# Verify the final Nginx image contains the same assets as the tested builder.
docker run --rm --entrypoint sh "educloud-frontend-test:$RELEASE_ID" \
  -c 'cd /app/dist && find . -type f -exec sha256sum {} \; | sort' \
  > ".deploy/$RELEASE_ID.assets.sha256"
docker run --rm -i --entrypoint sh "educloud-frontend:$RELEASE_ID" \
  -c 'cd /usr/share/nginx/html && sha256sum -c -' \
  < ".deploy/$RELEASE_ID.assets.sha256"
# ONLY after all tests/checks pass; freeze the tags/images after this point.
python3 scripts/deploy.py manifest "$RELEASE_ID" \
  "educloud-backend:$RELEASE_ID" "educloud-frontend:$RELEASE_ID" \
  > ".deploy/$RELEASE_ID.json"
```

Use existing caches; do not prune images or repeat builds in CD. The final image
checks must not be skipped just because source tests passed. If frontend tests run
through another existing mechanism, preserve it and still verify the final assets.

Append [jenkins-cd-stage.groovy.example](jenkins-cd-stage.groovy.example) **after all
successful validation, tests and image checks**, before existing cleanup. It is a
registry-mode example: first integrate the Docker Hub publish stage using
[DEPLOYMENT.md](DEPLOYMENT.md#docker-hub-integration-into-the-existing-dashboard-job),
or follow that section's exact SSH fallback edits to retain image transfer.
The CD example is a
Declarative stage fragment, not a full Jenkinsfile. For Scripted Pipeline, adapt
its credential bindings and shell body to the actual `stage`/`node` structure,
with an explicit successful-test gate. Use Snippet Generator; do not paste
Declarative `when`, `steps` or `post` blocks into a Scripted pipeline.

The supplied IDs are proposed new credential IDs, not claims that they already
exist. Required upstream values are `RELEASE_ID`, `GIT_COMMIT`, `GIT_BRANCH` and
`BUILD_NUMBER`. For a subdirectory checkout, keep credential bindings outside
`dir(...)` and put the shell body inside the actual checkout directory; adjust the
artifact path too. Credential files must not become browsable workspace files.
Stage timeout is 20 minutes; estimate image transfer time
against the university uplink before starting. The manifest is archived exactly;
never archive `.env`, credentials, backups, state, image archives or the workspace.

If tests can mark the build unstable while continuing, fix the CD success gate
within the actual pipeline before enabling CD (Declarative supports
`skipStagesAfterUnstable()` in existing options). No stage should deploy from an
unsuccessful CI run. Restore job scheduling only after credentials, source trust,
image promotion and pipeline syntax have been checked; then trigger one build.

## 25–30 minutes: verify, or use the fallback

Show a successful **EduCloud-CI** build, 20 backend/7 frontend checks and its
archived tested-image manifest. On the university terminal, using an unlocked
authorized key or the same Jenkins credential bindings, run:

```bash
ssh -T -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile="$KNOWN_HOSTS" -i "$SSH_KEY" azureuser@104.208.81.89 '
set -e
python3 /opt/educloud/current/scripts/deploy.py verify /opt/educloud
readlink /opt/educloud/current
docker ps --format "{{.Names}} {{.Status}}"
docker inspect --format "{{.Name}} {{.Image}}" educloud-backend-1 educloud-frontend-1
'
curl -4 --fail --max-time 20 http://104.208.81.89/api/health
curl -4 --fail --max-time 20 http://104.208.81.89/api/db-test
```

Alternatively, run these SSH checks in a Jenkins `sh` step inside the same
credential/SSH Agent bindings. Never extract a private key from Jenkins just to
run them. Compare inspected image IDs
with the archived manifest. Open http://104.208.81.89 in a browser; inspect requests
to relative `/api`. HTTP is for synthetic demonstration data only.

Fallback: if pipeline configuration, plugins, trust, network access or candidate
image testing is unresolved, retain the original CI script and show the already
healthy Azure release plus the saved evaluation evidence. Do not rush a new full
build/transfer beyond the access window. Do not kill a running deployment to save
time. Existing frontend advisories remain outside this integration change.

If a new application release fails, let automatic recovery finish; Jenkins must
remain failed. If health is restored, no manual recovery is needed. Check health
before retrying with a **new build/release ID**. For explicit manual application
recovery, replace the placeholder with the working release recorded before the
failed attempt (do not assume a stale `previous` link identifies it), then run:

```bash
ssh -T -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile="$KNOWN_HOSTS" -i "$SSH_KEY" azureuser@104.208.81.89 '
set -e
WORKING_RELEASE=REPLACE_WITH_RECORDED_WORKING_RELEASE
python3 /opt/educloud/current/scripts/deploy.py recover /opt/educloud "$WORKING_RELEASE"
python3 /opt/educloud/current/scripts/deploy.py verify /opt/educloud
'
```

If the previous link is absent or this is a power-loss recovery, inspect retained
release manifests and choose the last known healthy release explicitly; see
[DEPLOYMENT.md](DEPLOYMENT.md). Recovery restores applications only. Never restore
over the live DB automatically, delete its volume, or prune retained images.

After manual checks, unload the terminal key, stop this temporary agent and remove
the temporary private file on the university machine:

```bash
ssh-add -d "$KEY_DIR/id_ed25519"
ssh-agent -k
rm -f "$KEY_DIR/id_ed25519"
```

## Exact future commit list

Review and approve before committing/pushing. Jenkins cannot fetch unpushed files;
the new source must be available on GitHub before Monday's CD run. No commit or
push is performed by these instructions. Stage **only** these reviewed paths:

```text
.gitignore
backend/Dockerfile
backend/package-lock.json
frontend/Dockerfile
frontend/.dockerignore
docker-compose.production.yml
scripts/deploy.sh
scripts/deploy.py
scripts/audit_public_images.py
scripts/tests/test_deploy.py
scripts/tests/test_public_image_audit.py
scripts/DEPLOYMENT.md
scripts/MONDAY.md
scripts/VIVA.md
scripts/jenkins-cd-stage.groovy.example
scripts/jenkins-dockerhub-publish-stage.groovy.example
terraform/providers.tf
terraform/main.tf
terraform/variables.tf
terraform/outputs.tf
terraform/cloud-init.yaml
terraform/terraform.tfvars.example
terraform/.terraform.lock.hcl
```

Use `git diff --check`, review the eventual staged diff and file list before a
separately authorized commit. Avoid `git add .`. Never force-add ignored files.
`.deploy/` (including evidence), real tfvars/env files, state, plans, private keys,
database dumps, image archives and `.terraform/` remain excluded. The provider
lock file and safe tfvars example remain eligible. Keep a private copy of evidence
for the evaluation; never upload the whole `.deploy/` directory to Jenkins.

References: [Jenkins SSH Agent](https://www.jenkins.io/doc/pipeline/steps/ssh-agent/),
[Credentials Binding](https://www.jenkins.io/doc/pipeline/steps/credentials-binding/),
[credentials types](https://www.jenkins.io/doc/book/using/using-credentials/) and
[Pipeline syntax/options](https://www.jenkins.io/doc/book/pipeline/syntax/).
