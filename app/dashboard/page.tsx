/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getCurrentUser, User } from "../../lib/auth";

type Nivel = "Fácil" | "Médio" | "Difícil";

type Questao = {
  id: number;
  disciplina: string;
  assunto: string;
  enunciado: string;
  alternativas: string[];
  correta: string;
  concurso: string;
  banca: string;
  cargo: string;
  ano: string;
  nivel: Nivel | "";
  pacote?: string;
};

const STORAGE_KEY = "questions";

// 🎯 Meta de questões por pacote (nome deve bater com "Pacote / Produto")
const META_POR_PACOTE: Record<string, number> = {
  "Química ENEM 500": 500,
  "Português FCC 300": 300,
  "Informática Básica 200": 200,
  // adicione seus pacotes reais aqui
};

// 🏷️ Configurações comerciais de cada pacote
const INFO_COMERCIAL: Record<
  string,
  {
    rotulo: string; // nome bonito para venda
    preco: number; // preço em reais
    tipo: "Econômico" | "Intermediário" | "Premium";
  }
> = {
  "Química ENEM 500": {
    rotulo: "Pacote Ouro ENEM – Química",
    preco: 39.9,
    tipo: "Premium",
  },
  "Português FCC 300": {
    rotulo: "Pacote FCC – Português Essencial",
    preco: 29.9,
    tipo: "Intermediário",
  },
  "Informática Básica 200": {
    rotulo: "Informática Básica para Concursos",
    preco: 19.9,
    tipo: "Econômico",
  },
  // adicione seus pacotes aqui
};

