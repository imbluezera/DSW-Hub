import { z } from "zod";
export const idSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const httpsUrl = z
  .string()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        !!url.hostname &&
        !url.username &&
        !url.password &&
        !url.hash &&
        ![...value].some((char) => char.charCodeAt(0) <= 32 || ['"', "'", "<", ">", "\\"].includes(char))
      );
    } catch {
      return false;
    }
  }, "Use HTTPS sem credenciais, espaços, controles ou fragmento.")
  .transform((value) => new URL(value).href);
const label = z.string().min(1).max(240);
const prose = z.string().max(12000);
export const flashMethods = ["avrdude", "dfu-util", "esptool", "openocd"] as const;
export const sectionIds = [
  "overview",
  "schematics",
  "assembly",
  "printing",
  "configuration",
  "calibration",
  "diagnostics",
] as const;
const regionSchema = z
  .object({
    id: idSchema,
    start: z.number().int().nonnegative().max(0xffffffff),
    size: z.number().int().positive().max(0x100000000),
  })
  .strict()
  .refine((region) => region.start + region.size <= 0x100000000, "Região de memória inválida.");
export const projectManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: idSchema,
    name: label,
    description: prose,
    category: z.enum(["wheels", "pedals", "shifters", "button-boxes", "dashboards", "accessories"]),
    author: label.nullable(),
    contributors: z.array(label).max(100),
    license: label.nullable(),
    repository: httpsUrl.nullable(),
    images: z.array(z.object({ asset: z.enum(["wheel", "pedals", "box"]), caption: label }).strict()).max(8),
    difficulty: z.enum(["beginner", "intermediate", "advanced", "unconfirmed"]),
    hardware: z
      .array(
        z
          .object({
            id: idSchema,
            name: label,
            microcontroller: label,
            validated: z.boolean(),
            regions: z.array(regionSchema).max(16),
          })
          .strict(),
      )
      .max(32),
    components: z
      .array(
        z
          .object({
            name: label,
            quantity: z.number().int().positive().max(10000),
            notes: prose,
            url: httpsUrl.optional(),
          })
          .strict(),
      )
      .max(200),
    pinout: z.array(z.object({ pin: label, signal: label, notes: prose }).strict()).max(256),
    documentation: z
      .array(
        z
          .object({ section: z.enum(sectionIds), title: label, text: prose, url: httpsUrl.optional() })
          .strict(),
      )
      .max(30),
    options: z
      .array(
        z
          .object({
            id: idSchema,
            label,
            choices: z
              .array(z.object({ id: idSchema, label }).strict())
              .min(1)
              .max(64),
          })
          .strict(),
      )
      .max(24),
    methods: z
      .array(
        z
          .object({ id: z.enum(flashMethods), connection: prose, recovery: prose, afterInstall: prose })
          .strict(),
      )
      .max(4),
    firmware: z
      .array(
        z
          .object({
            id: idSchema,
            version: label,
            notes: prose,
            variants: z
              .array(
                z
                  .object({
                    id: idSchema,
                    name: label,
                    options: z.record(idSchema, idSchema),
                    boardIds: z.array(idSchema).min(1).max(32),
                    methods: z.array(z.enum(flashMethods)).min(1).max(4),
                    artifact: z
                      .object({
                        format: z.enum(["bin", "hex", "elf", "uf2"]),
                        size: z
                          .number()
                          .int()
                          .positive()
                          .max(64 * 1024 * 1024),
                        sha256: z.string().regex(/^[a-f0-9]{64}$/),
                        url: httpsUrl.optional(),
                        region: idSchema.optional(),
                        address: z.number().int().nonnegative().max(0xffffffff).optional(),
                        memorySize: z.number().int().positive().max(0x100000000).optional(),
                      })
                      .strict(),
                  })
                  .strict(),
              )
              .min(1)
              .max(128),
          })
          .strict(),
      )
      .max(100),
    configurator: idSchema.nullable(),
    maturity: z.enum(["planned", "experimental", "validated"]),
    validationNotes: prose,
  })
  .strict()
  .superRefine((project, ctx) => {
    const unique = (values: string[], field: string) => {
      if (new Set(values).size !== values.length)
        ctx.addIssue({ code: "custom", message: `IDs duplicados em ${field}.` });
    };
    unique(
      project.options.map((item) => item.id),
      "options",
    );
    unique(
      project.hardware.map((item) => item.id),
      "hardware",
    );
    unique(
      project.methods.map((item) => item.id),
      "methods",
    );
    unique(
      project.firmware.map((item) => item.id),
      "firmware",
    );
    for (const option of project.options)
      unique(
        option.choices.map((choice) => choice.id),
        option.id,
      );
    for (const board of project.hardware)
      unique(
        board.regions.map((region) => region.id),
        board.id,
      );
    if (project.maturity !== "planned" && (!project.repository || !project.license || !project.author))
      ctx.addIssue({
        code: "custom",
        message: "Projetos fora de planejamento exigem origem, autor e licença confirmados.",
      });
    for (const release of project.firmware) {
      unique(
        release.variants.map((variant) => variant.id),
        "variants",
      );
      unique(
        release.variants.map((variant) => JSON.stringify(Object.entries(variant.options).sort())),
        "combinações",
      );
      for (const variant of release.variants) {
        if (
          Object.keys(variant.options).length !== project.options.length ||
          project.options.some(
            (option) => !option.choices.some((choice) => choice.id === variant.options[option.id]),
          )
        )
          ctx.addIssue({ code: "custom", message: "Variante contém opções desconhecidas ou incompletas." });
        if (
          variant.methods.some((method) => !project.methods.some((item) => item.id === method)) ||
          variant.boardIds.some((id) => !project.hardware.some((board) => board.id === id))
        )
          ctx.addIssue({ code: "custom", message: "Placa ou método não definido no projeto." });
        for (const board of project.hardware.filter((item) => variant.boardIds.includes(item.id))) {
          if (variant.artifact.region) {
            const region = board.regions.find((item) => item.id === variant.artifact.region);
            const start = variant.artifact.address;
            if (
              !region ||
              start === undefined ||
              start < region.start ||
              variant.artifact.memorySize === undefined ||
              start + variant.artifact.memorySize > region.start + region.size
            )
              ctx.addIssue({ code: "custom", message: "Artefato excede a região de memória declarada." });
          } else if (variant.artifact.address !== undefined || variant.artifact.memorySize !== undefined)
            ctx.addIssue({ code: "custom", message: "Endereço exige região declarada." });
        }
      }
    }
  });
