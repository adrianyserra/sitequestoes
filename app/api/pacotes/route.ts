import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// metas por pacote (ajusta os nomes e valores como quiser)
const METAS: Record<string, number> = {
   "Química - Básico ao Avançado - 500 Questões": 500,
  "Português - Básico ao Avançado - 500 Questões": 500,
  "Anatomia Veterinaria - Básico ao Avançado - 500 Questões": 500,
  "Informática - Básico ao Avançado - 500 Questões": 500,
};

export async function GET() {
  try {
    const grupos = await prisma.question.groupBy({
      by: ["pacote"],
      _count: { pacote: true },
    });

    const pacotes = grupos
      .filter((g) => g.pacote !== null && g.pacote.trim() !== "")
      .map((g) => {
        const nome = g.pacote as string;
        const total = g._count.pacote;
        const meta = METAS[nome] ?? null;
        const progressoPercent =
          meta != null
            ? Math.min(100, Math.round((total / meta) * 100))
            : null;

        return { nome, total, meta, progressoPercent };
      });

    return NextResponse.json(pacotes);
  } catch (error) {
    console.error("Erro ao buscar pacotes:", error);
    return NextResponse.json(
      { error: "Erro ao buscar pacotes" },
      { status: 500 },
    );
  }
}
