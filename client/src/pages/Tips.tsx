import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Tips() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    setLocation("/receitas?tipo=dicas");
  }, [setLocation]);

  return (
    <main className="flex min-h-[55vh] items-center justify-center bg-[#FFF9F0] px-4 py-12 text-center text-[#5A3428]">
      <p className="max-w-xl text-sm leading-7 text-[#8A5A44]">
        As dicas agora estão reunidas na central de conteúdos.{" "}
        <a href="/receitas?tipo=dicas" className="font-semibold text-[#5A3428] underline underline-offset-4">
          Acessar Receitas e Dicas
        </a>
      </p>
    </main>
  );
}
