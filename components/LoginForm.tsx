"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "../lib/auth";


type FakeUser = {
  email: string;
  password: string;
  role: Role;
};

const FAKE_USERS: FakeUser[] = [
  {
    email: "aluno@teste.com",
    password: "123456",
    role: "student",
  },
  {
    email: "admin@teste.com",
    password: "123456",
    role: "admin",
  },
];

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const found = FAKE_USERS.find(
      (user) => user.email === email && user.password === password
    );

    if (!found) {
      setError("E-mail ou senha inválidos.");
      return;
    }

    if (typeof window !== "undefined") {
      localStorage.setItem(
        "user",
        JSON.stringify({ email: found.email, role: found.role })
      );
    }

    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="w-full max-w-md bg-white shadow-lg rounded-2xl p-8">
        <h1 className="text-2xl font-bold mb-6 text-center">
          Login do Sistema
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              E-mail
            </label>
            <input
              type="email"
              className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aluno@teste.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Senha
            </label>
            <input
              type="password"
              className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="123456"
              required
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            type="submit"
            className="w-full mt-2 rounded-lg px-3 py-2 text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 transition"
          >
            Entrar
          </button>
        </form>

        <div className="mt-6 text-xs text-slate-500 space-y-1">
          <p><strong>Para testar:</strong></p>
          <p>email: <code>aluno@teste.com</code> | senha: <code>123456</code></p>
          <p>email: <code>admin@teste.com</code> | senha: <code>123456</code></p>
        </div>
      </div>
    </div>
  );
}