export type ProjectManifest = z.infer<typeof projectManifestSchema>;
export type FirmwareVariant = ProjectManifest["firmware"][number]["variants"][number];
export function parseProjectRegistry(values: unknown): ProjectManifest[] {
  const projects = z.array(projectManifestSchema).max(500).parse(values);
  if (new Set(projects.map((project) => project.id)).size !== projects.length)
    throw new Error("IDs de projeto duplicados.");
  return projects;
}
export function resolveVariant(
  project: ProjectManifest,
  releaseId: string,
  options: Record<string, string>,
): FirmwareVariant | null {
  if (
    Object.keys(options).length !== project.options.length ||
    project.options.some((option) => !option.choices.some((choice) => choice.id === options[option.id]))
  )
    return null;
  return (
    project.firmware
      .find((release) => release.id === releaseId)
      ?.variants.find((variant) =>
        project.options.every((option) => variant.options[option.id] === options[option.id]),
      ) ?? null
  );
}
export const categoryLabels: Record<ProjectManifest["category"], string> = {
  wheels: "Volantes",
  pedals: "Pedais",
  shifters: "Câmbios",
  "button-boxes": "Button Boxes",
  dashboards: "Dashboards",
  accessories: "Outros acessórios",
};
export interface ProjectRegistrySource {
  list(): Promise<unknown>;
}
