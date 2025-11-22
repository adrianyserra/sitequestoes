/* eslint-disable @next/next/no-img-element, react-hooks/set-state-in-effect */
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
  nivel: "Fácil" | "Médio" | "Difícil" | "";
  pacote?: string | null;
  imagePreviewUrl?: string;
};

const STORAGE_KEY = "questions";
const RESPONDIDAS_KEY = "questions-respondidas";
const ACESSOS_KEY = "acessos-pacotes";

type RespostasState = Record<number, string | undefined>;
type ResultadoState = Record<number, "correta" | "errada" | undefined>;
type AcessosPorEmail = Record<string, string[]>;

export default function ResolverQuestoesPage() {
  const [user, setUser] = useState<User | null>(null);
  const [questoes, setQuestoes] = useState<Questao[]>([]);
  const [carregando, setCarregando] = useState(true);

  // filtros
  const [busca, setBusca] = useState("");
  const [nivelFiltro, setNivelFiltro] = useState<Nivel | "">("");
  const [pacoteFiltro, setPacoteFiltro] = useState<string>(""); // "" = todos
  const [ocultarRespondidas, setOcultarRespondidas] = useState(false);

  // respostas do aluno
  const [respostas, setRespostas] = useState<RespostasState>({});
  const [resultado, setResultado] = useState<ResultadoState>({});
  const [respondidas, setRespondidas] = useState<number[]>([]);

  // acessos configurados no admin
  const [acessos, setAcessos] = useState<AcessosPorEmail>({});

  // carregar usuário, questões, respondidas e acessos
  useEffect(() => {
    const u = getCurrentUser();
    setUser(u);

    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          setQuestoes(JSON.parse(raw) as Questao[]);
        } catch {
          setQuestoes([]);
        }
      }

      const rawResp = window.localStorage.getItem(RESPONDIDAS_KEY);
      if (rawResp) {
        try {
          setRespondidas(JSON.parse(rawResp) as number[]);
        } catch {
          setRespondidas([]);
        }
      }

      const rawAcessos = window.localStorage.getItem(ACESSOS_KEY);
      if (rawAcessos) {
        try {
          setAcessos(JSON.parse(rawAcessos) as AcessosPorEmail);
        } catch {
          setAcessos({});
        }
      }
    }

    setCarregando(false);
  }, []);

  // lista de pacotes disponíveis (para o select)
  const pacotesDisponiveis = useMemo(() => {
    const nomes = Array.from(
      new Set(
        questoes
          .map((q) => q.pacote)
          .filter((p): p is string => !!p && p.trim().length > 0)
      )
    );
    return nomes.sort();
  }, [questoes]);

  // pacotes visíveis para o usuário logado (controle de acesso)
  const pacotesVisiveis = useMemo(() => {
    if (!user) return pacotesDisponiveis;

    // se for admin, vê tudo
    if (user.role === "admin") {
      return pacotesDisponiveis;
    }

    const permitidos = acessos[user.email] ?? [];

    // se não houver regra para esse e-mail, deixamos ver tudo
    if (permitidos.length === 0) {
      return pacotesDisponiveis;
    }

    return pacotesDisponiveis.filter((p) => permitidos.includes(p));
  }, [user, acessos, pacotesDisponiveis]);

  // se o pacote selecionado deixar de ser permitido, limpa o filtro
  useEffect(() => {
    if (pacoteFiltro && !pacotesVisiveis.includes(pacoteFiltro)) {
      setPacoteFiltro("");
    }
  }, [pacotesVisiveis, pacoteFiltro]);

  function salvarRespondidas(ids: number[]) {
    setRespondidas(ids);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(RESPONDIDAS_KEY, JSON.stringify(ids));
    }
  }

  // aplicar filtros (busca + nível + pacote + ocultar respondidas)
  const questoesFiltradas = useMemo(() => {
    const textoBusca = busca
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    return questoes
      .filter((q) => {
        // filtro por pacote (considerando só pacotes visíveis)
        if (pacoteFiltro && (q.pacote || "") !== pacoteFiltro) return false;
        if (
          !pacoteFiltro &&
          pacotesVisiveis.length > 0 &&
          q.pacote &&
          !pacotesVisiveis.includes(q.pacote)
        ) {
          return false;
        }

        // filtro por nível
        if (nivelFiltro && q.nivel !== nivelFiltro) return false;

        // ocultar respondidas
        if (ocultarRespondidas && respondidas.includes(q.id)) return false;

        // sem busca de texto
        if (!textoBusca) return true;

        const texto = (
          q.disciplina +
          q.assunto +
          q.enunciado +
          q.concurso +
          q.banca +
          q.cargo
        )
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");

        return texto.includes(textoBusca);
      })
      .sort((a, b) => a.id - b.id);
  }, [
    questoes,
    busca,
    nivelFiltro,
    pacoteFiltro,
    ocultarRespondidas,
    respondidas,
    pacotesVisiveis,
  ]);

  function handleSelecionarAlternativa(id: number, alternativa: string) {
    setRespostas((prev) => ({ ...prev, [id]: alternativa }));
  }

  function handleConfirmarResposta(q: Questao) {
    const resposta = respostas[q.id];
    if (!resposta) return;

    const correta = resposta.trim() === q.correta.trim();
    setResultado((prev) => ({
      ...prev,
      [q.id]: correta ? "correta" : "errada",
    }));

    if (!respondidas.includes(q.id)) {
      const atualizado = [...respondidas, q.id];
      salvarRespondidas(atualizado);
    }
  }

  function handleLimparRespostas() {
    setRespostas({});
    setResultado({});
  }

  function handleResetarRespondidas() {
    salvarRespondidas([]);
  }

  if (carregando) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-sm text-slate-300">Carregando questões...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-sm">
            Você precisa estar logado para resolver as questões.
          </p>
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
          <h1 className="font-bold text-lg">Resolver Questões</h1>
          <p className="text-[11px] text-slate-400">
            Escolha um pacote de questões para estudar. As questões são carregadas do
            seu banco local.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 text-xs">
          <span className="text-slate-300">
            Logado como: <span className="font-semibold">{user.email}</span>
          </span>
          <div className="flex gap-3">
            <Link
              href="/dashboard"
              className="text-slate-400 hover:text-slate-200"
            >
              Dashboard
            </Link>
            <Link
              href="/cadastro-questoes"
              className="text-slate-400 hover:text-slate-200"
            >
              Cadastrar questões
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-6 space-y-4 text-sm">
        {/* FILTROS */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="grid md:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1 md:col-span-2">
              <label className="block text-[11px] text-slate-300">
                Buscar por texto (disciplina, assunto, enunciado...)
              </label>
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Ex.: equilíbrio químico, ENEM 2022..."
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] text-slate-300">
                Filtrar por pacote
              </label>
              <select
                value={pacoteFiltro}
                onChange={(e) => setPacoteFiltro(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs"
              >
                <option value="">Todos os pacotes permitidos</option>
                {pacotesVisiveis.map((nome) => (
                  <option key={nome} value={nome}>
                    {nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] text-slate-300">
                Filtrar por nível
              </label>
              <select
                value={nivelFiltro}
                onChange={(e) => setNivelFiltro(e.target.value as Nivel | "")}
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-xs"
              >
                <option value="">Todos</option>
                <option value="Fácil">Fácil</option>
                <option value="Médio">Médio</option>
                <option value="Difícil">Difícil</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 mt-2 text-[11px]">
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ocultarRespondidas}
                  onChange={(e) =>
                    setOcultarRespondidas(e.target.checked)
                  }
                  className="h-3 w-3 rounded border-slate-600 bg-slate-950"
                />
                <span className="text-slate-300">
                  Não mostrar questões já respondidas
                </span>
              </label>
              {respondidas.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetarRespondidas}
                  className="text-[10px] px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
                >
                  Esquecer respondidas
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">
                Total no banco:{" "}
                <span className="font-semibold text-slate-100">
                  {questoes.length}
                </span>
              </span>
              <span className="text-slate-400">
                Exibindo:{" "}
                <span className="font-semibold text-slate-100">
                  {questoesFiltradas.length}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLimparRespostas}
                className="text-[10px] px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
              >
                Limpar respostas
              </button>
            </div>
          </div>
        </div>

        {/* LISTA DE QUESTÕES */}
        {questoesFiltradas.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 text-center text-xs text-slate-400">
            Nenhuma questão encontrada com os filtros atuais.
          </div>
        ) : (
          <div className="space-y-4">
            {questoesFiltradas.map((q) => {
              const respostaSelecionada = respostas[q.id];
              const status = resultado[q.id];

              return (
                <article
                  key={q.id}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3"
                >
                  <header className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-2 text-slate-300">
                      <span className="font-semibold">
                        #{q.id} {q.disciplina}
                      </span>
                      {q.assunto && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-100">
                          {q.assunto}
                        </span>
                      )}
                      {q.pacote && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700/60">
                          {q.pacote}
                        </span>
                      )}
                      {q.nivel && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">
                          {q.nivel}
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-400 flex flex-wrap gap-2">
                      {q.banca && <span>Banca: {q.banca}</span>}
                      {q.concurso && <span>• {q.concurso}</span>}
                      {q.ano && <span>• {q.ano}</span>}
                      {q.cargo && <span>• {q.cargo}</span>}
                    </div>
                  </header>

                  <div className="space-y-3">
                    {q.imagePreviewUrl && (
                      <div className="flex justify-center">
                        <img
                          src={q.imagePreviewUrl}
                          alt="Imagem da questão"
                          className="max-h-64 rounded-md border border-slate-800 object-contain"
                        />
                      </div>
                    )}

                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {q.enunciado}
                    </p>

                    <div className="space-y-2 text-sm">
                      {q.alternativas.map((alt, idx) => {
                        const letra = String.fromCharCode(65 + idx);
                        const respostaSelecionadaAlt =
                          respostaSelecionada === alt;
                        const ehCorreta = status && q.correta === alt;

                        let classes =
                          "w-full text-left px-3 py-2 rounded-md border text-xs md:text-sm transition";
                        if (!status) {
                          classes +=
                            " bg-slate-950 border-slate-700 hover:bg-slate-900";
                        } else if (
                          respostaSelecionadaAlt &&
                          status === "correta"
                        ) {
                          classes +=
                            " bg-emerald-900/60 border-emerald-500 text-emerald-100";
                        } else if (
                          respostaSelecionadaAlt &&
                          status === "errada"
                        ) {
                          classes +=
                            " bg-rose-900/60 border-rose-500 text-rose-100";
                        } else if (ehCorreta) {
                          classes +=
                            " bg-emerald-950/40 border-emerald-700 text-emerald-200";
                        } else {
                          classes += " bg-slate-950 border-slate-800";
                        }

                        return (
                          <button
                            key={alt + idx}
                            type="button"
                            onClick={() =>
                              handleSelecionarAlternativa(q.id, alt)
                            }
                            className={classes}
                          >
                            <span className="font-semibold mr-2">
                              {letra})
                            </span>
                            {alt}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-2 border-t border-slate-800">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmarResposta(q)}
                          disabled={!respostaSelecionada}
                          className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold"
                        >
                          Confirmar resposta
                        </button>
                        {status && (
                          <span
                            className={
                              status === "correta"
                                ? "text-emerald-400 font-semibold"
                                : "text-rose-400 font-semibold"
                            }
                          >
                            {status === "correta"
                              ? "Você acertou!"
                              : "Você errou. Veja a alternativa correta em destaque."}
                          </span>
                        )}
                      </div>

                      {respondidas.includes(q.id) && (
                        <span className="text-[10px] text-slate-400">
                          Marcada como respondida para o filtro.
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
