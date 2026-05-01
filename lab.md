```
 ██████╗  █████╗ ██╗      █████╗ ██╗  ██╗    ████████╗███████╗ ██████╗██╗  ██╗
██╔════╝ ██╔══██╗██║     ██╔══██╗╚██╗██╔╝    ╚══██╔══╝██╔════╝██╔════╝██║  ██║
██║  ███╗███████║██║     ███████║ ╚███╔╝        ██║   █████╗  ██║     ███████║
██║   ██║██╔══██║██║     ██╔══██║ ██╔██╗        ██║   ██╔══╝  ██║     ██╔══██║
╚██████╔╝██║  ██║███████╗██║  ██║██╔╝ ██╗       ██║   ███████╗╚██████╗██║  ██║
 ╚═════╝ ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝       ╚═╝   ╚══════╝ ╚═════╝╚═╝  ╚═╝

              ⎈  M I C R O S E R V I C E S   L A B  ⎈
                  containers · kubernetes · dockerhub
```

---

# ⎈ Kubernetes Microservices Lab

> **Mission:** Deploy two microservices (frontend + backend) to a local Kubernetes cluster.
> If the services talk to each other → **glitter rains from the sky** ✨
> If not → **#sad** 😭

---

## 🗺️ Table of Contents

| Phase | Task | Est. Time |
|-------|------|-----------|
| [0. Setup](#-phase-0-setup--prerequisites) | Install tools, clone repo | 10 min |
| [1. Understand the code](#-phase-1-understand-the-codebase) | Read backend + frontend | 15 min |
| [2. Containerize](#-phase-2-containerize-) | Write Dockerfiles | 20 min |
| [3. Publish](#-phase-3-publish-to-dockerhub-) | Build & push to DockerHub | 15 min |
| [4. Manifests](#-phase-4-write-kubernetes-manifests-) | Write Deployments & Services | 20 min |
| [5. Deploy](#-phase-5-deploy-to-your-cluster-) | `kubectl apply` + test | 15 min |
| [6. Celebrate](#-phase-6-did-you-get-glitter-or-sad-) | Glitter or #sad | ∞ |
| [Bonus](#-bonus-challenges) | Scaling, HPA, Ingress | optional |

---

## 🏗️ Architecture

```
                         YOUR LAPTOP
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│    Browser                                                   │
│       │                                                      │
│       │  http://localhost:PORT                               │
│       ▼                                                      │
│  ┌─────────────────────────────────────────────────────┐    │
│  │            Kubernetes Cluster (minikube/orbstack)   │    │
│  │                                                     │    │
│  │   ┌──────────────────┐      ┌───────────────────┐  │    │
│  │   │  frontend-service │      │  backend-service  │  │    │
│  │   │  (NodePort :80)  │      │  (ClusterIP :3000)│  │    │
│  │   └────────┬─────────┘      └────────┬──────────┘  │    │
│  │            │                         │              │    │
│  │            ▼                         ▼              │    │
│  │   ┌────────────────┐      ┌──────────────────────┐ │    │
│  │   │ frontend  Pod  │─────▶│    backend  Pod      │ │    │
│  │   │  nginx:alpine  │      │    node:20-alpine    │ │    │
│  │   │                │ /api/│                      │ │    │
│  │   │  index.html    │─────▶│ GET /api/status      │ │    │
│  │   │  nginx.conf    │      │ GET /api/facts        │ │    │
│  │   └────────────────┘      │ GET /api/vibe         │ │    │
│  │                           │ GET /api/health       │ │    │
│  │                           └──────────────────────┘ │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### How requests flow

```
Browser  ──GET /──▶  frontend nginx  ──serves──▶  index.html
Browser  ──GET /api/status──▶  frontend nginx  ──proxy──▶  backend:3000/api/status
```

The frontend nginx proxies every `/api/*` call to `backend-service:3000`.
This is the Kubernetes DNS magic: services are reachable by **name** inside the cluster.

---

## 🛠️ Phase 0: Setup & Prerequisites

### What you need installed

| Tool | Version | Check |
|------|---------|-------|
| Docker | ≥ 24 | `docker --version` |
| minikube **or** OrbStack | latest | `minikube version` / `orb version` |
| kubectl | ≥ 1.28 | `kubectl version --client` |
| Node.js | ≥ 20 (local testing only) | `node --version` |
| DockerHub account | — | [hub.docker.com](https://hub.docker.com) |

### Start your cluster

**minikube:**
```bash
minikube start --driver=docker
minikube status
```

**OrbStack (already running Linux engine):**
```bash
kubectl config use-context orbstack
kubectl get nodes
```

> [!NOTE]
> You should see one node in `Ready` state before continuing.

---

## 📖 Phase 1: Understand the Codebase

The repo has this structure:

```
devops-ft-mar26/
├── lab.md                 ← you are here
├── backend/
│   ├── index.js           ← Express API (read this!)
│   ├── package.json
│   └── Dockerfile         ← you'll fill this in
├── frontend/
│   ├── index.html         ← the glittery UI
│   ├── nginx.conf         ← proxies /api/ → backend-service:3000
│   └── Dockerfile         ← you'll fill this in
└── k8s/
    ├── backend-deployment.yaml
    ├── backend-service.yaml
    ├── frontend-deployment.yaml
    └── frontend-service.yaml
```

### 1.1 Backend (`backend/index.js`)

The backend is a tiny **Node.js + Express** API with four routes:

| Route | What it returns |
|-------|----------------|
| `GET /api/health` | `{ status: "ok" }` — used by K8s probes |
| `GET /api/status` | Pod name, namespace, node name (from env vars!) |
| `GET /api/facts` | Rotating Kubernetes facts |
| `GET /api/vibe` | The current cluster vibe level 🌟 |

> [!TIP]
> Notice how `index.js` reads `process.env.POD_NAME`, `process.env.POD_NAMESPACE`, and `process.env.NODE_NAME`.
> These get injected by Kubernetes via the **Downward API** — look for them in `backend-deployment.yaml`!

### 1.2 Frontend (`frontend/index.html`)

A self-contained single-page app that:

1. Draws an animated **star field** on a `<canvas>`
2. Polls `/api/status`, `/api/facts`, and `/api/vibe` every 12 seconds
3. **If connected** → glitter/confetti particle rain, rainbow title, pod info dashboard
4. **If not connected** → grayscale filter, sad shaking emoji, debug hints, #sad

### 1.3 nginx config (`frontend/nginx.conf`)

```nginx
location /api/ {
    proxy_pass http://backend-service:3000/api/;
}
```

This single line is why your frontend can talk to the backend without knowing its IP.
`backend-service` resolves to the backend's ClusterIP via **Kubernetes DNS**.

---

## 🐳 Phase 2: Containerize 🐳

Time to write the Dockerfiles! Open each file and fill in the blanks.

### 2.1 Backend Dockerfile

Open `backend/Dockerfile`. Your goals:

- Use `node:20-alpine` as the base (small & fast)
- Set `/app` as the working directory
- Install **only production** dependencies (`npm ci --omit=dev`)
- Expose port **3000**
- Start the server with `node index.js`

### 2.2 Frontend Dockerfile

Open `frontend/Dockerfile`. Your goals:

- Use `nginx:alpine` as the base
- Copy `index.html` to `/usr/share/nginx/html/`
- Copy `nginx.conf` to `/etc/nginx/conf.d/default.conf`
- Expose port **80**

### 2.3 Verify Locally Before Pushing

Test each image locally before publishing:

```bash
# ── Backend ──────────────────────────────────────────────
cd backend
docker build -t galaxtech-backend:local .
docker run --rm -p 3000:3000 galaxtech-backend:local &

# Confirm it works:
curl http://localhost:3000/api/health
curl http://localhost:3000/api/facts

# Stop it:
docker stop $(docker ps -q --filter ancestor=galaxtech-backend:local)
cd ..

# ── Frontend ─────────────────────────────────────────────
cd frontend
docker build -t galaxtech-frontend:local .
docker run --rm -p 8080:80 galaxtech-frontend:local &

# Open http://localhost:8080 — you'll see the UI (sad state, backend not reachable yet)

# Stop it:
docker stop $(docker ps -q --filter ancestor=galaxtech-frontend:local)
cd ..
```

> [!WARNING]
> The frontend will be in **#sad mode** locally — that's expected!
> The nginx config tries to reach `backend-service:3000`, which only exists inside Kubernetes.
> We'll wire them together in Phase 5.

---

## ☁️ Phase 3: Publish to DockerHub 🚀

### 3.1 Log in

```bash
docker login
# Enter your DockerHub username and password/token
```

### 3.2 Build & Tag with your username

Replace `YOUR_USERNAME` everywhere below with your actual DockerHub username.

```bash
# Backend
docker build -t YOUR_USERNAME/galaxtech-backend:v1 ./backend
docker push YOUR_USERNAME/galaxtech-backend:v1

# Frontend
docker build -t YOUR_USERNAME/galaxtech-frontend:v1 ./frontend
docker push YOUR_USERNAME/galaxtech-frontend:v1
```

### 3.3 Confirm on DockerHub

Go to `https://hub.docker.com/u/YOUR_USERNAME` and confirm both repos appear.

```
YOUR_USERNAME/galaxtech-backend    ← ✅ should exist
YOUR_USERNAME/galaxtech-frontend   ← ✅ should exist
```

> [!TIP]
> You can also verify with: `docker pull YOUR_USERNAME/galaxtech-backend:v1`

---

## ⎈ Phase 4: Write Kubernetes Manifests 📝

Before applying anything, you need to put **your DockerHub username** into the manifests.

### 4.1 Update the image fields

Open `k8s/backend-deployment.yaml` and `k8s/frontend-deployment.yaml`.
Find the `image:` line and replace `YOUR_DOCKERHUB_USERNAME`:

```yaml
# in backend-deployment.yaml
image: YOUR_DOCKERHUB_USERNAME/galaxtech-backend:v1   # ← change this

# in frontend-deployment.yaml
image: YOUR_DOCKERHUB_USERNAME/galaxtech-frontend:v1  # ← change this
```

### 4.2 Understand what each manifest does

**`backend-deployment.yaml`** — tells Kubernetes:
- Run 1 replica of the backend container
- Inject pod metadata as env vars (Downward API!)
- Restart if the `/api/health` probe fails

**`backend-service.yaml`** — creates a stable internal address `backend-service:3000`

> [!NOTE]
> The service is named `backend-service`. This **exact name** is what `nginx.conf` points to.
> If you rename it, you must rebuild the frontend image! Names matter in K8s DNS.

**`frontend-deployment.yaml`** — runs 1 replica of the nginx container

**`frontend-service.yaml`** — exposes nginx externally via `NodePort`

### 4.3 Study the manifests (quiz yourself!)

Answer these before moving on:

- [ ] What is the difference between `port` and `targetPort` in a Service?
- [ ] Why is `backend-service` a `ClusterIP` and `frontend-service` a `NodePort`?
- [ ] What does `imagePullPolicy: Always` do, and why is it useful?
- [ ] What Kubernetes feature injects `POD_NAME` into the container at runtime?
- [ ] What happens when the `livenessProbe` fails three times in a row?

---

## 🚀 Phase 5: Deploy to Your Cluster 🌍

### 5.1 Apply all manifests

```bash
kubectl apply -f k8s/
```

You should see:
```
deployment.apps/backend created
service/backend-service created
deployment.apps/frontend created
service/frontend-service created
```

### 5.2 Watch pods come up

```bash
kubectl get pods -w
```

Wait until both pods show `Running`:
```
NAME                        READY   STATUS    RESTARTS
backend-xxxxx-yyyyy         1/1     Running   0
frontend-xxxxx-yyyyy        1/1     Running   0
```

> [!WARNING]
> If a pod is stuck in `ImagePullBackOff`, your image name or DockerHub username is wrong.
> Check with: `kubectl describe pod <pod-name>`

### 5.3 Access the frontend

**minikube:**
```bash
minikube service frontend-service --url
# copy the URL and open in your browser
```

**OrbStack:**
```bash
kubectl port-forward service/frontend-service 8080:80
# open http://localhost:8080
```

---

## 🎉 Phase 6: Did You Get Glitter or Sad? ✨😭

### ✅ Glitter means:

- Your Dockerfiles are correct (images actually run)
- Your images are on DockerHub (cluster pulled them)
- Your `backend-deployment.yaml` has the right image name
- Your `backend-service.yaml` is named exactly `backend-service`
- The nginx proxy in the frontend is routing `/api/` to the backend
- **YOU WIN** 🎊🎊🎊

### 😭 #Sad means... let's debug

```bash
# Step 1: Are pods running?
kubectl get pods

# Step 2: What's in the logs?
kubectl logs -l app=backend  --tail=50
kubectl logs -l app=frontend --tail=50

# Step 3: Can the frontend reach the backend inside the cluster?
kubectl exec -it deploy/frontend -- wget -qO- http://backend-service:3000/api/health

# Step 4: Is the service pointing at the right pods?
kubectl describe service backend-service

# Step 5: Check the nginx proxy config inside the container
kubectl exec -it deploy/frontend -- cat /etc/nginx/conf.d/default.conf
```

#### Common failure modes

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `ImagePullBackOff` | Wrong DockerHub username/tag | Fix image name in deployment YAML |
| `CrashLoopBackOff` | App crashes on start | `kubectl logs <pod>` to see error |
| Sad UI, pods Running | Service name mismatch | `kubectl get svc` — is it `backend-service`? |
| Sad UI, backend pod Running | nginx.conf not updated in image | Rebuild & push frontend image |
| `ErrImageNeverPull` | Image not on registry | Push the image to DockerHub first |

---

## 💡 What You Just Built

```
✅ Two containerized microservices
✅ Published to a public container registry (DockerHub)
✅ Running as Kubernetes Pods with health checks
✅ Connected via Kubernetes DNS (no IPs, just names!)
✅ Frontend served by nginx with reverse proxy
✅ Pod metadata injected at runtime via Downward API
✅ Resource limits set for both services
✅ A very cool glittery dashboard (or a very sad one)
```

---

## 💪 Bonus Challenges

Complete these for extra galactic credits:

### ⭐ Level 1 — Scale the backend

```bash
kubectl scale deployment backend --replicas=3
kubectl get pods -w
```

Refresh the browser a few times. Watch the **Pod Name** in the UI change!
That's Kubernetes load-balancing across replicas.

### ⭐⭐ Level 2 — Kill a pod, watch it self-heal

```bash
kubectl delete pod -l app=backend
kubectl get pods -w  # watch it come back automatically
```

Why does it come back? Because the `Deployment` controller maintains your desired replica count.

### ⭐⭐ Level 3 — Add a ConfigMap for the nginx config

Instead of baking `nginx.conf` into the image, mount it as a **ConfigMap**:

```bash
kubectl create configmap nginx-config --from-file=default.conf=frontend/nginx.conf
```

Update `frontend-deployment.yaml` to mount it as a volume at `/etc/nginx/conf.d/`.
This lets you update the nginx config without rebuilding the Docker image.

### ⭐⭐⭐ Level 4 — Horizontal Pod Autoscaler

```bash
kubectl autoscale deployment backend --cpu-percent=50 --min=1 --max=5
kubectl get hpa -w
```

Install a load generator (`hey` or `k6`) and blast the backend to watch it scale up.

### ⭐⭐⭐⭐ Level 5 — Add an Ingress

Install nginx ingress controller and expose the frontend on a real hostname:

```bash
minikube addons enable ingress
```

Create an `Ingress` resource that routes `galaxtech.local` → `frontend-service:80`.
Add `127.0.0.1  galaxtech.local` to `/etc/hosts` and access it without port numbers.

### ⭐⭐⭐⭐⭐ Level 6 — Multi-namespace deployment

Deploy the backend to a `backend` namespace and the frontend to a `frontend` namespace.
Update nginx.conf to use the full DNS name:
```
proxy_pass http://backend-service.backend.svc.cluster.local:3000/api/;
```

---

## 📚 Quick Reference Cheatsheet

### Docker

```bash
docker build -t USERNAME/IMAGE:TAG .          # build an image
docker push USERNAME/IMAGE:TAG                 # push to DockerHub
docker run --rm -p HOST:CONTAINER IMAGE        # run locally
docker logs CONTAINER_ID                       # view logs
docker exec -it CONTAINER sh                   # shell into container
```

### kubectl

```bash
kubectl apply -f FILE_OR_DIR                   # create/update resources
kubectl get pods                               # list pods
kubectl get svc                                # list services
kubectl get deployments                        # list deployments
kubectl describe pod POD_NAME                  # detailed pod info
kubectl logs POD_NAME                          # pod logs
kubectl logs -l app=backend                    # logs by label
kubectl exec -it POD_NAME -- sh                # shell into pod
kubectl delete pod POD_NAME                    # delete a pod (Deployment recreates it)
kubectl scale deployment NAME --replicas=N     # scale up/down
kubectl port-forward svc/SERVICE PORT:PORT     # forward to localhost
kubectl get events --sort-by=.lastTimestamp    # cluster events (great for debugging)
```

### minikube

```bash
minikube start                                 # start cluster
minikube stop                                  # stop cluster
minikube service SERVICE --url                 # get NodePort URL
minikube dashboard                             # open the web dashboard
minikube ssh                                   # SSH into the node
minikube image load IMAGE                      # load local image (skip DockerHub)
```

---

## 🧠 Key Concepts Recap

| Concept | One-liner |
|---------|-----------|
| **Pod** | Smallest deployable unit — one or more containers sharing network/storage |
| **Deployment** | Manages Pod replicas, rolling updates, and self-healing |
| **Service** | Stable virtual IP + DNS name in front of a set of Pods |
| **ClusterIP** | Internal-only service, reachable within the cluster |
| **NodePort** | Exposes a service on a port on every node |
| **Ingress** | HTTP routing rules — one IP, many services |
| **ConfigMap** | Non-secret configuration injected into Pods |
| **Downward API** | Mechanism to inject Pod/Node metadata as env vars |
| **DNS** | `backend-service` → resolves to ClusterIP automatically |
| **Health Probe** | Kubernetes checks your app is alive (`liveness`) and ready (`readiness`) |

---

```
  ★ ·  .        . ★   .          .      ★     .      .
       .   ★         .   ★              .           ★
   .       .    You did it.      .          .
     ★          .     .   ★   .      .   ★
  .     .  ★   Now go scale something.  .    ★   .
★    .        .       .       ★       .        .    ★
```

*Lab designed for GalaxTech DevOps Bootcamp · Kubernetes Microservices Edition*
