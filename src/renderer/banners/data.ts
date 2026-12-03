export const banners = [
  {
    id: "community",
    title: "BUILD YOUR OWN.",
    subtitle: "DRIVE YOUR WAY.",
    eyebrow: "COMMUNITY ENGINEERED",
    editorial: "Construa. Configure. Dirija. Compartilhe.",
    image: "garage",
  },
  {
    id: "hardware",
    title: "YOUR HARDWARE.",
    subtitle: "YOUR RULES.",
    eyebrow: "INDEPENDENT BY DESIGN",
    editorial: "Cada componente, uma escolha. Cada projeto, sua assinatura.",
    image: "garage",
  },
  {
    id: "makers",
    title: "BUILT BY MAKERS.",
    subtitle: "DRIVEN BY PASSION.",
    eyebrow: "THE MAKER SPIRIT",
    editorial: "Conhecimento aberto. Ideias que saem do papel.",
    image: "garage",
  },
  {
    id: "garage",
    title: "FROM GARAGE",
    subtitle: "TO GRID.",
    eyebrow: "START SOMETHING REAL",
    editorial: "Da primeira peça ao próximo grid. O caminho é seu.",
    image: "garage",
  },
] satisfies {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  editorial: string;
  image?: string;
}[];
