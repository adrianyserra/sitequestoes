"use client";

import {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useState,
} from "react";

type Nivel = "Fácil" | "Médio" | "Difícil";

interface QuestionFormData {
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
  pacote: string;
}

const INITIAL_FORM: QuestionFormData = {
  disciplina: "",
  assunto: "",
  enunciado: "",
  alternativas: ["", "", "", "", ""],
  correta: "",
  concurso: "",
  banca: "",
  cargo: "",
  ano: "",
  nivel: "",
  pacote: "",
};

type SaveMode = "clear" | "duplicate";

export default function CadastroQuestoesPage() {
  const [form, setForm] = useState<QuestionFormData>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function updateField<K extends keyof QuestionFormData>(
    field: K,
    value: QuestionFormData[K],
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateAlternativa(index: number, value: string) {
    setForm((prev) => {
      const alternativas = [...prev.alternativas];
      alternativas[index] = value;
      return { ...prev, alternativas };
    });
  }

  function validateForm(): string | null {
    if (!form.disciplina.trim() || !form.assunto.trim() || !form.enunciado.trim()) {
      return "Preencha disciplina, assunto e enunciado.";
    }

    if (form.alternativas.some((alt) => !alt.trim())) {
      return "Preencha todas as alternativas (A até E).";
    }

    if (!form.correta.trim()) {
      return 'Informe a alternativa correta (ex.: "A", "B", "C"...).';
    }

    const letra = form.correta.trim().toUpperCase();
    const letrasValidas = ["A", "B", "C", "D", "E"];

    if (!letrasValidas.includes(letra)) {
      return 'A alternativa correta precisa ser uma letra entre "A" e "E".';
    }

    return null;
  }

  function resetAfterSave(mode: SaveMode, previous: QuestionFormData) {
    if (mode === "clear") {
      // Limpa quase tudo, mas mantém os metadados mais repetidos
      setForm({
        ...INITIAL_FORM,
        disciplina: previous.disciplina,
        concurso: previous.concurso,
        banca: previous.banca,
        cargo: previous.cargo,
        ano: previous.ano,
        nivel: previous.nivel,
        pacote: previous.pacote,
      });
    } else {
      // Duplicar: mantém meta, limpa texto da questão
      setForm({
        ...previous,
        assunto: "",
        enunciado: "",
        alternativas: ["", "", "", "", ""],
        correta: "",
      });
    }
  }

  async function saveQuestion(mode: SaveMode) {
  if (loading) return;

  setSuccessMsg(null);
  setErrorMsg(null);

  const validationError = validateForm();
  if (validationError) {
    setErrorMsg(validationError);
    return;
  }

  setLoading(true);
  try {
    const response = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        correta: form.correta.trim().toUpperCase(),
      }),
    });

    if (!response.ok) {
      throw new Error("Falha ao salvar questão");
    }

    const data: { id?: number } = await response.json();

    setSuccessMsg(
      data.id
        ? `Questão #${data.id} salva com sucesso!`
        : "Questão salva com sucesso!",
    );

    resetAfterSave(mode, form);
  } catch (error) {
    console.error(error);
    setErrorMsg("Erro ao salvar questão. Tente novamente.");
  } finally {
    setLoading(false);
  }
}

  // Atalhos de teclado
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      // Ctrl+Enter => salvar e limpar
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        void saveQuestion("clear");
      }

      // Alt+N => limpar tudo (menos metadados principais)
      if (event.altKey && (event.key === "n" || event.key === "N")) {
        event.preventDefault();
        setForm((prev) => ({
          ...INITIAL_FORM,
          disciplina: prev.disciplina,
          concurso: prev.concurso,
          banca: prev.banca,
          cargo: prev.cargo,
          ano: prev.ano,
          nivel: prev.nivel,
          pacote: prev.pacote,
        }));
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [saveQuestion]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveQuestion("clear");
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    // Evitar que Ctrl+Enter quebre linha sem querer
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">Cadastrar questão</h1>
          <p className="text-sm text-slate-400">
            Use <span className="font-semibold">Ctrl + Enter</span> para salvar
            rápido. Use <span className="font-semibold">Alt + N</span> para
            limpar e começar outra.
          </p>
        </header>

        {successMsg && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Linha 1: Disciplina / Assunto */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-300">
                Disciplina
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.disciplina}
                onChange={(e) => updateField("disciplina", e.target.value)}
                placeholder="Ex.: Química"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Assunto
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.assunto}
                onChange={(e) => updateField("assunto", e.target.value)}
                placeholder="Ex.: Geometria molecular"
              />
            </div>
          </div>

          {/* Enunciado */}
          <div>
            <label className="text-xs font-medium text-slate-300">
              Enunciado
            </label>
            <textarea
              className="mt-1 w-full min-h-[120px] rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              value={form.enunciado}
              onChange={(e) => updateField("enunciado", e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Digite o texto completo da questão..."
            />
          </div>

          {/* Alternativas */}
          <div className="grid gap-3 md:grid-cols-2">
            {["A", "B", "C", "D", "E"].map((letra, index) => (
              <div key={letra} className="flex items-start gap-2">
                <span className="mt-2 text-xs font-semibold text-slate-400">
                  {letra})
                </span>
                <input
                  className="mt-1 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  value={form.alternativas[index] ?? ""}
                  onChange={(e) => updateAlternativa(index, e.target.value)}
                  placeholder={`Alternativa ${letra}`}
                />
              </div>
            ))}
          </div>

          {/* Correta */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-slate-300">
                Alternativa correta
              </label>
              <input
                className="mt-1 w-24 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm uppercase outline-none focus:border-emerald-500"
                value={form.correta}
                onChange={(e) => updateField("correta", e.target.value)}
                maxLength={1}
                placeholder="A"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Nível
              </label>
              <select
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.nivel}
                onChange={(e) =>
                  updateField("nivel", e.target.value as QuestionFormData["nivel"])
                }
              >
                <option value="">Selecione</option>
                <option value="Fácil">Fácil</option>
                <option value="Médio">Médio</option>
                <option value="Difícil">Difícil</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Pacote / Produto
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.pacote}
                onChange={(e) => updateField("pacote", e.target.value)}
                placeholder='Ex.: "Química ENEM 500"'
              />
            </div>
          </div>

          {/* Linha 4: Concurso / Banca / Cargo / Ano */}
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="text-xs font-medium text-slate-300">
                Concurso
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.concurso}
                onChange={(e) => updateField("concurso", e.target.value)}
                placeholder="Ex.: ENEM"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Banca
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.banca}
                onChange={(e) => updateField("banca", e.target.value)}
                placeholder="Ex.: INEP / FCC"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Cargo
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.cargo}
                onChange={(e) => updateField("cargo", e.target.value)}
                placeholder="Ex.: Aluno / Professor"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">
                Ano
              </label>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                value={form.ano}
                onChange={(e) => updateField("ano", e.target.value)}
                placeholder="2023"
              />
            </div>
          </div>

          {/* Botões */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Salvando..." : "Salvar (Ctrl + Enter)"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => void saveQuestion("duplicate")}
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Aguarde..." : "Salvar e duplicar"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setForm({
                  ...INITIAL_FORM,
                  disciplina: form.disciplina,
                  concurso: form.concurso,
                  banca: form.banca,
                  cargo: form.cargo,
                  ano: form.ano,
                  nivel: form.nivel,
                  pacote: form.pacote,
                })
              }
              className="rounded-md border border-slate-600 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Limpar (Alt + N)
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
