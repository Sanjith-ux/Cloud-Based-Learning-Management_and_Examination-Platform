# EduCloud viva notes

| Question | Answer |
| --- | --- |
| What runs on Azure? | One Ubuntu 24.04 amd64 VM running Nginx/React, Node.js 22/Express and PostgreSQL 16 containers through Docker Compose. |
| Why Docker? | Images package the application and runtime consistently. Containers share the host kernel; they are not separate VMs. |
| Why Compose? | It connects the three services, configures health checks and restart policies, and attaches persistent database storage. Kubernetes is unnecessary for this demonstration. |
| Why a frontend multi-stage build? | Node builds the Vite assets; the final Nginx image serves static files without shipping frontend build dependencies. |
| What is different between development and production? | Existing local Compose publishes 8080:80; production publishes 80:80. Backend 5001 and PostgreSQL 5432 remain private. |
| How does the frontend call the backend? | Axios uses relative /api. Nginx proxies it to backend:5001 over the Compose network. The browser never connects directly to backend port 5001. |
| What does Jenkins do today? | EduCloud-CI checks out docker-integration, validates, tests and builds images on the root-labelled agent. Its actual pipeline is stored in the dashboard. CD is prepared, not yet integrated. |
| What does the root agent label mean? | It selects a Jenkins node. It does not prove that its operating-system account is root. |
| CI versus CD? | CI checks that a change builds and passes tests. The proposed CD stage transfers those tested images and deploys them to the existing Azure VM. |
| Does polling deploy every minute? | Polling checks SCM every minute and schedules builds when changes are detected. A new CD stage would run only after successful earlier stages and the trusted branch gate. |
| Which tests exist? | 20 backend tests with an isolated PostgreSQL database, 7 frontend tests, and 20 deployment checks covering locking, identities, failure handling and rollback. These are not a complete penetration or load test. |
| How do we avoid deploying different images? | Unique commit/build tags identify candidates. A manifest records tested Docker image IDs. The engine verifies IDs before/after packaging, after loading and in running containers; Compose pins IDs. Azure does not rebuild during deployment. |
| Why linux/amd64? | The Azure VM and university Jenkins computer are x86-64; the Mac is ARM64. Docker image architecture must match the deployment target. |
| What did Terraform create? | Eight resources: resource group, virtual network, subnet, static Standard public IP, NSG, NIC, NIC–NSG association and Linux VM. |
| Which Azure configuration did we choose? | EduCloud-RG in eastasia; educloud-vm, Standard_B2als_v2, azureuser, 30 GB Standard_LRS OS disk. No extra managed database, registry or Kubernetes service. |
| What does cloud-init do? | Installs Docker Engine/Compose from Docker's official Ubuntu repository and Git, starts Docker, adds the configured administrator to its group and creates /opt/educloud. It does not deploy our app. |
| Why review a Terraform plan? | It previews changes. We apply a saved, reviewed plan; adding university SSH access should update only the NSG, with no VM replacement. |
| Why keep Terraform state private? | It maps configuration to live resources and can contain sensitive values. Losing it risks duplicate provisioning; it is not a deployment artifact or Git file. |
| What is committed from Terraform? | Configuration, the safe tfvars example and provider lock file. Real tfvars, state, provider downloads and saved plans are excluded. |
| How is SSH protected? | Trusted /32 source CIDRs, public-key authentication, strict verified host checking and a separate Jenkins deployment key. The personal private key never goes to the university. |
| Client key versus host key? | The client key authenticates Jenkins to Azure. The verified host key authenticates Azure to Jenkins and protects against connecting to an impostor. |
| What privileges does the deployment user have? | Docker-group access, which is effectively host-administrator access. Only trusted pipeline jobs and maintainers may use this credential. |
| Where are application secrets? | The existing mode-600 server .env. Deployments preserve it; Jenkins needs neither its DB password nor JWT secret. |
| How is database data preserved? | The stable named volume educloud-postgres-data survives application container replacement. Application updates and rollback do not recreate the database container or restore data. |
| How are backups verified? | pg_dump creates a private custom-format archive; pg_restore lists its contents. We additionally restored a backup into isolated tmpfs PostgreSQL and compared its data. Same-VM backups do not protect against VM loss. |
| How is concurrency prevented? | A server-side flock is acquired before upload extraction and held through verification and rollback. Future Jenkins builds should also queue rather than overlap. |
| What happens if deployment fails? | The engine restores and health-checks the previous app images/configuration. The deployment still exits nonzero so Jenkins reports failure. Database contents are never automatically restored. |
| Did we break the live app to test rollback? | No. Deployment checks use real receiver processes/locks and mocked Docker/Compose failures. Live deployment and repeat-deployment checks passed; this is not a live rollback drill. |
| What if rollback fails or the machine loses power? | Use a retained release's recovery script under the same lock, inspect health and preserve the database. A power loss or SIGKILL cannot run automatic recovery. |
| Is repeating deployment safe? | The current release with identical image IDs is a health-checked no-op. The verified repeat kept all container IDs/start times, data and environment bytes unchanged. Reusing an old/failed release ID is rejected. |
| What security work remains? | Backend body-parser is patched to 2.4.0 and the deployed runtime audit had zero findings at verification time. Existing frontend advisories remain; HTTP is demo-only. Audit results can change over time. |
| Is the platform highly available or free? | No. One VM is a single failure point. Compute, disk, public IP and traffic can incur charges against student credit; current pricing needs verification. |
| How are Jenkins results demonstrated? | Show the actual job configuration and console stages, test counts, archived tested-image manifest, exact running image IDs, healthy containers and public /api endpoints. Do not display secrets. |

Last verified deployed release: `patched-20261205T164837Z` at
http://104.208.81.89. Local evidence is in ignored `.deploy/evaluation-evidence.json`.
