import { ehEntrypointDireto } from "../../../prisma/entrypoint.util";

describe("ehEntrypointDireto", () => {
  const argvOriginal = process.argv[1];

  afterEach(() => {
    process.argv[1] = argvOriginal;
  });

  it("reconhece quando o proprio script e o entrypoint (dist, bundle)", () => {
    process.argv[1] = "/app/dist/prisma/seed-catalogo.js";

    expect(ehEntrypointDireto("seed-catalogo")).toBe(true);
  });

  it("reconhece quando o proprio script e o entrypoint (ts, tsx em dev)", () => {
    process.argv[1] = "/app/prisma/seed-catalogo.ts";

    expect(ehEntrypointDireto("seed-catalogo")).toBe(true);
  });

  it("nao reconhece quando o script executado e outro (bug do esbuild --bundle)", () => {
    // Reproduz o cenario real: dist/prisma/seed.js importa seed-catalogo.ts, e o
    // esbuild flatten faz esse codigo compartilhar o escopo do entry point real.
    process.argv[1] = "/app/dist/prisma/seed.js";

    expect(ehEntrypointDireto("seed-catalogo")).toBe(false);
  });

  it("retorna falso quando process.argv[1] nao esta definido", () => {
    process.argv[1] = undefined as unknown as string;

    expect(ehEntrypointDireto("seed-catalogo")).toBe(false);
  });
});
