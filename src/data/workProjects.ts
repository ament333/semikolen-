export type WorkCategory =
  | "WEBSITES"
  | "INSTALLATIONS"
  | "AR / VR / XR"
  | "MULTIPLAYER"
  | "GAMES";

export interface WorkProject {
  id: string;
  name: string;
  tag: string;
  desc: string;
  url: string;
  img: string;
  meta: string;
  category: WorkCategory;
  /** Optional path to a .glb — when set, the work card offers a drag-to-orbit 3D view. */
  model?: string;
}

export const WORK_CATEGORIES: WorkCategory[] = [
  "WEBSITES",
  "INSTALLATIONS",
  "AR / VR / XR",
  "MULTIPLAYER",
  "GAMES",
];

export const WORK_PROJECTS: WorkProject[] = [
  {
    id: "kenya-platform",
    name: "KENYA PLATFORM",
    tag: "GOVERNMENT TELEMETRY",
    desc: "A high-performance government telemetry portal orchestrating real-time database feeds, geospatial map integrations, and administrative monitoring dashboards for civic infrastructure tracking.",
    url: "https://github.com",
    img: "/image/8nt7gHCUl1WHFY9fK2OGagktandiiIBnmwskzlFb88uMrefTJJVU1DjEDGN_9UA48LM1lkDr3bwHCzWbmcf-W1BLD42x1E5y97gl74bLJKL_ZnqpYu-uCmol3rw5EyF0cn2bqOHnjGBd7TPmLwxw0G_msuYyRbhhfIvWFltV_KnUGPAZxVogX9Ygg0kL2xXd.jpg",
    meta: "LAT: 1.2921 S / LON: 36.8219 E | DB SYNC: OK | FEED: LIVE",
    category: "WEBSITES",
    model: "/models/monitor.glb",
  },
  {
    id: "suprabhaadam-portal",
    name: "SUPRABHAADAM PORTAL",
    tag: "REAL-TIME PUBLISHING",
    desc: "A massive, real-time news publishing engine capable of serving millions of concurrent requests. Built with high-efficiency edge caching, custom content management nodes, and instant telemetry alerts.",
    url: "https://github.com",
    img: "/image/G5OX51EENn6qUPKPsSqiO4_W3XZ6korFQ9mumE5r2r4dw70E2FqECJ1QXE9N0C-xe1OeYcqshG4YFAPO7y4x6ae1L1yjL2ZfD8U8PsRxcGRvRBGYk0N4jPTc4bY48RM90N0PMfH_N5MbmnpKjiGjFmfUdLocJJFj0TZQadQIrmGzvo_Wd1r4ybxe9qioPBwE.jpg",
    meta: "EDGE NODES: 24/24 | CACHE HIT: 98.4% | SECURE PROTOCOL",
    category: "WEBSITES",
  },
  {
    id: "mars-explorer-hud",
    name: "MARS EXPLORER HUD",
    tag: "ROBOTICS INTERFACE",
    desc: "An interactive, WebGL-based control hud and telemetry dashboard for planetary rovers. Employs real-time vector graphs, dynamic coordinates orientation, and latency-compensated signal feedback systems.",
    url: "https://github.com",
    img: "/image/JxA1z2vqABim2FDQQHQYJbHks579c5at7C0G1OBwT52-OJ0lF1asrmRhlvhgWswYv0TtS3D2y6bzPJZ0NYCy_r7tIe0k00kc-apNEGTmNE61zw9ECWOJ1YmLCprEapaLAKV87D-LsKEbH-xhw7JoaWpn_PPxH-K2ReO4nq6kdsj2RPV1zNpggv353fi7XyxO.jpg",
    meta: "SOL 431 | YAW: 12.4 | PITCH: -2.1 | RTT: 1240s | CAM: ON",
    category: "AR / VR / XR",
    model: "/models/robot.glb",
  },
  {
    id: "neural-network-designer",
    name: "NEURAL NETWORK DESIGNER",
    tag: "AI PIPELINE VISUALIZER",
    desc: "An advanced drag-and-drop neural network builder. Design custom PyTorch layers, specify activation functions, compile architecture, and observe backpropagation training updates in real-time.",
    url: "https://github.com",
    img: "/image/download (1).jpg",
    meta: "EPOCH: 412 | LR: 0.001 | LOSS: 0.0415 | CUDA: ACTIVE",
    category: "WEBSITES",
    model: "/models/mouse.glb",
  },
  {
    id: "cloud-orchestrator",
    name: "CLOUD ORCHESTRATOR",
    tag: "KUBERNETES GRID TELEMETRY",
    desc: "A cluster telemetry dashboard visualization showing active pod groups, CPU/memory thresholds, virtual networking bridges, and automated service replicas across multi-cloud regions.",
    url: "https://github.com",
    img: "/image/download (2).jpg",
    meta: "REGION: US-EAST | ACTIVE PODS: 142 | REPLICA: AUTO",
    category: "WEBSITES",
  },
  {
    id: "quantum-vector-lab",
    name: "QUANTUM VECTOR LAB",
    tag: "HIGH-DIMENSIONAL SPACE",
    desc: "An analytical dashboard projecting word and document embeddings in 3D vector space. Performs instant cosine similarity matching and cluster grouping for LLM contextual models.",
    url: "https://github.com",
    img: "/image/download (3).jpg",
    meta: "DIMENSIONS: 1536 | CLUSTERS: 12 | DISTANCE: COSINE",
    category: "AR / VR / XR",
  },
  {
    id: "heuristic-compiler",
    name: "HEURISTIC COMPILER",
    tag: "OPTIMIZED AST EXPLORER",
    desc: "A developer tool illustrating compiler AST transformations, static syntax parsing optimization nodes, token analysis loops, and assembly instruction mappings for web assembly backends.",
    url: "https://github.com",
    img: "/image/download (4).jpg",
    meta: "PARSE TIME: 14ms | AST DEPTH: 24 | SYSTEM: WASM",
    category: "WEBSITES",
  },
  {
    id: "blockchain-dock",
    name: "BLOCKCHAIN DOCK",
    tag: "STATE MACHINE VIEWER",
    desc: "A real-time validator inspector for distributed consensus networks. Visually maps blocks creation, transaction pools mempools, smart contract gas usage, and peer nodes validation cycles.",
    url: "https://github.com",
    img: "/image/download (5).jpg",
    meta: "GAS PRICE: 32 GWEI | BLOCK: #1892102 | PEERS: 98",
    category: "MULTIPLAYER",
  },
  {
    id: "biometric-analyzer",
    name: "BIOMETRIC ANALYZER",
    tag: "HIGH-THROUGHPUT CLASSIFIER",
    desc: "A machine learning diagnosis utility processing high-throughput physiological sensors streams, noise filtering, feature map extraction, and probabilistic categorization.",
    url: "https://github.com",
    img: "/image/download (6).jpg",
    meta: "SAMPLE RATE: 1000Hz | FILTER: BANDPASS | ACCURACY: 99.1%",
    category: "INSTALLATIONS",
    model: "/models/skeleton.glb",
  },
  {
    id: "cybernetic-firewall",
    name: "CYBERNETIC FIREWALL",
    tag: "ANOMALY DETECTION SYSTEM",
    desc: "A network threat center visualizing active attack vectors, network traffic surges, signature comparisons database matches, and dynamic IP blocklist quarantine pools.",
    url: "https://github.com",
    img: "/image/download (7).jpg",
    meta: "IPS ACTIVE: 4520/s | THREAT LEVEL: MINIMAL | IDS: ACTIVE",
    category: "INSTALLATIONS",
    model: "/models/keyboard.glb",
  },
  {
    id: "robotic-component-sim",
    name: "ROBOTIC COMPONENT SIM",
    tag: "ACTIVE KINEMATICS ENGINE",
    desc: "A physics-based robotics arm manipulator planner. Performs inverse kinematics path calculations, joint torque limits feedback, and collision mesh prediction curves.",
    url: "https://github.com",
    img: "/image/download.jpg",
    meta: "DOF: 6 | END EFFECTOR: GRIPPER | ERROR BOUND: 0.05mm",
    category: "AR / VR / XR",
    model: "/models/robot_arm.glb",
  },
  {
    id: "kids-code-interactive",
    name: "KIDS CODE INTERACTIVE",
    tag: "VISUAL BLOCK PROGRAM ARENA",
    desc: "A custom gamified training sandbox teaching programming logic concepts using visual block cards. Builds computational thinking loops and conditional event states organically.",
    url: "https://github.com",
    img: "/image/download.png",
    meta: "STAGE: 4 | BLOCKS USED: 12 | SYSTEM STATE: RUNNING",
    category: "GAMES",
  },
  {
    id: "aerospace-metadata-grid",
    name: "AEROSPACE METADATA GRID",
    tag: "REAL-TIME ORBIT TRACKING",
    desc: "An orbital trajectory vector planner tracking low-earth orbit satellite grids, signal latency propagation zones, Doppler effect offsets, and line-of-sight communication downlinks.",
    url: "https://github.com",
    img: "/image/images.jpg",
    meta: "SATELLITES: 240 | APOGEE: 550km | LINK STATE: ESTABLISHED",
    category: "AR / VR / XR",
  },
];
