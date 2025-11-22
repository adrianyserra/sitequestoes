-- CreateTable
CREATE TABLE "Question" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "disciplina" TEXT NOT NULL,
    "assunto" TEXT NOT NULL,
    "enunciado" TEXT NOT NULL,
    "alternativas" JSONB NOT NULL,
    "correta" TEXT NOT NULL,
    "concurso" TEXT NOT NULL,
    "banca" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "ano" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "pacote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
