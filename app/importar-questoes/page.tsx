"use client";

import { useState } from "react";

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

type ResultadoImportacao = {
  sucesso: number;
  erros: { index: number; motivo: string }[];
};

function normalizarNivel(valor: unknown): Nivel | "" {
  if (!valor) return "";
  const v = String(valor).trim().toLowerCase();

  if (v === "fácil" || v === "facil") return "Fácil";
  if (v === "médio" || v === "medio") return "Médio";
  if (v === "difícil" || v === "dificil") return "Difícil";

  return "";
}

function validarQuestaoBruta(
  raw: unknown
): { ok: true; questao: Omit<Questao, "id"> } | { ok: false; erro: string } {
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, erro: "Item não é um objeto válido." };
  }

  const obj = raw as Record<string, unknown>;

  const camposObrigatorios: (keyof Omit<
    Questao,
    "id" | "nivel" | "pacote"
  >)[] = [
    "disciplina",
    "assunto",
    "enunciado",
    "alternativas",
    "correta",
    "concurso",
    "banca",
    "cargo",
    "ano",
  ];

  for (const campo of camposObrigatorios) {
    if (obj[campo] === undefined || obj[campo] === null) {
      return {
        ok: false,
        erro: `Campo obrigatório "${campo}" ausente.`,
      };
    }
  }

  const alternativasBrutas = obj.alternativas;

  if (
    !Array.isArray(alternativasBrutas) ||
    alternativasBrutas.length < 2 ||
    !alternativasBrutas.every(
      (a): a is string =>
        typeof a === "string" && a.trim().length > 0
    )
  ) {
    return {
      ok: false,
      erro:
        'O campo "alternativas" deve ser um array de textos não vazios, com pelo menos 2 itens.',
    };
  }

  const alternativas = alternativasBrutas as string[];

  const corretaBruta = obj.correta;
  if (typeof corretaBruta !== "string" || !corretaBruta.trim()) {
    return {
      ok: false,
      erro: 'O campo "correta" deve ser um texto não vazio.',
    };
  }

  const correta = corretaBruta.trim();

  if (!alternativas.includes(correta)) {
    return {
      ok: false,
      erro:
        'O campo "correta" deve ser exatamente igual a uma das alternativas.',
    };
  }

  const nivelNormalizado = normalizarNivel(obj.nivel);

  const questaoLimpa: Omit<Questao, "id"> = {
    disciplina: String(obj.disciplina ?? "").trim(),
    assunto: String(obj.assunto ?? "").trim(),
    enunciado: String(obj.enunciado ?? "").trim(),
    alternativas: alternativas.map((a) => a.trim()),
    correta,
    concurso: String(obj.concurso ?? "").trim(),
    banca: String(obj.banca ?? "").trim(),
    cargo: String(obj.cargo ?? "").trim(),
    ano: String(obj.ano ?? "").trim(),
    nivel: nivelNormalizado,
    pacote: obj.pacote ? String(obj.pacote).trim() : undefined,
  };

  if (!/^\d{4}$/.test(questaoLimpa.ano)) {
    return {
      ok: false,
      erro: 'O campo "ano" deve ter 4 dígitos (ex: "2025").',
    };
  }

  return { ok: true, questao: questaoLimpa };
}

