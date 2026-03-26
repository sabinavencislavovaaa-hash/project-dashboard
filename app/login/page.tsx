"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      alert(`Грешка при вход: ${error.message}`);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F4FBFC] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border border-[#A1DBDF] bg-white p-8 shadow-sm">
        <div className="relative mx-auto mb-6 h-[110px] w-[320px] max-w-full">
          <Image
            src="/logo.png"
            alt="TrafficX"
            fill
            className="object-contain"
            priority
          />
        </div>

        <h1 className="text-3xl font-semibold text-[#13376B]">Вход</h1>
        <p className="mt-2 text-sm text-[#4D7D8F]">
          Въведи имейл и парола, за да влезеш в системата.
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm text-[#13376B]">Имейл</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-[#13376B]">Парола</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#60BB46] px-5 py-3 text-white disabled:opacity-60"
          >
            {loading ? "Влизане..." : "Вход"}
          </button>
        </form>
      </div>
    </div>
  );
}