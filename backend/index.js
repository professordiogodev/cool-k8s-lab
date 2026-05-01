const express = require('express');
const cors    = require('cors');
const app     = express();

app.use(cors());
app.use(express.json());

const facts = [
  "Kubernetes was originally designed at Google as 'Project Seven' — a nod to the Borg drone Seven of Nine from Star Trek.",
  "The word 'Kubernetes' (κυβερνήτης) is Greek for 'helmsman' or 'pilot'. Same root as 'cybernetics'.",
  "A Pod is the smallest deployable unit in Kubernetes — it can hold one or more containers that share networking and storage.",
  "etcd is the brain of Kubernetes: all cluster state, configs, and secrets live there as key-value pairs.",
  "Kubernetes Services are stable virtual IPs — even when Pods die and restart, the Service address never changes.",
  "kubectl is officially pronounced 'kube-control', but 'kube-cuddle' and 'kube-C-T-L' are also wildly popular.",
  "ConfigMaps and Secrets let you inject config into Pods at runtime without rebuilding your Docker image.",
  "The Horizontal Pod Autoscaler (HPA) can automatically scale replicas based on CPU, memory, or custom metrics.",
  "Namespaces create virtual clusters inside a single physical cluster — great for separating dev, staging, and prod.",
  "Docker builds the box. Kubernetes decides where the box goes, how many boxes you need, and what happens when a box breaks.",
];

let factIdx = 0;

const vibes = [
  { level: 100, message: 'MAXIMUM KUBERNETES ENERGY',          emoji: '🚀' },
  { level: 97,  message: 'PODS RUNNING IN PERFECT HARMONY',   emoji: '✨' },
  { level: 94,  message: 'YOUR CLUSTER IS ABSOLUTELY VIBING', emoji: '🌟' },
  { level: 91,  message: 'MICROSERVICES COMMUNICATING FLAWLESSLY', emoji: '⎈' },
  { level: 88,  message: 'CONTAINERS ARE EXTREMELY HAPPY',    emoji: '🐳' },
];

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/status', (req, res) => {
  res.json({
    status:    'CONNECTED',
    message:   'Backend is alive and orbiting inside your Kubernetes cluster!',
    pod:       process.env.POD_NAME      || 'local-dev',
    namespace: process.env.POD_NAMESPACE || 'default',
    node:      process.env.NODE_NAME     || 'local-machine',
    version:   '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/facts', (req, res) => {
  const idx  = factIdx % facts.length;
  const fact = facts[idx];
  factIdx++;
  res.json({ fact, index: idx + 1, total: facts.length });
});

app.get('/api/vibe', (req, res) => {
  res.json(vibes[Math.floor(Math.random() * vibes.length)]);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 GalaxTech Backend API running on port ${PORT}`);
  console.log(`📦 Pod:       ${process.env.POD_NAME      || 'local'}`);
  console.log(`🌐 Namespace: ${process.env.POD_NAMESPACE || 'local'}`);
  console.log(`💻 Node:      ${process.env.NODE_NAME     || 'local'}`);
});