export default function ImportarQuestoesPage() {
  const [jsonInput, setJsonInput] = useState("");
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const [detectadas, setDetectadas] = useState<number | null>(null);
  const [importando, setImportando] = useState(false);

  function carregarExistentes(): Questao[] {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed as Questao[];
    } catch {
      return [];
    }
  }

  function salvarQuestoes(novas: Questao[]) {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(novas));
  }

  function handleBaixarModelo() {
    const modelo: Omit<Questao, "id">[] = [
      {
        disciplina: "Ciências",
        assunto: "Estrutura do Universo",
        enunciado:
          "Sobre a origem do Universo, assinale a alternativa correta.",
        alternativas: [
          "A) O Universo sempre existiu e nunca mudou.",
          "B) O Universo surgiu a partir de uma grande expansão conhecida como Big Bang.",
          "C) As galáxias são estáticas e não se afastam umas das outras.",
          "D) As estrelas surgiram antes dos átomos existirem.",
        ],
        correta:
          "B) O Universo surgiu a partir de uma grande expansão conhecida como Big Bang.",
        concurso: "SEDUC-MA",
        banca: "AOCP",
        cargo: "Professor de Ciências",
        ano: "2025",
        nivel: "Médio",
        pacote: "Ciências - Universo 100",
      },
    ];

    const blob = new Blob([JSON.stringify(modelo, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-questoes.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImportar() {
    setMensagemErro(null);
    setResultado(null);
    setDetectadas(null);

    if (!jsonInput.trim()) {
      setMensagemErro("Cole o JSON das questões antes de importar.");
      return;
    }

    setImportando(true);

    try {
      let parsed: unknown;

      try {
        parsed = JSON.parse(jsonInput);
      } catch {
        setMensagemErro(
          "JSON inválido. Verifique vírgulas, aspas e colchetes. Se quiser, valide o JSON em um site como jsonlint.com."
        );
        return;
      }

      const lista = Array.isArray(parsed) ? parsed : [parsed];
      setDetectadas(lista.length);

      const erros: { index: number; motivo: string }[] = [];
      const validasSemId: Omit<Questao, "id">[] = [];

      lista.forEach((item, idx) => {
        const res = validarQuestaoBruta(item);
        if (res.ok) {
          validasSemId.push(res.questao);
        } else {
          erros.push({ index: idx + 1, motivo: res.erro });
        }
      });

      if (validasSemId.length === 0) {
        setResultado({
          sucesso: 0,
          erros,
        });
        setMensagemErro(
          "Nenhuma questão válida encontrada. Veja a lista de erros abaixo."
        );
        return;
      }

      const existentes = carregarExistentes();
      const maxId = existentes.reduce(
        (max, q) => (q.id && q.id > max ? q.id : max),
        0
      );

      const novas: Questao[] = validasSemId.map((q, i) => ({
        ...q,
        id: maxId + i + 1,
      }));

      salvarQuestoes([...existentes, ...novas]);

      setResultado({
        sucesso: novas.length,
        erros,
      });
    } finally {
      setImportando(false);
    }
  }

  function handleLimpar() {
    setJsonInput("");
    setResultado(null);
    setMensagemErro(null);
    setDetectadas(null);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">Importar questões em lote</h1>
          <p className="text-sm text-slate-400">
            Cole um JSON com um array de questões. O campo <code>id</code> é
            ignorado, o sistema cria automaticamente.
          </p>
        </header>

        <section className="space-y-3 text-xs bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h2 className="font-semibold text-sm">Formato esperado</h2>
          <p className="text-slate-400">
            Cada item deve ter pelo menos:{" "}
            <code>
              disciplina, assunto, enunciado, alternativas, correta, concurso,
              banca, cargo, ano
            </code>
            . Campos <code>nivel</code> e <code>pacote</code> são opcionais.
          </p>
          <p className="text-slate-400">
            Os valores aceitos para <code>nivel</code> são:{" "}
            <code>Fácil</code>, <code>Médio</code> ou <code>Difícil</code>{" "}
            (pode ser sem acento também).
          </p>

          <button
            type="button"
            onClick={handleBaixarModelo}
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium hover:bg-slate-800 transition"
          >
            Baixar modelo JSON
          </button>
        </section>

        <section className="space-y-3">
          <label className="flex justify-between items-center text-sm font-medium">
            <span>JSON das questões</span>
            {detectadas !== null && (
              <span className="text-xs text-slate-400">
                Itens detectados:{" "}
                <span className="font-semibold text-slate-100">
                  {detectadas}
                </span>
              </span>
            )}
          </label>

          <textarea
            className="w-full min-h-[260px] rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={`[\n  {\n    "disciplina": "Ciências",\n    "assunto": "Estrutura do Universo",\n    "enunciado": "Sobre a origem do Universo, assinale a alternativa correta.",\n    "alternativas": ["A) ...", "B) ...", "C) ...", "D) ..."],\n    "correta": "B) ...",\n    "concurso": "SEDUC-MA",\n    "banca": "AOCP",\n    "cargo": "Professor de Ciências",\n    "ano": "2025",\n    "nivel": "Médio",\n    "pacote": "Ciências Universo 100"\n  }\n]`}
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleImportar}
              disabled={importando}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-sm font-medium transition"
            >
              {importando ? "Importando..." : "Validar e importar"}
            </button>

            <button
              type="button"
              onClick={handleLimpar}
              className="inline-flex items-center px-3 py-2 rounded-lg border border-slate-700 text-sm font-medium hover:bg-slate-900 transition"
            >
              Limpar campo
            </button>
          </div>

          {mensagemErro && (
            <div className="mt-3 text-xs text-red-400 bg-red-950/30 border border-red-900/60 rounded-lg p-3">
              {mensagemErro}
            </div>
          )}
        </section>

        {resultado && (
          <section className="space-y-3 mt-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm">
              <p className="font-semibold">
                Importação concluída:{" "}
                <span className="text-emerald-400">
                  {resultado.sucesso} questão(ões) importada(s) com sucesso
                </span>
                .
              </p>
              {resultado.erros.length > 0 ? (
                <p className="text-slate-400 text-xs mt-1">
                  {resultado.erros.length} item(ns) com erro. Veja abaixo.
                </p>
              ) : (
                <p className="text-slate-400 text-xs mt-1">
                  Nenhum erro encontrado. 🎉
                </p>
              )}
            </div>

            {resultado.erros.length > 0 && (
              <div className="bg-slate-900 border border-red-900/40 rounded-xl p-4 text-xs space-y-2 max-h-[260px] overflow-y-auto">
                <h3 className="font-semibold text-red-300 text-sm">
                  Itens com erro
                </h3>
                {resultado.erros.map((e) => (
                  <div
                    key={e.index}
                    className="border border-red-900/60 rounded-lg px-3 py-2"
                  >
                    <p className="font-semibold text-red-200">
                      Item #{e.index}
                    </p>
                    <p className="text-red-200/90">{e.motivo}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
