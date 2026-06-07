<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,45:326CE5,100:16A34A&height=200&section=header&text=mini-flipkart%20on%20EKS&fontSize=42&fontColor=ffffff&animation=fadeIn" alt="EKS Banner" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/App-mini--flipkart-2563EB?style=for-the-badge" alt="App" />
  <img src="https://img.shields.io/badge/Platform-Amazon%20EKS-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white" alt="EKS" />
  <img src="https://img.shields.io/badge/Orchestration-Kubernetes-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white" alt="K8s" />
  <img src="https://img.shields.io/badge/Path-EC2%20%E2%86%92%20Docker%20%E2%86%92%20K8s-16A34A?style=for-the-badge" alt="Path" />
</p>

# Project 11: Application Deployment End-to-End on Kubernetes (EKS)

**Application name:** `mini-flipkart`

> Learning style: **Understand the story first → see architecture → create EKS in AWS Console → deploy YAML manifests in clear order.**

Demo login:

```text
Email: demo@devopsmate.com
Password: password
```

---

## Agenda

| Step | What you do |
|---|---|
| 1 | Understand why we move **EC2 → Docker → Kubernetes** |
| 2 | Learn Kubernetes architecture (control plane + worker nodes) |
| 3 | See what happens internally when DevOps applies a Deployment |
| 4 | Learn Namespace, ConfigMap, Secret, Deployment, StatefulSet, Service, Ingress |
| 5 | Create **EKS cluster** in AWS Console |
| 6 | Push Docker images to **ECR** |
| 7 | Deploy `mini-flipkart` manifests to EKS |
| 8 | Access app using **domain / host mapping** via Ingress |

---

## Journey So Far (Clear Sequence)

```mermaid
flowchart LR
  classDef done fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#111827;
  classDef now fill:#dbeafe,stroke:#2563eb,stroke-width:3px,color:#111827;

  P9["Project 09\nEC2 + PM2\nOne server manual"]
  P10["Project 10\nDocker containers\n12 boxes on one host"]
  P11["Project 11\nEKS + Kubernetes\nAuto-heal + scale"]

  P9 --> P10 --> P11

  class P9,P10 done
  class P11 now
```

| Project | How app runs | Main problem solved | New problem created |
|---|---|---|---|
| **09 EC2** | All services on one VM with PM2 | First real deployment | Manual recovery, no auto scaling |
| **10 Docker** | Each service in its own container | Isolation + repeatable images | Still one machine; if node dies, all containers die |
| **11 EKS/K8s** | Containers orchestrated across nodes | **Auto-healing, scaling, rollout, traffic routing** | More concepts to learn (worth it for production) |

---

## Why Move from Docker to Kubernetes?

### Docker solved packaging — not production operations

In Project 10 you learned:

- Build image once → run anywhere
- Each microservice in its own container
- `docker ps`, `docker logs`, `docker exec` for debugging

But on a single Docker host:

| Problem | What happens |
|---|---|
| Container crash | Stays down until you manually `docker run` again |
| Server crash | All 12 containers go offline together |
| Traffic spike | You manually add more containers / bigger EC2 |
| New app version | Manual stop old container, start new one (downtime risk) |
| Secret/config change | Rebuild or re-run with new `-e` flags |

### Kubernetes (on EKS) gives you production behavior

| Capability | Real-life meaning |
|---|---|
| **Auto-healing** | Pod dies → controller creates a new pod automatically |
| **Self-healing nodes** | Unhealthy node → workloads rescheduled to healthy nodes |
| **Scaling** | Increase replicas when load increases |
| **Rolling updates** | Deploy v2 without taking whole app down |
| **Service discovery** | Services talk by DNS name (`api-gateway`, `mysql`) |
| **Ingress routing** | One domain routes `/` to frontend and `/api` to gateway |
| **Secrets management** | Passwords in Secret object, not hardcoded in image |

> **Simple story:** Docker packs your lunch. Kubernetes runs the entire restaurant — staff replacement, more counters during rush hour, and routing customers to the right counter.

---

## Kubernetes Architecture (Control Plane + Worker Nodes)

