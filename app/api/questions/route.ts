import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Nivel = "Fácil" | "Médio" | "Difícil";

export type QuestionPayload = {
  disciplina: string;
  assunto: string;
  enunciado: string;
  alternativas: string[];
  correta: string;
  concurso: string;
  banca: string;
  cargo: string;
  ano: string;
  nivel: Nivel | string;
  pacote?: string | null;
};

export async function GET() {
  try {
    const questions = await prisma.question.findMany({
      orderBy: { id: "asc" },
    });

    return NextResponse.json(questions);
  } catch (error) {
    console.error("Erro ao buscar questões:", error);
    return NextResponse.json(
      { error: "Erro ao buscar questões" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as QuestionPayload | QuestionPayload[];

    // Importação em lote (JSON = array)
    if (Array.isArray(body)) {
      if (body.length === 0) {
        return NextResponse.json(
          { success: false, salvas: 0, erros: 0 },
          { status: 400 },
        );
      }

      const data = body.map((q) => ({
        ...q,
        correta: q.correta.trim().toUpperCase(),
        pacote: q.pacote ?? null,
      }));

     const created = await prisma.question.createMany({
  data,
});


      const salvas = created.count;
      const erros = body.length - salvas;

      return NextResponse.json(
        { success: true, salvas, erros },
        { status: 201 },
      );
    }

    // Cadastro manual (JSON = objeto único)
    const payload = {
      ...body,
      correta: body.correta.trim().toUpperCase(),
      pacote: body.pacote ?? null,
    };

    const created = await prisma.question.create({
      data: payload,
    });

    return NextResponse.json(
      { success: true, id: created.id },
      { status: 201 },
    );
  } catch (error) {
    console.error("Erro ao salvar questões:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao salvar questões" },
      { status: 500 },
    );
  }
}