type PacoteResumo = {
  nome: string;
  totalQuestoes: number;
  porDisciplina: Record<string, number>;
  niveis: Record<string, number>; // Fácil, Médio, Difícil
};

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [questoes, setQuestoes] = useState<Questao[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const u = getCurrentUser();
    setUser(u);

    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          setQuestoes(JSON.parse(raw) as Questao[]);
        } catch {
          setQuestoes([]);
        }
      }
    }

    setCarregando(false);
  }, []);

  // agrupa questões por pacote
  const pacotes: PacoteResumo[] = useMemo(() => {
    const mapa = new Map<string, PacoteResumo>();

    for (const q of questoes) {
      const nome = q.pacote?.trim() || "Sem pacote definido";

      if (!mapa.has(nome)) {
        mapa.set(nome, {
          nome,
          totalQuestoes: 0,
          porDisciplina: {},
          niveis: { Fácil: 0, Médio: 0, Difícil: 0 },
        });
      }

      const p = mapa.get(nome)!;
      p.totalQuestoes += 1;

      if (q.disciplina) {
        p.porDisciplina[q.disciplina] =
          (p.porDisciplina[q.disciplina] || 0) + 1;
      }

      if (q.nivel) {
        p.niveis[q.nivel] = (p.niveis[q.nivel] || 0) + 1;
      }
    }

    return Array.from(mapa.values()).sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR")
    );
  }, [questoes]);

  const totalQuestoes = questoes.length;
  const totalPacotes = pacotes.length;
  const totalSemPacote =
    pacotes.find((p) => p.nome === "Sem pacote definido")?.totalQuestoes || 0;

  if (carregando) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-sm text-slate-300">Carregando dashboard...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-sm">Você precisa estar logado para ver o dashboard.</p>
          <Link
            href="/login"
            className="text-emerald-400 text-xs underline hover:text-emerald-300"
          >
            Ir para o login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="font-bold text-lg">Dashboard de Pacotes</h1>
          <p className="text-[11px] text-slate-400">
            Visão geral dos pacotes de questões que você está montando para venda.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-xs">
          <span className="text-slate-300">
            Logado como: <span className="font-semibold">{user.email}</span>
          </span>
          <div className="flex gap-3">
            <Link
              href="/cadastro-questoes"
              className="text-slate-400 hover:text-slate-200"
            >
              Cadastrar questões
            </Link>
            <Link
              href="/questoes"
              className="text-slate-400 hover:text-slate-200"
            >
              Resolver questões
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-6 space-y-6 text-sm">
        {/* cards resumidos */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-1">
            <p className="text-[11px] text-slate-400">Total de questões</p>
            <p className="text-2xl font-bold">{totalQuestoes}</p>
            <p className="text-[11px] text-slate-500">
              Somando todos os pacotes e questões soltas.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-1">
            <p className="text-[11px] text-slate-400">Total de pacotes</p>
            <p className="text-2xl font-bold">{totalPacotes}</p>
            <p className="text-[11px] text-slate-500">
              Cada nome diferente em &quot;Pacote / Produto&quot; conta como um pacote.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-1">
            <p className="text-[11px] text-slate-400">Questões sem pacote</p>
            <p className="text-2xl font-bold">{totalSemPacote}</p>
            <p className="text-[11px] text-slate-500">
              É bom colocar essas em algum pacote de venda.
            </p>
          </div>
        </div>

        {/* tabela de pacotes */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Pacotes cadastrados</h2>
            <p className="text-[11px] text-slate-400">
              Use o mesmo nome de pacote no cadastro de questões para somar aqui.
            </p>
          </div>

          {pacotes.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Nenhuma questão cadastrada ainda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800">
                    <th className="text-left px-3 py-2 font-semibold">
                      Pacote / Produto
                    </th>
                    <th className="text-left px-3 py-2 font-semibold">
                      Progresso
                    </th>
                    <th className="text-left px-3 py-2 font-semibold">
                      Por disciplina
                    </th>
                    <th className="text-left px-3 py-2 font-semibold">
                      Por nível
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pacotes.map((p) => {
                    const meta = META_POR_PACOTE[p.nome];
                    const total = p.totalQuestoes;
                    const porcentagem = meta
                      ? Math.min(Math.round((total / meta) * 100), 100)
                      : null;

                    const pronto = !!meta && total >= meta;

                    const larguraBarra = meta
                      ? Math.min((total / meta) * 100, 100)
                      : 100;

                    let corBarra = "bg-slate-600";
                    if (meta) {
                      if (pronto) {
                        corBarra = "bg-emerald-500";
                      } else if (larguraBarra < 50) {
                        corBarra = "bg-slate-500";
                      } else {
                        corBarra = "bg-amber-500";
                      }
                    }
                    const barraClasse = `h-full ${corBarra}`;

                    return (
                      <tr
                        key={p.nome}
                        className="border-b border-slate-800 hover:bg-slate-950/60"
                      >
                        {/* COLUNA 1 — INFO COMERCIAL */}
                        <td className="px-3 py-2 align-top">
                          <div className="flex flex-col gap-1">
                            {/* Nome comercial ou nome padrão */}
                            <span className="font-semibold text-slate-100">
                              {INFO_COMERCIAL[p.nome]?.rotulo || p.nome}
                            </span>

                            {/* Tipo comercial */}
                            {INFO_COMERCIAL[p.nome]?.tipo && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] border border-slate-700 w-fit">
                                {INFO_COMERCIAL[p.nome].tipo}
                              </span>
                            )}

                            {/* Preço */}
                            {INFO_COMERCIAL[p.nome]?.preco && (
                              <span className="text-emerald-400 font-semibold text-[12px]">
                                R${" "}
                                {INFO_COMERCIAL[p.nome].preco
                                  .toFixed(2)
                                  .replace(".", ",")}
                              </span>
                            )}

                            {/* Badge de pronto */}
                            {pronto && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-900/70 text-emerald-300 text-[10px] border border-emerald-600 w-fit">
                                ✔ PRONTO PARA VENDER
                              </span>
                            )}
                          </div>
                        </td>

                        {/* COLUNA 2 — PROGRESSO */}
                        <td className="px-3 py-2 align-top">
                          <div className="space-y-1">
                            <span className="font-semibold">
                              {total}
                              {meta && (
                                <>
                                  <span className="text-slate-400">
                                    {" "}
                                    / {meta}
                                  </span>
                                  {porcentagem !== null && (
                                    <span className="text-[11px] text-slate-400">
                                      {" "}
                                      ({porcentagem}%)
                                    </span>
                                  )}
                                </>
                              )}
                            </span>

                            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-1">
                              <div
                                className={barraClasse}
                                style={{
                                  width: `${larguraBarra}%`,
                                }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        {/* COLUNA 3 — POR DISCIPLINA */}
                        <td className="px-3 py-2 align-top">
                          {Object.keys(p.porDisciplina).length === 0 ? (
                            <span className="text-slate-500">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(p.porDisciplina).map(
                                ([disc, qtd]) => (
                                  <span
                                    key={disc}
                                    className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-100"
                                  >
                                    {disc}: {qtd}
                                  </span>
                                )
                              )}
                            </div>
                          )}
                        </td>

                        {/* COLUNA 4 — POR NÍVEL */}
                        <td className="px-3 py-2 align-top">
                          <div className="flex flex-wrap gap-1">
                            {["Fácil", "Médio", "Difícil"].map((n) => {
                              const qtd = p.niveis[n] || 0;
                              if (!qtd) return null;
                              return (
                                <span
                                  key={n}
                                  className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-100"
                                >
                                  {n}: {qtd}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