```mermaid
flowchart TB
  classDef control fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
  classDef worker fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#111827;
  classDef store fill:#ffedd5,stroke:#f97316,stroke-width:2px,color:#111827;

  subgraph CP["Control Plane (EKS manages this for you)"]
    API["API Server\nFront door of cluster"]
    ETCD["etcd\nCluster memory / state DB"]
    SCH["Scheduler\nPicks best node"]
    CTL["Controllers\nKeep desired state"]
  end

  subgraph W1["Worker Node 1"]
    K1["kubelet agent"]
    P1["Pod: api-gateway"]
    P2["Pod: auth-service"]
  end

  subgraph W2["Worker Node 2"]
    K2["kubelet agent"]
    P3["Pod: web"]
    P4["Pod: product-service"]
  end

  API <--> ETCD
  API --> SCH
  API --> CTL
  CTL <--> ETCD
  SCH --> API
  API --> K1
  API --> K2
  K1 --> P1
  K1 --> P2
  K2 --> P3
  K2 --> P4

  class API,ETCD,SCH,CTL control
  class K1,K2,P1,P2,P3,P4 worker
  class ETCD store
```

| Component | Role in simple words |
|---|---|
| **API Server** | Receives all requests (`kubectl apply`, scheduler, controllers) |
| **etcd** | Stores desired + current state (deployments, pods, services) |
| **Scheduler** | Finds a node with enough CPU/RAM and assigns pod |
| **Controllers** | Watch etcd and fix drift (example: want 2 pods, only 1 running → create 1 more) |
| **kubelet** | Agent on each worker node; pulls image and starts containers |
| **Pod** | Smallest run unit (1+ containers sharing network) |

---

## What Happens When DevOps Applies a Deployment (Animated Flow)

**Scenario:** DevOps engineer runs `kubectl apply -f 20-api-gateway.yaml` and says *"I need 2 replicas of api-gateway deployment."*

```mermaid
sequenceDiagram
  autonumber
  participant Dev as DevOps Engineer
  participant API as API Server
  participant ETCD as etcd
  participant CTL as Deployment Controller
  participant SCH as Scheduler
  participant KUB as kubelet (Worker Node)
  participant POD as Pod / Container

  Dev->>API: kubectl apply Deployment (replicas=2)
  API->>ETCD: Save desired state
  ETCD-->>CTL: Watch event: new Deployment
  CTL->>ETCD: Create 2 Pod objects (pending)
  SCH->>ETCD: Read unscheduled pods
  SCH->>API: Bind pod to Node-A and Node-B
  API->>ETCD: Update pod -> node assignment
  KUB->>API: What pods should run on my node?
  API-->>KUB: Run api-gateway pod spec
  KUB->>POD: Pull image from ECR + start container
  POD-->>KUB: Container healthy (readiness probe)
  KUB->>API: Pod status = Running
  API->>ETCD: Update current state
```

**If a pod crashes later:**

```mermaid
sequenceDiagram
  autonumber
  participant POD as Pod (crashed)
  participant KUB as kubelet
  participant API as API Server
  participant ETCD as etcd
  participant CTL as Deployment Controller
  participant SCH as Scheduler
  participant NEW as New Pod

  POD--xKUB: Container exits / fails health check
  KUB->>API: Pod status = Failed
  API->>ETCD: Update state
  ETCD-->>CTL: Desired replicas still = 2, running = 1
  CTL->>ETCD: Create replacement Pod
  SCH->>API: Schedule replacement on healthy node
  API->>NEW: kubelet starts new container
  NEW-->>API: Pod Running again
```

That is **auto-healing** — no manual `docker run`.

---

## Kubernetes Objects Used in This Project

```mermaid
flowchart LR
  classDef obj fill:#f1f5f9,stroke:#334155,stroke-width:2px,color:#111827;

  NS["Namespace\nmini-flipkart"]
  CM["ConfigMap\nservice URLs, DB host"]
  SEC["Secret\nDB password, JWT"]
  SS["StatefulSet\nMySQL + persistent disk"]
  DEP["Deployment\nstateless microservices"]
  SVC["Service\nstable internal DNS"]
  ING["Ingress\ndomain routing"]

  NS --> CM
  NS --> SEC
  NS --> SS
  NS --> DEP
  DEP --> SVC
  SVC --> ING

  class NS,CM,SEC,SS,DEP,SVC,ING obj
```

