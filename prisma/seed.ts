import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Mirrors the site's current hardcoded content exactly, so flipping the
// sections over to read from the database (see ShowcaseGallery, CoursesSection,
// AboutHorizontalSection, ConvergenceSection, ContactSection, InteractiveFooter)
// produces no visible change until an admin actually edits something.

const showcaseImages = [
  { id: "sample-01", title: "SEMIKOLEN.io", description: "", imageUrl: "https://picsum.photos/seed/s1/1200/750", linkUrl: null, displayOrder: 0 },
  { id: "sample-02", title: "SEMIKOLEN.ai", description: "", imageUrl: "https://picsum.photos/seed/s2/1200/750", linkUrl: null, displayOrder: 1 },
  { id: "sample-03", title: "SEMIKOLEN.org", description: "", imageUrl: "https://picsum.photos/seed/s3/1200/750", linkUrl: null, displayOrder: 2 },
  { id: "sample-04", title: "SEMIKOLEN App", description: "", imageUrl: "https://picsum.photos/seed/s4/1200/750", linkUrl: null, displayOrder: 3 },
  { id: "sample-05", title: "Engineering Platform", description: "", imageUrl: "https://picsum.photos/seed/s5/1200/750", linkUrl: null, displayOrder: 4 },
  { id: "sample-06", title: "Machine Learning API", description: "", imageUrl: "https://picsum.photos/seed/s6/1200/750", linkUrl: null, displayOrder: 5 },
  { id: "sample-07", title: "Data Pipeline", description: "", imageUrl: "https://picsum.photos/seed/s7/1200/750", linkUrl: null, displayOrder: 6 },
  { id: "sample-08", title: "Global Infrastructure", description: "", imageUrl: "https://picsum.photos/seed/s8/1200/750", linkUrl: null, displayOrder: 7 },
  { id: "sample-09", title: "Security Operations", description: "", imageUrl: "https://picsum.photos/seed/s9/1200/750", linkUrl: null, displayOrder: 8 },
  { id: "sample-10", title: "Cloud Services", description: "", imageUrl: "https://picsum.photos/seed/s10/1200/750", linkUrl: null, displayOrder: 9 },
  { id: "sample-11", title: "Design System", description: "", imageUrl: "https://picsum.photos/seed/s11/1200/750", linkUrl: null, displayOrder: 10 },
];

// Canonical name list from courses.ts (what's actually rendered today),
// enriched with tag/description/skills/careers from the richer COURSES_DATA
// object in page.tsx where a name plausibly matches, left blank otherwise.
const courses = [
  { name: "SOFTWARE AUTOMATION", tag: "SYSTEM PIPELINES", description: "Construct robust automated scripts, robotic process automation loops, and continuous testing pipelines to scale system efficiency.", skills: ["Selenium & Playwright", "Bash Scripting", "Docker Containers", "RPA Pipelines"], careers: ["Automation Engineer", "QA Tech Lead", "DevOps Engineer"] },
  { name: "MEAN STACK", tag: "FULL-STACK DEVELOPMENT", description: "Construct highly scalable javascript applications using Mongo, Express, Angular, and Node.js for modern cloud infrastructures.", skills: ["MongoDB Architectures", "Express API Servers", "Angular Component Grids", "Node.js Event Loops"], careers: ["Full-Stack Developer", "Backend Engineer", "Angular Architect"] },
  { name: "MERN STACK", tag: "FULL-STACK DEVELOPMENT", description: "", skills: [], careers: [] },
  { name: "DIGITAL MARKETING", tag: "TELEMETRY & DEMAND", description: "Leverage advanced analytics, search engines, ad campaign architectures, and user behaviour telemetry to scale digital presence.", skills: ["SEO Architecture", "Telemetry Analytics", "Ad Bidding Systems", "Conversion funnels"], careers: ["Growth Hacker", "SEO Architect", "Marketing Analytics Director"] },
  { name: "KIDS CODING", tag: "FOUNDATIONS & LOGIC", description: "Introduce computational thinking, algorithm basics, and creative game building in a fun, gamified modular interactive interface.", skills: ["Visual Blocks Programming", "Logic Gates Basics", "Game Design Mechanics", "Interactive Storytelling"], careers: ["Junior Creator", "Future Tech Explorer", "Logic Champion"] },
  { name: "REACT NATIVE", tag: "HYBRID ECOSYSTEMS", description: "Build native Android and iOS mobile platforms sharing a single codebase, exploiting native hardware acceleration and module grids.", skills: ["Native Bridges", "Animated UI Layouts", "State Management (Redux)", "App Store Deployments"], careers: ["Mobile App Developer", "iOS/Android Engineer", "React Architect"] },
  { name: "UI/UX DESIGN", tag: "DESIGN HOLOGRAMS", description: "Formulate breathtaking, intuitive visual design languages, wireframe grids, harmonized palettes, micro-animations, and interface physics.", skills: ["Grid Systems & Typography", "Micro-Interactions Design", "Design Tokens System", "Futuristic UI Mockups"], careers: ["Product Designer", "UI/UX Developer", "Design System Architect"] },
  { name: "DEVOPS", tag: "INFRASTRUCTURE ENGINEERING", description: "Orchestrate high-availability cloud infrastructure using Kubernetes container grids, cloud providers, and configuration networks.", skills: ["Kubernetes Clusters", "Infrastructure as Code (Terraform)", "Dockerization", "Cloud Telemetry (Grafana)"], careers: ["DevOps Infrastructure Lead", "Site Reliability Engineer", "Systems Architect"] },
  { name: "ARTIFICIAL INTELLIGENCE", tag: "NEURAL INTELLIGENCE", description: "Master artificial neural networks, deep learning models, natural language processing, computer vision, and cognitive computing concepts.", skills: ["Neural Networks", "Deep Learning (PyTorch)", "Natural Language Processing", "Computer Vision", "Cognitive Core Systems"], careers: ["AI Engineer", "Machine Learning Specialist", "Research Scientist"] },
  { name: "SOFTWARE TESTING", tag: "DIAGNOSTIC TELEMETRY", description: "Diagnose application integrity using automated test suites, regression telemetry, load limits simulation, and code coverage assertions.", skills: ["Unit & Integration Suites", "Load & Stress Diagnostics", "CI/CD Coverage telemetry", "Error boundary verification"], careers: ["Software Development Engineer in Test (SDET)", "QA Architect"] },
  { name: "PROMPT ENGINEERING", tag: "LLM ORCHESTRATION", description: "Optimize Large Language Models via structured contextual formatting, chain-of-thought orchestration, and semantic vector database embeddings.", skills: ["Few-Shot Formatting", "Chain-of-Thought", "Retrieval-Augmented Generation (RAG)", "Vector Databases"], careers: ["Prompt Engineer", "AI Interaction Designer", "LLM Solution Architect"] },
  { name: "WEB DESIGNING", tag: "AESTHETICS & INTERFACE", description: "Craft bespoke client-side visual layouts featuring custom typography grids, elegant animations, smooth transitions, and responsive structures.", skills: ["HTML5 semantic grids", "CSS custom properties", "GSAP ScrollTrigger layouts", "Aesthetic styling systems"], careers: ["Frontend Web Developer", "Creative Interaction Engineer"] },
];

