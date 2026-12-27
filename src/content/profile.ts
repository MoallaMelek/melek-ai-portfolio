// Personal facts, taken from Melek's CV and GitHub profile (December 2026).
// Phone number, street address and date of birth are deliberately not published here.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://melek-moalla.vercel.app").replace(/\/$/, "");

export const profile = {
  name: "Melek Moalla",
  school: "ESPRIT, École Supérieure Privée d'Ingénierie et de Technologies",
  email: "moalla.melek09@gmail.com",
  github: "https://github.com/MoallaMelek",
  linkedin: "https://www.linkedin.com/in/melek-moalla-14a5a4357",
  cv: "/Melek-Moalla-CV.pdf",
  business: "https://melek-business.vercel.app",
  description:
    "Melek Moalla, AI engineering student at ESPRIT in Tunis. A music teacher made of ten AI models, a neural network for an Arduino, agents that cheat, and a page you control with your hand.",
};

export const jobs = [
  {
    where: "MS Solutions Group",
    role: "Software and AI intern",
    when: "Summer 2026",
    what: "Real-time payment monitoring with FastAPI, WebSockets and Redis, fraud alerts, and a chatbot over the dashboard data, for a platform with 300+ customers in 30+ countries.",
  },
  { where: "Telnet", role: "Software intern", when: "2024 to 2025", what: "Built and deployed a live metrics dashboard with Docker from the supervisor's specification." },
  { where: "Shamash IT", role: "Web development intern", when: "2023 to 2024", what: "User-facing web interfaces." },
];

export const certificates = [
  { by: "NVIDIA", name: "Fundamentals of Deep Learning", url: "https://learn.nvidia.com/certificates?id=nQezqvF2S3GIgeoy1hNHKw" },
  { by: "NVIDIA", name: "Generative AI with Diffusion Models", url: "https://learn.nvidia.com/certificates?id=IkT2VY9-TWGR3EvSAaeFNA" },
  { by: "AWS", name: "Agentic AI Solutions and Tool Integrations", url: "https://coursera.org/verify/DQZ61608JYWW" },
  { by: "AWS", name: "Analyze Requirements and Design GenAI Solutions", url: "https://coursera.org/verify/KN4I9UGNT0WZ" },
  { by: "Vanderbilt University", name: "AI Agents and Agentic AI with Python", url: "https://coursera.org/verify/3SRF1BKFHQ9M" },
];