| Object | Why we use it in mini-flipkart |
|---|---|
| **Namespace** | Isolate all Project 11 resources under `mini-flipkart` |
| **ConfigMap** | Non-secret config (service URLs, DB host/port/name) |
| **Secret** | Passwords and JWT secret |
| **StatefulSet** | MySQL needs stable identity + persistent volume |
| **Deployment** | Stateless services (gateway, auth, product, web, etc.) |
| **Service** | Stable DNS name inside cluster (`api-gateway:3000`) |
| **Ingress** | Map domain `mini-flipkart.local` to web + API paths |

---

## mini-flipkart on EKS — End Architecture

```mermaid
flowchart TB
  classDef user fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#111827;
  classDef net fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#111827;
  classDef app fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
  classDef data fill:#ffedd5,stroke:#f97316,stroke-width:2px,color:#111827;

  U["User Browser"]
  DOM["Domain: mini-flipkart.local"]
  ING["Ingress Controller\n(NGINX Ingress)"]
  WEB["Service: web\n(Nginx + frontend)"]
  GW["Service: api-gateway"]
  MS["auth / user / product / cart / order / payment / inventory / notification / review"]
  MYSQL["StatefulSet: mysql\nPVC disk"]

  U --> DOM --> ING
  ING -->|"/"| WEB
  ING -->|"/api"| GW
  WEB --> GW
  GW --> MS
  MS --> MYSQL

  class U,DOM user
  class ING,WEB,GW net
  class MS app
  class MYSQL data
```

**Traffic story:**

1. User opens `http://mini-flipkart.local`
2. Hostname resolves to Ingress external IP (or `/etc/hosts` mapping for lab)
3. Ingress sends `/` to `web` pods (frontend)
4. Frontend calls `/api/...` → Ingress routes to `api-gateway`
5. Gateway forwards to correct microservice Service
6. Services read/write MySQL StatefulSet

---

# Phase 1 — Create EKS Cluster (AWS Console)

Use AWS Console (clear clicks). Replace names if needed.

### Step 1 — Create VPC network

**AWS Console → VPC → Your VPCs → Create VPC**

| Field | Value |
|---|---|
| Name | `mini-flipkart-eks-vpc` |
| IPv4 CIDR | `10.0.0.0/16` |

**Create 2 public subnets (2 AZs required for EKS):**

| Subnet name | AZ | CIDR |
|---|---|---|
| `mini-flipkart-public-1a` | `us-east-1a` | `10.0.1.0/24` |
| `mini-flipkart-public-1b` | `us-east-1b` | `10.0.2.0/24` |

For each public subnet: **Actions → Edit subnet settings → Enable auto-assign public IPv4**.

**Create Internet Gateway** → attach to `mini-flipkart-eks-vpc`.

**Create route table** `mini-flipkart-public-rt`:

- Route: `0.0.0.0/0` → Internet Gateway
- Associate with both public subnets

**Create security group** `mini-flipkart-eks-sg` in this VPC:

| Type | Port | Source |
|---|---|---|
| HTTP | 80 | `0.0.0.0/0` |
| HTTPS | 443 | `0.0.0.0/0` |

---

### Step 2 — Create IAM roles

**Role A: EKS Cluster Role**

- IAM → Roles → Create role → Service: **EKS - Cluster**
- Name: `mini-flipkart-eks-cluster-role`
- Attach: `AmazonEKSClusterPolicy`

**Role B: EKS Node Group Role**

- IAM → Roles → Create role → Service: **EC2**
- Name: `mini-flipkart-eks-node-role`
- Attach:
  - `AmazonEKSWorkerNodePolicy`
  - `AmazonEC2ContainerRegistryReadOnly`
  - `AmazonEKS_CNI_Policy`

---

### Step 3 — Create EKS cluster