const aboutPanels = [
  {
    metaLabel: "01 // SOFTWARE POWERHOUSE",
    heading: "SEMIKOLEN.IO",
    description: "Is our dedicated software engineering company, where we harness the power of code to create cutting-edge solutions. From bespoke applications to scalable software systems, SemiKolen.io is where the future is coded.",
    imageUrl: "/images/software_engineering.jpg",
    displayOrder: 0,
  },
  {
    metaLabel: "02 // NEURAL INTELLIGENCE",
    heading: "SEMIKOLEN.AI",
    description: "Leveraging the potential of Artificial Intelligence, SemiKolen.ai pioneers advancements in machine learning, natural language processing, and data analytics. Our AI-driven solutions are designed to transform industries and redefine possibilities.",
    imageUrl: "/images/artificial_intelligence.jpg",
    displayOrder: 1,
  },
  {
    metaLabel: "03 // DIGITAL EDUCATION",
    heading: "SEMIKOLEN.ORG",
    description: "Empowering the next generation of tech enthusiasts, SemiKolen.org serves as our training institute. Here, we nurture talent, providing hands-on learning experiences and industry-relevant education. We believe in shaping future leaders in the tech landscape.",
    imageUrl: "/images/tech_institute.jpg",
    displayOrder: 2,
  },
];

const convergenceCards = [
  { num: "01 // SYSTEMS", title: "Expertise", description: "Decades of combined experience in software engineering, AI algorithms, and digital education models.", displayOrder: 0 },
  { num: "02 // FUTURES", title: "Innovation", description: "We stay ahead of the curve by aggressively adopting, training, and building inside emerging Web3 and ML technologies.", displayOrder: 1 },
  { num: "03 // CONTEXT", title: "Community", description: "A deep commitment to open-source collaboration, student growth, and continuous lifelong technical learning.", displayOrder: 2 },
];

const contactInfo = {
  id: 1,
  tag: "LET'S CRAFT TOGETHER",
  heading: "READY TO EMBARK\nON A JOURNEY\nWITH US?",
  email: "mail@semikolen.com",
  phone: "+91 82815 08005",
  headOfficeLabel: "Head Office",
  headOfficeText: "Semikolen — UAE",
  branchOfficeLabel: "Branch Office",
  branchOfficeText: "Puthuppady, Calicut, Kerala, India - 673586",
};

const footerSettings = { id: 1, tagline: "let's collaborate" };

async function main() {
  for (const image of showcaseImages) {
    await prisma.showcaseImage.upsert({
      where: { id: image.id },
      update: image,
      create: image,
    });
  }

  for (const course of courses) {
    const existing = await prisma.course.findFirst({ where: { name: course.name } });
    if (existing) {
      await prisma.course.update({ where: { id: existing.id }, data: course });
    } else {
      await prisma.course.create({
        data: { ...course, displayOrder: courses.indexOf(course) },
      });
    }
  }

  for (const panel of aboutPanels) {
    const existing = await prisma.aboutPanel.findFirst({ where: { displayOrder: panel.displayOrder } });
    if (existing) {
      await prisma.aboutPanel.update({ where: { id: existing.id }, data: panel });
    } else {
      await prisma.aboutPanel.create({ data: panel });
    }
  }

  for (const card of convergenceCards) {
    const existing = await prisma.convergenceCard.findFirst({ where: { displayOrder: card.displayOrder } });
    if (existing) {
      await prisma.convergenceCard.update({ where: { id: existing.id }, data: card });
    } else {
      await prisma.convergenceCard.create({ data: card });
    }
  }

  await prisma.contactInfo.upsert({
    where: { id: 1 },
    update: contactInfo,
    create: contactInfo,
  });

  await prisma.footerSettings.upsert({
    where: { id: 1 },
    update: footerSettings,
    create: footerSettings,
  });

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
