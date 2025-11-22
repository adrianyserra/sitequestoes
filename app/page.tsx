import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center">
      <div className="max-w-2xl w-full px-4 space-y-6">
        <header className="flex items-center justify-between text-sm">
          <span className="font-semibold">
            Plataforma de Questões – Profa. Adriany
          </span>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="text-emerald-400 hover:text-emerald-300"
            >
              Login
            </Link>
            <Link
              href="/questoes"
              className="text-slate-300 hover:text-white"
            >
              Ver questões
            </Link>
          </div>
        </header>

        <div>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            Banco de questões ENEM, concursos e provas.
          </h1>
          <p className="text-slate-300 text-sm">
            Organize questões por concurso, banca, cargo, ano, assunto
            e nível. Permita que seus alunos respondam, comentem e
            acompanhem o desempenho.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/questoes"
            className="bg-emerald-500 hover:bg-emerald-600 transition-colors px-4 py-2 rounded-md font-semibold text-sm"
          >
            Acessar banco de questões
          </Link>

          <Link
            href="/cadastro-questoes"
            className="bg-slate-800 hover:bg-slate-700 transition-colors px-4 py-2 rounded-md text-sm"
          >
            Área do professor (cadastro)
          </Link>
        </div>

        <p className="text-[11px] text-slate-500">
          * Em breve: controle de assinaturas para vender acesso aos
          alunos.
        </p>
      </div>
    </main>
  );
}