**AWS Console → EKS → Clusters → Create cluster**

| Setting | Value |
|---|---|
| Name | `mini-flipkart-eks` |
| Kubernetes version | Latest stable |
| Cluster role | `mini-flipkart-eks-cluster-role` |
| VPC | `mini-flipkart-eks-vpc` |
| Subnets | both public subnets |
| Cluster security group | `mini-flipkart-eks-sg` |
| Endpoint access | Public |

Wait until cluster status = **Active** (10–20 min).

---

### Step 4 — Create node group

**Cluster → Compute → Add node group**

| Setting | Value |
|---|---|
| Name | `mini-flipkart-nodes` |
| Node IAM role | `mini-flipkart-eks-node-role` |
| Instance type | `t3.medium` |
| Desired size | `2` |
| Min / Max | `1` / `3` |
| Disk | `20 GiB` |
| Subnets | both public subnets |

Wait until node group status = **Active** and nodes show **Ready**.

---

# Phase 2 — Connect to Cluster (kubectl)

Use a machine with AWS CLI + kubectl (CloudShell, EC2 bastion, or laptop).

### Step 1 — Install kubectl (one time)

Download kubectl binary for Linux amd64, make executable, move to `/usr/local/bin/kubectl`, verify with `kubectl version --client`.

### Step 2 — Configure kubeconfig

Run:

```bash
aws eks update-kubeconfig --region us-east-1 --name mini-flipkart-eks
```

This updates `~/.kube/config` with cluster API endpoint and IAM auth.

### Step 3 — Verify connection

```bash
kubectl get nodes
kubectl get ns
```

You should see 2 worker nodes in `Ready` state.

---

# Phase 3 — Build and Push Images to ECR

### Step 1 — Create ECR repositories (Console)

**ECR → Create repository** for each image:

| Repository name |
|---|
| `mini-flipkart-api-gateway` |
| `mini-flipkart-auth-service` |
| `mini-flipkart-user-service` |
| `mini-flipkart-product-service` |
| `mini-flipkart-cart-service` |
| `mini-flipkart-order-service` |
| `mini-flipkart-payment-service` |
| `mini-flipkart-inventory-service` |
| `mini-flipkart-notification-service` |
| `mini-flipkart-review-service` |
| `mini-flipkart-web` |

### Step 2 — Login to ECR

```bash
aws ecr get-login-password --region us-east-1 | \
docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
```

### Step 3 — Build, tag, push (repeat per service)

Example for API Gateway from project root:

```bash
docker build -t mini-flipkart-api-gateway -f services/api-gateway/Dockerfile .
docker tag mini-flipkart-api-gateway:latest <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/mini-flipkart-api-gateway:latest
docker push <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/mini-flipkart-api-gateway:latest
```

Web frontend (uses K8s nginx config):

```bash
docker build -t mini-flipkart-web -f nginx/Dockerfile.k8s .
docker tag mini-flipkart-web:latest <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/mini-flipkart-web:latest
docker push <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/mini-flipkart-web:latest
```

Repeat same pattern for each service Dockerfile under `services/*/Dockerfile`.

### Step 4 — Replace image placeholder in YAML

In all files under `k8s/`, replace:

```text
REPLACE_ECR_REGISTRY
```

with:

```text
<AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
```

---

# Phase 4 — Deploy mini-flipkart to EKS (Clear Order)

Deploy in this exact order so dependencies exist before pods start.

| Order | File / Action | Purpose |
|---|---|---|
| 1 | `k8s/00-namespace.yaml` | Create namespace |
| 2 | `k8s/01-configmap.yaml` | App config |
| 3 | Copy `k8s/02-secrets.example.yaml` → `k8s/02-secrets.yaml` | Secrets |
| 4 | `kubectl create configmap mysql-init --from-file=database/ -n mini-flipkart` | DB schema + seed |
| 5 | `k8s/10-mysql-statefulset.yaml` | MySQL with persistent volume |
| 6 | Wait for MySQL ready | `kubectl get pods -n mini-flipkart -w` |
| 7 | `k8s/21-backend-services.yaml` | 9 microservices |
| 8 | `k8s/20-api-gateway.yaml` | API gateway |
| 9 | `k8s/30-web-frontend.yaml` | Frontend nginx |
| 10 | Install Ingress controller | NGINX Ingress |
| 11 | `k8s/40-ingress.yaml` | Domain routing |

