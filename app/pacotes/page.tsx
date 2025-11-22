"use client";

import { useEffect, useState } from "react";

type PacoteInfo = {
  nome: string;
  total: number;
  meta: number | null;
  progressoPercent: number | null;
};

export default function PacotesPage() {
  const [pacotes, setPacotes] = useState<PacoteInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setErro(null);

        const r = await fetch("/api/pacotes");
        if (!r.ok) {
          throw new Error("Falha ao carregar pacotes");
        }

        const data: PacoteInfo[] = await r.json();
        setPacotes(data);
      } catch (e) {
        console.error(e);
        setErro("Erro ao carregar pacotes. Tente novamente.");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">Dashboard de Pacotes</h1>
          <p className="text-sm text-slate-400">
            Aqui você acompanha quantas questões já cadastrou em cada pacote e
            o progresso em relação às metas.
          </p>
        </header>

        {loading && <p className="text-sm text-slate-300">Carregando...</p>}

        {erro && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {erro}
          </div>
        )}

        {!loading && !erro && pacotes.length === 0 && (
          <p className="text-sm text-slate-400">
            Nenhum pacote encontrado ainda. Cadastre questões com o campo{" "}
            <span className="font-semibold">Pacote / Produto</span> preenchido.
          </p>
        )}

        <div className="space-y-4">
          {pacotes.map((p) => (
            <div
              key={p.nome}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2"
            >
              <div className="flex justify-between items-center">
                <h2 className="font-semibold text-lg">{p.nome}</h2>
                <span className="text-sm text-slate-400">
                  {p.total} questão(ões)
                </span>
              </div>

              {p.meta ? (
                <>
                  <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full bg-emerald-500"
                      style={{ width: `${p.progressoPercent ?? 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400">
                    {p.progressoPercent}% da meta ({p.total}/{p.meta})
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Nenhuma meta definida para este pacote.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