### Commands

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-configmap.yaml
kubectl apply -f k8s/02-secrets.yaml
kubectl create configmap mysql-init --from-file=database/ -n mini-flipkart
kubectl apply -f k8s/10-mysql-statefulset.yaml

kubectl wait --for=condition=ready pod -l app=mysql -n mini-flipkart --timeout=300s

kubectl apply -f k8s/21-backend-services.yaml
kubectl apply -f k8s/20-api-gateway.yaml
kubectl apply -f k8s/30-web-frontend.yaml
```

### Check rollout

```bash
kubectl get all -n mini-flipkart
kubectl get pods -n mini-flipkart -o wide
kubectl logs deploy/api-gateway -n mini-flipkart
```

---

# Phase 5 — Ingress + Domain Access

### Step 1 — Install NGINX Ingress Controller

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/cloud/deploy.yaml
```

Wait until controller pods are running:

```bash
kubectl get pods -n ingress-nginx
```

### Step 2 — Apply project Ingress

```bash
kubectl apply -f k8s/40-ingress.yaml
kubectl get ingress -n mini-flipkart
```

### Step 3 — Get external entry point

```bash
kubectl get svc -n ingress-nginx
```

Find `ingress-nginx-controller` **EXTERNAL-IP** (or hostname on AWS LB).

### Step 4 — Map domain to Ingress IP

For lab testing, map host locally:

```bash
sudo vi /etc/hosts
```

Add line:

```text
<INGRESS_EXTERNAL_IP>  mini-flipkart.local
```

### Step 5 — Test app

```bash
curl http://mini-flipkart.local/
curl http://mini-flipkart.local/api/products
```

Open browser: `http://mini-flipkart.local` and login with demo credentials.

**Production note:** In real projects, use Route 53 hosted zone and point your real domain (example: `shop.devopsmate.com`) to Ingress Load Balancer DNS.

---

## Deployment vs StatefulSet (Quick Compare)

| | Deployment | StatefulSet |
|---|---|---|
| Use case | Stateless apps (API, web) | Databases (MySQL) |
| Pod names | Random suffix | Stable ordinal (`mysql-0`) |
| Storage | Usually no persistent disk | PVC per pod |
| Scale style | Fast replace pods | Ordered startup/shutdown |
| In this project | gateway, auth, web, etc. | `mysql` |

---

## What You Will Achieve

| After this project |
|---|
| You understand why Kubernetes is needed after Docker |
| You can explain API Server → etcd → Scheduler → Controller → kubelet flow |
| You can create EKS cluster and node group from AWS Console |
| You can deploy Namespace, ConfigMap, Secret, StatefulSet, Deployment, Service, Ingress |
| You can route domain traffic to frontend and API using Ingress |
| You deployed full `mini-flipkart` microservices on production-style orchestration |

---

## Cleanup (Avoid Billing)

Delete in this order:

1. `kubectl delete namespace mini-flipkart`
2. `kubectl delete namespace ingress-nginx`
3. EKS Console → Delete node group `mini-flipkart-nodes`
4. EKS Console → Delete cluster `mini-flipkart-eks`
5. Delete VPC resources (subnets, IGW, route table, security group)
6. Delete ECR images/repos if not needed

---

## Project Folders

```text
project-11-ecommerce-eks-e2e/
├── k8s/                    # Kubernetes manifests (apply in order)
├── services/               # Node.js microservices + Dockerfiles
├── nginx/                  # Frontend proxy (Dockerfile.k8s for EKS)
├── frontend/               # mini-flipkart UI
├── database/               # schema.sql + seed.sql
└── shared/                 # common DB/auth helpers
```

---

<p align="center">
  <b>DevOpsMate — Project 11 complete. You moved from EC2 to Docker to Kubernetes.</b>
</p>
